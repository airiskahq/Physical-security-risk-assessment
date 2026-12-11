// Builds the in-app help from content/help/*.md into src/generated/help.json,
// and copies the user guide PDF from docs/ into public/ so the app can link to it.
import { readFileSync, writeFileSync, mkdirSync, readdirSync, existsSync, copyFileSync } from "node:fs";
import { join } from "node:path";
import { Marked } from "marked";

const root = new URL("..", import.meta.url).pathname;
const src = join(root, "content/help");
const marked = new Marked({ gfm: true });
marked.use({
  renderer: {
    link({ href, text }) {
      const external = /^https?:/.test(href);
      return `<a href="${href}"${external ? ' target="_blank" rel="noreferrer"' : ""}>${text}${external ? " ↗" : ""}</a>`;
    },
    table(token) {
      return `<div class="tbl help-tbl">${marked.Renderer.prototype.table.call(this, token)}</div>`;
    },
  },
});

function frontmatter(text) {
  const m = text.match(/^---\n([\s\S]*?)\n---\n?/);
  const meta = {};
  if (m) for (const line of m[1].split("\n")) { const i = line.indexOf(":"); if (i > 0) meta[line.slice(0, i).trim()] = line.slice(i + 1).trim(); }
  return { meta, body: m ? text.slice(m[0].length) : text };
}

const pages = {};
const info = {};
for (const file of readdirSync(src).filter((f) => f.endsWith(".md")).sort()) {
  const id = file.replace(/\.md$/, "");
  const { meta, body } = frontmatter(readFileSync(join(src, file), "utf8"));
  const parts = body.split(/<!--\s*info:\s*([\w.-]+)\s*-->/);
  pages[id] = { title: meta.title ?? id, summary: meta.summary ?? "", html: marked.parse(parts[0].trim()) };
  for (let i = 1; i < parts.length; i += 2) {
    const chunk = parts[i + 1].trim();
    const h = chunk.match(/^##\s+(.+)\n/);
    info[parts[i]] = { title: h ? h[1].trim() : parts[i], html: marked.parse(h ? chunk.slice(h[0].length).trim() : chunk) };
  }
}
mkdirSync(join(root, "src/generated"), { recursive: true });
writeFileSync(join(root, "src/generated/help.json"), JSON.stringify({ pages, info }));

const guide = existsSync(join(root, "docs")) && readdirSync(join(root, "docs")).find((f) => /User Guide\.pdf$/.test(f));
if (guide) copyFileSync(join(root, "docs", guide), join(root, "public/user-guide.pdf"));
console.log(`help: ${Object.keys(pages).length} pages, ${Object.keys(info).length} info cards${guide ? ", user guide copied" : ""}`);
