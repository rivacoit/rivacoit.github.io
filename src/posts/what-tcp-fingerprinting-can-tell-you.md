Every time a computer opens a TCP connection, it sends the SYN as a first packet. That packet actually says a little about who sent it, kind of like your browser may get "fingerprinted" for targeted advertisement. The operating system gets to choose which TCP options to include and in what order, as well as how to pad them. Those choices make it possible to distinguish Linux/Windows/Mac from that single packet.

[JA4T](https://github.com/FoxIO-LLC/ja4), from FoxIO, represents those differences as a short string. I ran it over traffic from a small lab network, roughly 320,000 connections, to see what it could tell me.

It mostly worked! Two things worth pointing out: the tool couldn't see some of the machines at all (this has since been fixed), and part of every fingerprint coming back from the internet had actually been changed by the network infra.

## The setup

A JA4T has four parts, `window_options_MSS_windowscale`.

- **Window** specifies how much data the device will take before it waits for an acknowledgment.
- **Options** lists which TCP options it sent (numbers) and the order it sent them.
- **MSS** (maximum segment size) is the biggest chunk of data the device can receive in one packet.
- **Window scale** is a multiplier for the window.

The option numbers come from the TCP standard, so MSS is always 2, timestamps are always 8, etc. What changes between OS's is which options each OS includes in what order, and padding gets added. TCP options have to add up to a multiple of 4 bytes, because the header length is counted in 4-byte units, and each OS fills that gap a little differently.

I built three of these by hand in Wireshark to see it for myself.

|         | JA4T                             | How it pads                                                     |
| ------- | -------------------------------- | --------------------------------------------------------------- |
| Linux   | `64240_2-4-8-1-3_1460_10`        | one NOP (`1`) in the middle, 20 bytes total                     |
| Windows | `64240_2-1-3-1-1-4_1460_8`       | NOPs in front of each option, no timestamps, 12 bytes total     |
| Apple   | `65535_2-1-3-1-1-8-4-0-0_1360_6` | two End of Option List bytes (`0-0`) at the end, 24 bytes total |

Example from a Windows device:

![Wireshark's details for a Windows SYN. Flags 0x0c2 (SYN, ECE, CWR), window 64240, and options MSS 1460, NOP, window scale 8, NOP, NOP, SACK permitted](/writing/what-tcp-fingerprinting-can-tell-you/windows-syn-options.webp)

The different operating systems have to follow the same rule, but they did it a bit differently. This design choice lets us identify them on the network level.

## Finding 1: seven Windows machines the tool couldn't see

I used FoxIO's Wireshark plugin. At first, seven Windows machines produced no fingerprint at all, even though they were definitely opening connections.

The cause was ECN (Explicit Congestion Notification). A machine that supports ECN sets two extra flag bits in its SYN, making its flag `0xc2` instead of `0x02`. The plugin only counted a packet as a SYN if its flags were exactly `0x02`, with this code:

```c
if (tcp_flags == 0x02) {
```

So every ECN SYN was skipped. Across the whole capture, 5,230 SYNs were dropped this way. Turns out, this had already been reported publicly in [FoxIO-LLC/ja4#304](https://github.com/FoxIO-LLC/ja4/issues/304), and FoxIO fixed it in [#335](https://github.com/FoxIO-LLC/ja4/pull/335) shortly after I ran my analysis. The new check only looks at the SYN and ACK bits and ignores everything else, which looks like this:

```c
if ((tcp_flags & 0x012) == 0x002) {
```

`0x012` keeps only the ACK and SYN bits. For an ECN SYN, `0xc2 & 0x012` is `0x002`, so it now gets seen.

Checking for myself, I ran the old plugin and the fixed one on the same 15 minutes of new traffic.

![Fingerprint counts from the old and fixed plugins on the same capture. The old plugin shows 70 SYNs with flags 0x00c2 and no fingerprint. The fixed plugin gives them fingerprints, and the counts for regular SYNs are identical](/writing/what-tcp-fingerprinting-can-tell-you/old-vs-new.webp)

The old plugin left 70 ECN SYNs blank. The fixed one fingerprinted all of them. The 1,274 regular SYNs came out identical in both, and the Windows strings matched what my own calculation had produced.

To be clear, ECN doesn't show up in the fingerprint at all. None of the four parts includes the flags, so an ECN SYN says exactly as much about the OS as a normal one. The old plugin wasn't producing a different fingerprint for these packets. It was just throwing them away.

## Finding 2: every server on the internet had the same MSS?

Both sides of a connection announce their own MSS. The client puts it in the SYN, and the server answers with its own in the SYN-ACK. My lab machines all said 1460, which is normal for a regular network.

The servers' answers were strange. 314,204 of 314,210 SYN-ACKs from the internet said 1326. That covered about a thousand different servers, including Google, Cloudflare and Valve, all agreeing on the same number. Servers inside the lab said 1460.

![One handshake in Wireshark. The SYN has MSS 1460, the SYN-ACK has MSS 1326, and the ACK has no MSS](/writing/what-tcp-fingerprinting-can-tell-you/handshake.webp)

Servers that different don't usually pick the same value, so I figured something between the lab and the internet is rewriting it.

This is called MSS clamping: a router lowers the MSS in handshakes passing through it when the link beyond it can't carry full-size packets, usually because of a tunnel that adds its own header. 1460 minus 1326 is 134, so something on the lab's uplink adds about 134 bytes to every packet. When I checked again about ten days later, every SYN-ACK from outside in my sample still said 1326.

This matters for fingerprinting since a server fingerprint (JA4TS) is supposed to describe the server, but in my case, its MSS part described the lab's uplink. You also can't undo the clamp, since it takes the smaller of the server's value or 1326. So, a server that said 1400 and one that said 1460 both arrive as 1326.

Also, 2 machines connecting through the lab's VPN put 1360 in their own SYNs. That isn't the network rewriting the value. Rather, it looks like the machine knows its own VPN connection is smaller and sets a lower MSS itself.

The takeaway here is that the network can change TCP headers in ways that would confuse someone trying to analyze outside servers. If you're going to fingerprint traffic, you have to understand your own infrastructure first, and know which parts of it can change how your TCP headers are shaped by the time you capture them.

## Checking it

I compared the fingerprints with the lab's DHCP reservations, which list what each reserved address is supposed to be. All ten reserved machines that showed up in the traffic matched. For the one machine where I knew the exact kernel settings (the box doing the analysis), those settings predicted its fingerprint exactly.

## Separating the host from the path?

If the path can change part of a fingerprint, one fix would be to split each fingerprint in two.

- **An OS key**, which is the fingerprint with MSS replaced by a wildcard, like `64240_2-4-8-1-3_*_10`. Fingerprints with the same key are the same kind of machine.
- **A path tag**, which is how far MSS is below 1460. Here, 0 means a direct connection, 100 means the VPN, and 134 means the clamped uplink.

With that, the Linux machine on the VPN and the same one in lab merge into one fingerprint, and the VPN becomes a tag instead of a separate entry. But this fix isn't perfect, since some systems set their window as a multiple of MSS, so the window has to be written that way too. The clamp just can't be reversed, so for outside servers the best choice might be to drop MSS entirely.

## A fix I sent back

FoxIO's script for building the plugin against an installed Wireshark failed on Ubuntu, and at first I thought the Wireshark package was missing a file the script needs. I opened [a PR](https://github.com/FoxIO-LLC/ja4/pull/346) adding a fallback. A maintainer asked why I didn't just install `wireshark-dev`, which has that file. They were right, I'd only installed `libwireshark-dev`. But when I tried it, the build still failed, because it also needs `libxxhash-dev`, which `wireshark-dev` doesn't pull in. So the PR turned into documentation for the build and the two packages it needs, and it got merged.

## Open questions

- **Reproducing clamping.** I'm not sure exactly what added the bytes in the uplink.
- **Sharing fingerprints across networks.** Fingerprint databases are meant to be compared across networks, but the network can impact part of the fingerprint. How do you know which parts of a shared fingerprint are definitely trustworthy?
