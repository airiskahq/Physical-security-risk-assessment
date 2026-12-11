// Turns an assessment into a neutral list of blocks. The HTML/PDF report and
// the Word export both render from this, so they always match.
import { SECTIONS, standoffRows, MDSHARPP, YESNO, labelFor, questionVisible, sectionNA, sectionVisible, type Column } from "./schema";
import type { Assessment, Contact, Hours, Participant, Photo } from "./types";
import { companyName, facilityName, frameworkOf, sideName, unitsOf, withOther } from "./types";
import { rankMethods } from "./tcoa";
import { DAYS } from "./lists";
import { fmtMeasure, helpLen, unitLabel, type UnitSystem } from "./units";

export type Block =
  | { kind: "kv"; rows: { label: string; value: string; note?: string }[] }
  | { kind: "table"; title?: string; headers: string[]; rows: string[][]; numeric?: number[] }
  | { kind: "text"; title?: string; text: string }
  | { kind: "photos"; title?: string; photos: Photo[]; wide: boolean };

export interface ReportSection { id: string; group: string; title: string; blocks: Block[] }

export interface ReportModel {
  company: string;
  facility: string;
  address: string;
  tier: string;
  date: string;
  version: string;
  sections: ReportSection[];
  findings: { n: string; section: string; classification: string; finding: string; recommendation: string }[];
  appendix: ReportSection[];
}

const str = (v: unknown): string => {
  if (v === undefined || v === null) return "";
  if (Array.isArray(v)) return v.join(", ");
  return String(v);
};

function fmtDate(v: unknown): string {
  const s = str(v);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" });
}

const fmtUnits = (s: string, u: UnitSystem) => s.replace(/\{ft:(\d+(?:\.\d+)?)\}/g, (_, n) => helpLen(Number(n), u));

function fmtTime(t: string | undefined, intl: boolean): string {
  if (!t) return "";
  const [h, m] = t.split(":").map(Number);
  if (intl) return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
  const ap = h >= 12 ? "PM" : "AM";
  return `${((h + 11) % 12) + 1}:${String(m).padStart(2, "0")} ${ap}`;
}

export function fmtHours(v: unknown, intl: boolean): string {
  if (typeof v === "string") return v;
  const h = v as Hours | undefined;
  if (!h) return "";
  const note = h.note ? ` (${h.note})` : "";
  if (h.allDay) return `Open 24 hours, 7 days a week${note}`;
  const span = (d: string) => {
    const x = h.days[d];
    const a = `${fmtTime(x.open, intl)}–${fmtTime(x.close, intl)}`;
    return x.open2 && x.close2 ? `${a} and ${fmtTime(x.open2, intl)}–${fmtTime(x.close2, intl)}` : a;
  };
  const order = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].filter((d) => h.days?.[d]);
  const parts: string[] = [];
  let i = 0;
  while (i < order.length) {
    let j = i;
    const all = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
    while (j + 1 < order.length && span(order[j + 1]) === span(order[i]) && all.indexOf(order[j + 1]) === all.indexOf(order[j]) + 1) j++;
    parts.push(`${order[i]}${j > i ? `–${order[j]}` : ""} ${span(order[i])}`);
    i = j + 1;
  }
  void DAYS;
  return parts.join("; ") + (parts.length ? note : h.note ?? "");
}

/** One cell or answer as it prints: "Other" text, units, dates. */
function cell(c: Pick<Column, "type" | "unit">, v: unknown, other: unknown, u: UnitSystem): string {
  if (c.type === "number" && c.unit) return fmtMeasure(v, c.unit, u);
  if (c.type === "date") return fmtDate(v);
  if (c.type === "boolean") return v === false ? "No" : "Yes";
  if (c.type === "select" || c.type === "multiselect") return withOther(v, other);
  if (typeof v === "number") return v.toLocaleString("en-US");
  return str(v);
}

export function formatAddress(ans: Record<string, unknown>): string {
  const g = (k: string) => str(ans[`facility.${k}`]).trim();
  if (ans["facility.addressMode"] === "International") {
    return [g("street"), [g("zip"), g("city")].filter(Boolean).join(" "), g("region"), g("country")].filter(Boolean).join(", ");
  }
  return [g("street"), g("city"), [g("state"), g("zip")].filter(Boolean).join(" ")].filter(Boolean).join(", ");
}

