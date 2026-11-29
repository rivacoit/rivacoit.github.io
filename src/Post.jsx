import Markdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { Arrow, CopyEmail, GITHUB, Pill } from "./shared.jsx";
import { POSTS } from "./posts/index.js";

// Every post's markdown, keyed by slug (its file name without .md).
const BODIES = Object.fromEntries(
  Object.entries(import.meta.glob("./posts/*.md", { query: "?raw", import: "default", eager: true })).map(
    ([path, text]) => [path.slice("./posts/".length, -".md".length), text],
  ),
);

// The page's URL picks the post. /writing/<slug>/ shows src/posts/<slug>.md.
const slug = window.location.pathname.split("/").filter(Boolean)[1];
const post = POSTS.find((p) => p.href === `/writing/${slug}/`);
const body = BODIES[slug];

// Tables, for posts that have them. Single ~ stays literal, so paths like ~/.npm don't turn into strikethrough.
const REMARK_PLUGINS = [[remarkGfm, { singleTilde: false }]];

// Real pixel sizes, so the page doesn't jump while screenshots load.
const IMAGE_SIZES = {
  "/writing/names-can-be-deceiving/git-hook.webp": [1340, 810],
  "/writing/names-can-be-deceiving/find-delete.webp": [1294, 480],
  "/writing/names-can-be-deceiving/npm-install.webp": [2000, 999],
  "/writing/names-can-be-deceiving/rm-rf.webp": [752, 234],
  "/writing/names-can-be-deceiving/script.webp": [788, 356],
  "/writing/what-tcp-fingerprinting-can-tell-you/windows-syn-options.webp": [1070, 666],
  "/writing/what-tcp-fingerprinting-can-tell-you/old-vs-new.webp": [1529, 336],
  "/writing/what-tcp-fingerprinting-can-tell-you/handshake.webp": [1565, 100],
};

const components = {
  // Every link in the post goes off-site, so open it in a new tab.
  a: ({ href, children }) => (
    <a href={href} target="_blank" rel="noreferrer">
      {children}
    </a>
  ),
  img: ({ src, alt }) => {
    const [width, height] = IMAGE_SIZES[src] ?? [];
    return <img src={src} alt={alt} width={width} height={height} loading="lazy" />;
  },
};

export default function Post() {
  return (
    <div className="page post-page">
      <a className="skip-link" href="#post">
        Skip to content
      </a>
      <nav className="post-nav">
        <a className="pill pill-small" href="/writing/">
          ← Writing
        </a>
      </nav>

      <article className="post" id="post">
        <header className="post-header">
          <p className="post-date">{post.date}</p>
          <h1 className="post-title">{post.title}</h1>
          <p className="post-subtitle">{post.subtitle}</p>
        </header>
        <div className="post-body">
          <Markdown components={components} remarkPlugins={REMARK_PLUGINS}>
            {body}
          </Markdown>
        </div>
      </article>

      <footer className="post-footer">
        <p className="post-footer-line">Thoughts on this? I’d love to hear them.</p>
        <div className="pill-row">
          <CopyEmail variant="solid" />
          <Pill href={GITHUB}>
            GitHub <Arrow />
          </Pill>
        </div>
      </footer>
    </div>
  );
}
