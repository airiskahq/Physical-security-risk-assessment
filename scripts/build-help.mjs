// Builds the in-app help from content/help/*.md into src/generated/help.json,
// and copies the user guide PDF from docs/ into public/ so the app can link to it.
import { readFileSync, writeFileSync, mkdirSync, readdirSync, existsSync, copyFileSync } from "node:fs";
import { join } from "node:path";
import { Marked } from "marked";
import createDOMPurify from "dompurify";
import { JSDOM } from "jsdom";

const root = new URL("..", import.meta.url).pathname;
const src = join(root, "content/help");
const marked = new Marked({ gfm: true });
const escAttr = (s) => s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
// Help links may only go to https pages or to other help pages (#/help/...).
const safeHref = (href) => (/^https:\/\/[^\s"'<>]+$/i.test(href) || /^#\/help\/[\w./-]*$/.test(href) ? href : null);
marked.use({
  renderer: {
    link({ href, tokens }) {
      const text = this.parser.parseInline(tokens);
      const url = safeHref(href);
      if (!url) throw new Error(`help: link not allowed: ${href}`);
      const external = url.startsWith("https:");
      return `<a href="${escAttr(url)}"${external ? ' target="_blank" rel="noreferrer"' : ""}>${text}${external ? " ↗" : ""}</a>`;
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

// Last step: every page goes through an allowlist sanitizer. The build fails if the
// sanitizer had to remove anything, so a bad change to the help files is caught here.
const DOMPurify = createDOMPurify(new JSDOM("").window);
// Like DOMPurify's default, but the only URL scheme allowed is https (values with no scheme are fine).
const URI_OK = /^(?:https:|[^a-z]|[a-z+.-]+(?:[^a-z+.\-:]|$))/i;
function clean(html, where) {
  // Wrapped in a <div> so that markup at the very start (such as <script>) is parsed into the body and reported.
  const frag = DOMPurify.sanitize(`<div>${html}</div>`, {
    ADD_ATTR: ["target", "start"],
    FORBID_TAGS: ["style", "form", "input", "button", "textarea", "select"],
    FORBID_ATTR: ["style"],
    ALLOWED_URI_REGEXP: URI_OK,
    RETURN_DOM_FRAGMENT: true,
  });
  if (DOMPurify.removed.length) {
    const what = DOMPurify.removed.map((r) => r.attribute ? `${r.attribute.name} on <${r.from?.nodeName?.toLowerCase()}>` : `<${r.element?.nodeName?.toLowerCase()}>`);
    throw new Error(`help: ${where}: unsafe HTML removed (${what.join(", ")})`);
  }
  return frag.firstChild.innerHTML;
}

const pages = {};
const info = {};
for (const file of readdirSync(src).filter((f) => f.endsWith(".md")).sort()) {
  const id = file.replace(/\.md$/, "");
  const { meta, body } = frontmatter(readFileSync(join(src, file), "utf8"));
  const parts = body.split(/<!--\s*info:\s*([\w.-]+)\s*-->/);
  pages[id] = { title: meta.title ?? id, summary: meta.summary ?? "", html: clean(marked.parse(parts[0].trim()), file) };
  for (let i = 1; i < parts.length; i += 2) {
    const chunk = parts[i + 1].trim();
    const h = chunk.match(/^##\s+(.+)\n/);
    info[parts[i]] = { title: h ? h[1].trim() : parts[i], html: clean(marked.parse(h ? chunk.slice(h[0].length).trim() : chunk), `${file} (${parts[i]})`) };
  }
}
mkdirSync(join(root, "src/generated"), { recursive: true });
writeFileSync(join(root, "src/generated/help.json"), JSON.stringify({ pages, info }));

const guide = existsSync(join(root, "docs")) && readdirSync(join(root, "docs")).find((f) => /User Guide\.pdf$/.test(f));
if (guide) copyFileSync(join(root, "docs", guide), join(root, "public/user-guide.pdf"));
console.log(`help: ${Object.keys(pages).length} pages, ${Object.keys(info).length} info cards${guide ? ", user guide copied" : ""}`);
