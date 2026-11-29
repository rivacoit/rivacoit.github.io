import { Arrow } from "./shared.jsx";
import { POSTS } from "./posts/index.js";

// "HELLO my name is git" sticker on top of the terminal showing what it really did.
function NameTagArt() {
  return (
    <div className="art-nametag" aria-hidden="true">
      <div className="art-term">
        <div className="art-term-dots">
          <i />
          <i />
          <i />
        </div>
        <code>$ git commit</code>
        <code>running checks</code>
        <code className="art-term-bad">+ ~/bad.txt (added)</code>
      </div>
      <div className="art-tag">
        <div className="art-tag-head">
          <strong>HELLO</strong>
          <span>my name is</span>
        </div>
        <div className="art-tag-name">git</div>
      </div>
    </div>
  );
}

// The Windows SYN from the post, as rows of Wireshark's packet details pane: [indent, arrow, text, selected].
const WINDOWS_SYN_ROWS = [
  [0, "⌄", "Transmission Control Protocol, Dst Port: 80"],
  [1, "›", "Flags: 0x0c2 (SYN, ECE, CWR)"],
  [1, "", "Window: 64240"],
  [1, "⌄", "Options: (12 bytes), Maximum segment size, No-Operation (NOP)…"],
  [2, "›", "TCP Option - Maximum segment size: 1460 bytes"],
  [2, "›", "TCP Option - No-Operation (NOP)"],
  [2, "›", "TCP Option - Window scale: 8 (multiply by 256)"],
  [2, "›", "TCP Option - No-Operation (NOP)"],
  [2, "›", "TCP Option - No-Operation (NOP)"],
  [2, "›", "TCP Option - SACK permitted"],
  [0, "⌄", "JA4 Fingerprint"],
  [1, "", "JA4T: 64240_2-1-3-1-1-4_1460_8", true],
];

// A magnifying glass over that packet, and through the lens, the machine that sent it.
function MagnifierArt() {
  return (
    <div className="art-wire" aria-hidden="true">
      <div className="art-wire-pane">
        {/* Rows repeat (three NOPs) and never reorder, so the index is the key. */}
        {WINDOWS_SYN_ROWS.map(([indent, arrow, text, selected], i) => (
          <div key={i} className={selected ? "art-wire-row is-selected" : "art-wire-row"} style={{ "--indent": indent }}>
            <i>{arrow}</i>
            {text}
          </div>
        ))}
      </div>
      <svg className="art-wire-glass" viewBox="0 0 500 500">
        <circle cx="190" cy="190" r="134" fill="var(--paper)" />
        <g fill="#0078d4">
          <rect x="122" y="122" width="64" height="64" />
          <rect x="194" y="122" width="64" height="64" />
          <rect x="122" y="194" width="64" height="64" />
          <rect x="194" y="194" width="64" height="64" />
        </g>
        <circle cx="190" cy="190" r="152" fill="none" stroke="var(--ink)" strokeWidth="38" />
        <line x1="296" y1="296" x2="350" y2="350" stroke="var(--ink)" strokeWidth="24" />
        <line x1="356" y1="356" x2="462" y2="462" stroke="var(--ink)" strokeWidth="64" strokeLinecap="round" />
      </svg>
    </div>
  );
}

const ART = {
  nametag: NameTagArt,
  magnifier: MagnifierArt,
};

export default function Writing() {
  return (
    <div className="page writing-page">
      <a className="skip-link" href="#posts">
        Skip to content
      </a>
      <nav className="post-nav">
        <a className="pill pill-small" href="/">
          ← Victoria Yang
        </a>
      </nav>

      {/* Heading on a tilted paper slip, like the fortune notes on the home page. */}
      <h1 className="writing-title">
        <span className="writing-slip">Writing</span>
      </h1>

      <ul className="bento" id="posts">
        {POSTS.map((p) => {
          const Art = ART[p.art];
          return (
            <li key={p.href} className={`bento-${p.size ?? "half"}`}>
              <a className={`bento-tile tone-${p.tone}${Art ? " has-art" : ""}`} href={p.href}>
                <span className="bento-text">
                  <span className="bento-date">{p.date}</span>
                  <span className="bento-title">{p.title}</span>
                  <span className="bento-subtitle">{p.subtitle}</span>
                </span>
                {Art && <Art />}
                <span className="bento-arrow">
                  <Arrow />
                </span>
              </a>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
