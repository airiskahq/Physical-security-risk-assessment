// In-app help, built from content/help/*.md by scripts/build-help.mjs.
import data from "@/generated/help.json";

export interface HelpPage { title: string; summary: string; html: string }
export interface HelpCard { title: string; html: string }

const pages = data.pages as Record<string, HelpPage>;
const info = data.info as Record<string, HelpCard>;

export const helpPage = (id: string): HelpPage | undefined => pages[id];
export const helpCard = (key: string): HelpCard | undefined => info[key];
export const USER_GUIDE_URL = "/user-guide.pdf";
