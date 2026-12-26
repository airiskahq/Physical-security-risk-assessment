// In-app help, built from content/help/*.md by scripts/build-help.mjs.
import data from "@/generated/help.json";

export interface HelpPage { title: string; summary: string; html: string }
export interface HelpCard { title: string; html: string }

const pages = data.pages as Record<string, HelpPage>;
const info = data.info as Record<string, HelpCard>;

export const helpPage = (id: string): HelpPage | undefined => pages[id];

const escapeHtml = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
/** A help page as HTML: its summary (escaped text) followed by the built page. */
export function helpPageHtml(id: string): string {
  const p = pages[id];
  if (!p) return "";
  return `${p.summary ? `<p>${escapeHtml(p.summary)}</p>` : ""}${p.html}`;
}
export const helpCard = (key: string): HelpCard | undefined => info[key];
export const USER_GUIDE_URL = "/user-guide.pdf";