export function buildReport(a: Assessment, photos: Photo[]): ReportModel {
  const ans = a.answers;
  const get = (k: string) => ans[k];
  const u = unitsOf(a);
  const intl = ans["facility.addressMode"] === "International";
  const address = formatAddress(ans);

  const sections: ReportSection[] = [];
  for (const s of SECTIONS) {
    if (!sectionVisible(s, ans)) continue;
    if (sectionNA(s, ans)) {
      sections.push({ id: s.id, group: s.group, title: s.title, blocks: [{ kind: "text", text: "Not applicable." }] });
      continue;
    }
    const blocks: Block[] = [];
    let kv: { label: string; value: string; note?: string }[] = [];
    const flushKv = () => { if (kv.length) { blocks.push({ kind: "kv", rows: kv }); kv = []; } };

    for (const q of s.questions) {
      const id = `${s.id}.${q.key}`;
      if (!questionVisible(q, ans) || id === "facility.addressMode") continue;
      const v = get(id);
      const label = fmtUnits(labelFor(q, ans), u);
      const note = str(get(`${id}.__note`));
      const head = (c: Column) => c.label + (c.unit ? ` (${unitLabel(c.unit, u)})` : "");
      const row = (r: Record<string, unknown> | undefined) => q.columns!.map((c) => cell(c, r?.[c.key], r?.[`${c.key}__other`], u));
      switch (q.type) {
        case "text": case "number": case "date": case "select": case "multiselect": case "yesno": case "country": {
          let value = cell({ type: q.type === "country" ? "text" : (q.type as Column["type"]), unit: q.unit }, v, get(`${id}.__other`), u);
          const fu = q.followUp && v === q.followUp.when ? (get(`${id}.__fu`) as Record<string, unknown> | undefined) : undefined;
          if (fu) {
            const extra = q.followUp!.columns.map((c) => { const x = cell(c, fu[c.key], undefined, u); return x ? `${c.label}: ${x}` : ""; }).filter(Boolean);
            if (extra.length) value += ` · ${extra.join(" · ")}`;
          }
          if (str(v) || note) kv.push({ label, value: value || "—", note: note || undefined });
          break;
        }
        case "tier":
          if (str(v)) kv.push({ label, value: `${str(v)} (${frameworkOf(a).name} framework)` });
          break;
        case "hours": {
          const t = fmtHours(v, intl);
          if (t) kv.push({ label, value: t });
          break;
        }
        case "longtext":
          if (str(v)) { flushKv(); blocks.push({ kind: "text", title: label, text: str(v) }); }
          break;
        case "contacts": {
          const list = ((Array.isArray(v) ? v : []) as Contact[]).filter((c) => c.name || c.phone || c.mobile || c.email || c.note || c.title);
          if (list.length) {
            flushKv();
            blocks.push({
              kind: "table", title: label, headers: ["Role", "Name / organization", "Phone", "Email", "Note"],
              rows: list.map((c) => [
                c.role === "Other" ? c.roleOther || "Other" : c.role,
                [c.name, c.title].filter(Boolean).join(", "),
                [c.phone, c.mobile && `mobile ${c.mobile}`].filter(Boolean).join(" · "),
                c.email ?? "",
                [c.label2 && `Account ${c.label2}`, c.note].filter(Boolean).join(" · "),
              ]),
            });
          }
          break;
        }
        case "participants": {
          const list = (Array.isArray(v) ? v : []) as Participant[];
          if (list.length) {
            flushKv();
            blocks.push({
              kind: "table", title: label, headers: ["Name", "Title and organization", "Role", "How", "Date", "Topics covered"],
              rows: list.map((p) => [
                p.show === false ? "—" : p.name ?? "",
                [p.title, p.org].filter(Boolean).join(", "),
                withOther(p.role, p.roleOther),
                (p.how ?? []).join(", "),
                fmtDate(p.date),
                p.topics ?? "",
              ]),
            });
          }
          break;
        }
        case "sides": {
          const data = (v ?? {}) as Record<string, Record<string, unknown>>;
          const rows = a.sides.map((side, i) => [sideName(side), ...row(data[i])]).filter((r) => r.slice(1).some(Boolean));
          if (rows.length) { flushKv(); blocks.push({ kind: "table", title: label, headers: ["Side", ...q.columns!.map(head)], rows }); }
          break;
        }
        case "rows": {
          const data = (Array.isArray(v) ? v : []) as Record<string, unknown>[];
          const rows = data.map(row).filter((r) => r.some(Boolean));
          if (rows.length) { flushKv(); blocks.push({ kind: "table", title: label, headers: q.columns!.map(head), rows }); }
          break;
        }
        case "fixedrows": {
          const data = (v ?? {}) as Record<string, Record<string, unknown>>;
          const rows = q.rowLabels!.map((l) => [l, ...row(data[l])]).filter((r) => r.slice(1).some(Boolean));
          if (rows.length) { flushKv(); blocks.push({ kind: "table", title: label, headers: ["", ...q.columns!.map(head)], rows }); }
          break;
        }
        case "photos": {
          const ps = photos.filter((p) => p.ref === id);
          if (ps.length) { flushKv(); blocks.push({ kind: "photos", title: q.prompt, photos: ps, wide: !!q.wide }); }
          break;
        }
        case "reference":
          flushKv();
          blocks.push({ kind: "table", title: "Improvised explosive device safe standoff distances", headers: ["Threat", "TNT equivalent", "Building evacuation", "Outdoor evacuation"], rows: standoffRows(u), numeric: [1, 2, 3] });
          break;
        case "tcoa": {
          flushKv();
          const t = a.tcoa;
          if (t.tcoa1) blocks.push({ kind: "text", title: "TCOA #1", text: t.tcoa1 + (t.tcoa1Comments ? `\n\nComments: ${t.tcoa1Comments}` : "") });
          if (t.tcoa2) blocks.push({ kind: "text", title: "TCOA #2", text: t.tcoa2 + (t.tcoa2Comments ? `\n\nComments: ${t.tcoa2Comments}` : "") });
          if (t.groups.length) blocks.push({ kind: "table", title: "Threat groups considered", headers: ["Group", "Threat score (1–5)", "Notes"], rows: t.groups.map((g) => [g.name, g.score ? String(g.score) : "", g.notes]) });
          break;
        }
      }
    }
    flushKv();
    if (blocks.length) sections.push({ id: s.id, group: s.group, title: s.title, blocks });
  }

  const order = { Critical: 0, High: 1, Medium: 2, Low: 3, Informational: 4 } as const;
  const titleOf = (id: string) => SECTIONS.find((x) => x.id === id)?.title ?? id;
  const findings = [...a.findings]
    .sort((x, y) => order[x.classification] - order[y.classification])
    .map((f, i) => ({ n: `.${String(i + 1).padStart(2, "0")}`, section: titleOf(f.section), classification: f.classification, finding: f.finding, recommendation: f.recommendation }));

  const appendix: ReportSection[] = [];
  const ranked = rankMethods(a.tcoa);
  if (ranked.length) {
    appendix.push({
      id: "mdsharpp", group: "Appendix", title: "M/D-SHARPP Matrix",
      blocks: [
        { kind: "text", text: "Each attack method rated 1 (low) to 5 (high) on the eight M/D-SHARPP factors: " + MDSHARPP.map((f) => `${f.label.slice(0, 2)} = ${f.label}`).join(", ") + ". Score = factor total × the threat score of the group most likely to use that method." },
        {
          kind: "table",
          headers: ["Attack method", ...MDSHARPP.map((f) => f.label.slice(0, 2)), "Total", "Likely group", "Threat", "Score"],
          rows: ranked.map((r) => [r.method, ...MDSHARPP.map((f) => str(a.tcoa.grid[r.method]?.[f.key] ?? "")), String(r.gridTotal), r.group, String(r.threat), String(r.score)]),
          numeric: MDSHARPP.map((_, i) => i + 1).concat([MDSHARPP.length + 1, MDSHARPP.length + 3, MDSHARPP.length + 4]),
        },
      ],
    });
  }
  const fw = frameworkOf(a);
  const tierName = str(get("facility.tier"));
  appendix.push({
    id: "tiers", group: "Appendix", title: "Site Classification Tier Levels",
    blocks: [
      { kind: "text", text: `${fw.name} framework. Minimum physical access controls and monitoring for each tier. Each tier includes every requirement of the tiers below it.` + (tierName ? ` This facility is ${tierName}.` : "") },
      { kind: "table", headers: ["Requirement", ...fw.tiers.map((t) => t.name)], rows: fw.requirements.map((r) => [r.text, ...fw.tiers.map((_, i) => (i + 1 >= r.minTier ? "●" : ""))]) },
    ],
  });

  return {
    company: companyName(a),
    facility: facilityName(a),
    address: address || "[Street Address], [City], [State] [Zip]",
    tier: tierName || "[Security tier]",
    date: fmtDate(get("assessors.date")) || "[Assessment date]",
    version: a.version,
    sections,
    findings,
    appendix,
  };
}

export const YESNO_OPTIONS = YESNO;
