// Newest first. Each post is its own page under /writing/<slug>/.
// tone picks the tile color (same palette as the home page).
// size is the bento tile shape: "wide" (full row), "half", or "third".
// art picks the little graphic drawn on the tile (see ART in src/Writing.jsx).
// pr (optional) adds a "merged PR" pill under the date that links to that pull request.
export const POSTS = [
  {
    href: "/writing/what-tcp-fingerprinting-can-tell-you/",
    title: "What TCP fingerprinting can tell you",
    subtitle: "Running JA4T on a lab network",
    date: "November 2026",
    tone: "sky",
    size: "half",
    art: "magnifier",
    pr: { label: "My merged PR to ja4", href: "https://github.com/FoxIO-LLC/ja4/pull/346" },
  },
  {
    href: "/writing/names-can-be-deceiving/",
    title: "Names can be deceiving",
    subtitle: "You can’t tell what a shell command does from its name",
    date: "November 2026",
    tone: "butter",
    size: "half",
    art: "nametag",
  },
];
