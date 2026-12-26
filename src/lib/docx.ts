"use client";
import {
  AlignmentType, BorderStyle, Document, Footer, HeadingLevel, ImageRun, Packer, PageNumber,
  Paragraph, ShadingType, Table, TableCell, TableOfContents, TableRow, TabStopType, TextRun, WidthType,
} from "docx";
import type { Assessment, Photo, ReportStyle } from "./types";
import { buildReport, type Block, type ReportSection } from "./report";
import { logoOf } from "./backupCheck";

interface Theme {
  head: string; body: string; label: string; ink: string; meta: string; accent: string;
  rule: string; thFill: string; thInk: string; paper?: string; headBold: boolean;
}
const THEMES: Record<ReportStyle, Theme> = {
  birchline: { head: "Georgia", body: "Segoe UI", label: "Consolas", ink: "141413", meta: "87867F", accent: "D97757", rule: "D1CFC5", thFill: "F0EEE6", thInk: "3D3D3A", paper: "FAF9F5", headBold: false },
  neutral: { head: "Calibri", body: "Calibri", label: "Calibri", ink: "111827", meta: "5B6B7D", accent: "1E3A5F", rule: "D5DDE6", thFill: "EBEFF4", thInk: "1E3A5F", headBold: true },
};
const CLASS_FILL: Record<string, string> = { Critical: "F3DEDE", High: "F8E1D8", Medium: "F5E8D3", Low: "EEECE6", Informational: "E3E9F1" };

const PAGE_W = 12240 - 2 * 1080; // letter width minus 0.75in margins, in twips

const PNG_SIG = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
/** Decodes a PNG data URL; returns nothing unless the bytes start with a PNG signature and an IHDR header. */
function pngBytes(d: string): Uint8Array | undefined {
  try {
    const bin = atob(d.split(",")[1] ?? "");
    if (bin.length < 24) return undefined;
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    if (!PNG_SIG.every((b, i) => bytes[i] === b) || String.fromCharCode(...bytes.slice(12, 16)) !== "IHDR") return undefined;
    const view = new DataView(bytes.buffer);
    if (!view.getUint32(16) || !view.getUint32(20)) return undefined;
    return bytes;
  } catch { return undefined; }
}

function logoPara(a: Assessment, t: Theme, border: { style: (typeof BorderStyle)[keyof typeof BorderStyle]; size: number; color: string }): Paragraph {
  const d = logoOf(a);
  const bytes = d ? pngBytes(d) : undefined;
  if (bytes) {
    // Fit inside 200 x 80 px, keeping proportions (PNG header holds width/height).
    const view = new DataView(bytes.buffer);
    const w = view.getUint32(16), h = view.getUint32(20);
    const scale = Math.min(200 / w, 80 / h, 1);
    return new Paragraph({ spacing: { after: 2400 }, children: [new ImageRun({ type: "png", data: bytes, transformation: { width: Math.round(w * scale), height: Math.round(h * scale) } })] });
  }
  return new Paragraph({ border: { top: border, bottom: border, left: border, right: border }, spacing: { after: 2400 }, children: [new TextRun({ text: "[CLIENT LOGO]", font: t.label, size: 18, color: t.meta })] });
}

export async function exportWord(a: Assessment, photos: Photo[], style: ReportStyle): Promise<Blob> {
  const m = buildReport(a, photos);
  const t = THEMES[style];
  const imgData = new Map<string, ArrayBuffer>();
  await Promise.all(photos.map(async (p) => imgData.set(p.id, await p.blob.arrayBuffer())));

  const run = (text: string, o: Partial<{ bold: boolean; color: string; size: number; font: string; italics: boolean; caps: boolean }> = {}) =>
    new TextRun({ text, bold: o.bold, italics: o.italics, color: o.color ?? t.ink, size: o.size ?? 21, font: o.font ?? t.body, allCaps: o.caps });
  const eyebrow = (text: string) => new Paragraph({ spacing: { after: 60 }, children: [run(text, { font: t.label, size: 16, color: t.accent, caps: true, bold: style === "neutral" })] });
  const h1 = (text: string, pageBreak = false) => new Paragraph({
    heading: HeadingLevel.HEADING_1, pageBreakBefore: pageBreak, spacing: { before: 120, after: 160 },
    children: [new TextRun({ text, font: t.head, size: 44, bold: t.headBold, color: t.ink })],
  });
  const h2 = (text: string) => new Paragraph({
    heading: HeadingLevel.HEADING_2, keepNext: true, spacing: { before: 320, after: 120 },
    children: [new TextRun({ text, font: t.head, size: 30, bold: t.headBold, color: t.ink })],
  });
  const h3 = (text: string) => new Paragraph({ keepNext: true, spacing: { before: 200, after: 80 }, children: [run(text, { bold: true, size: 21 })] });
  const para = (text: string) => text.split("\n").map((line) => new Paragraph({ spacing: { after: 100 }, children: [run(line)] }));

  const border = { style: BorderStyle.SINGLE, size: 4, color: t.rule };
  const borders = { top: border, bottom: border, left: border, right: border, insideHorizontal: border, insideVertical: { style: BorderStyle.NONE, size: 0, color: "FFFFFF" } };
  const cell = (text: string, header = false, fill?: string, right = false) => new TableCell({
    shading: header ? { type: ShadingType.CLEAR, fill: t.thFill, color: "auto" } : fill ? { type: ShadingType.CLEAR, fill, color: "auto" } : undefined,
    margins: { top: 60, bottom: 60, left: 100, right: 100 },
    children: text.split("\n").map((line) => new Paragraph({
      alignment: right ? AlignmentType.RIGHT : AlignmentType.LEFT,
      children: [header ? run(line, { font: t.label, size: 15, color: t.thInk, caps: true, bold: style === "neutral" }) : run(line, { size: 18 })],
    })),
  });
  const table = (headers: string[], rows: string[][], numeric: number[] = [], widths?: number[]) => new Table({
    width: { size: PAGE_W, type: WidthType.DXA },
    columnWidths: widths,
    borders,
    rows: [
      new TableRow({ tableHeader: true, children: headers.map((h, i) => cell(h, true, undefined, numeric.includes(i))) }),
      ...rows.map((r) => new TableRow({ cantSplit: true, children: r.map((c, i) => cell(c, false, undefined, numeric.includes(i))) })),
    ],
  });

  const blocks = (bs: Block[]) => bs.flatMap((b): (Paragraph | Table)[] => {
    switch (b.kind) {
      case "kv": {
        const w = Math.round(PAGE_W * 0.42);
        return [new Table({
          width: { size: PAGE_W, type: WidthType.DXA }, columnWidths: [w, PAGE_W - w],
          borders: { top: border, bottom: border, left: { style: BorderStyle.NONE, size: 0, color: "FFFFFF" }, right: { style: BorderStyle.NONE, size: 0, color: "FFFFFF" }, insideHorizontal: border, insideVertical: { style: BorderStyle.NONE, size: 0, color: "FFFFFF" } },
          rows: b.rows.map((r) => new TableRow({ cantSplit: true, children: [
            new TableCell({ margins: { top: 60, bottom: 60, left: 0, right: 100 }, children: [new Paragraph({ children: [run(r.label, { color: t.meta, size: 18 })] })] }),
            new TableCell({ margins: { top: 60, bottom: 60, left: 100, right: 0 }, children: [
              new Paragraph({ children: [run(r.value, { size: 20 })] }),
              ...(r.note ? [new Paragraph({ children: [run(r.note, { size: 18, color: t.meta })] })] : []),
            ] }),
          ] })),
        }), new Paragraph({ spacing: { after: 80 }, children: [] })];
      }
      case "text":
        return [...(b.title ? [h3(b.title)] : []), ...para(b.text)];
      case "table":
        return [...(b.title ? [h3(b.title)] : []), table(b.headers, b.rows, b.numeric), new Paragraph({ spacing: { after: 80 }, children: [] })];
      case "photos": {
        const out: Paragraph[] = [];
        for (const p of b.photos) {
          const data = imgData.get(p.id);
          if (!data) continue;
          const wPx = b.wide ? 624 : 312; // 6.5in or 3.25in at 96 dpi
          out.push(new Paragraph({ keepNext: true, spacing: { before: 120 }, children: [new ImageRun({ type: "jpg", data, transformation: { width: wPx, height: Math.round((wPx * p.height) / p.width) } })] }));
          if (p.caption) out.push(new Paragraph({ spacing: { after: 160 }, children: [run(p.caption, { size: 17, color: t.meta })] }));
        }
        return out;
      }
    }
  });

  // Group sections the same way as the PDF.
  const groups: { name: string; secs: ReportSection[] }[] = [];
  for (const s of m.sections) {
    const g = groups.find((x) => x.name === s.group);
    if (g) g.secs.push(s); else groups.push({ name: s.group, secs: [s] });
  }

  const body: (Paragraph | Table | TableOfContents)[] = [
    eyebrow("Contents"),
    new Paragraph({ spacing: { before: 120, after: 160 }, children: [new TextRun({ text: "Contents", font: t.head, size: 44, bold: t.headBold, color: t.ink })] }),
    new TableOfContents("Contents", { hyperlink: true, headingStyleRange: "1-2" }),
  ];
  groups.forEach((g, gi) => {
    body.push(new Paragraph({ pageBreakBefore: true, children: [] }), eyebrow(`${String(gi + 1).padStart(2, "0")} — ${g.name}`));
    g.secs.forEach((s, si) => {
      body.push(si === 0 ? h1(s.title) : h2(s.title), ...blocks(s.blocks));
    });
  });
  body.push(new Paragraph({ pageBreakBefore: true, children: [] }), eyebrow(`${String(groups.length + 1).padStart(2, "0")} — Results`), h1("Findings and Recommendations"));
  if (m.findings.length === 0) body.push(...para("No findings recorded."));
  else {
    const widths = [700, 2200, 1500, PAGE_W - 4400];
    body.push(new Table({
      width: { size: PAGE_W, type: WidthType.DXA }, columnWidths: widths, borders,
      rows: [
        new TableRow({ tableHeader: true, children: ["#", "Assessment section", "Classification", "Findings (F) and Recommendations (R)"].map((h) => cell(h, true)) }),
        ...m.findings.map((f) => new TableRow({ cantSplit: true, children: [
          cell(f.n), cell(f.section), cell(f.classification, false, CLASS_FILL[f.classification]),
          new TableCell({ margins: { top: 60, bottom: 60, left: 100, right: 100 }, children: [
            new Paragraph({ children: [run("F. ", { bold: true, size: 18 }), run(f.finding, { size: 18 })] }),
            new Paragraph({ spacing: { before: 60 }, children: [run("R. ", { bold: true, size: 18 }), run(f.recommendation, { size: 18 })] }),
          ] }),
        ] })),
      ],
    }));
  }
  for (const s of m.appendix) {
    body.push(new Paragraph({ pageBreakBefore: true, children: [] }), eyebrow("Appendix"), h1(s.title), ...blocks(s.blocks));
  }

  const footer = new Footer({
    children: [new Paragraph({
      tabStops: [{ type: TabStopType.RIGHT, position: PAGE_W }],
      border: { top: { style: BorderStyle.SINGLE, size: 4, color: t.rule, space: 6 } },
      children: [
        run(`${m.company} – Internal Use Only – Not for Distribution`, { size: 16, color: t.meta }),
        new TextRun({ children: ["\tPage ", PageNumber.CURRENT, " of ", PageNumber.TOTAL_PAGES], size: 16, color: t.meta, font: t.body }),
      ],
    })],
  });

  const meta = (k: string, v: string) => new TableRow({ children: [
    new TableCell({ margins: { top: 80, bottom: 80, left: 0, right: 100 }, children: [new Paragraph({ children: [run(k, { font: t.label, size: 16, color: t.meta, caps: true })] })] }),
    new TableCell({ margins: { top: 80, bottom: 80, left: 100, right: 0 }, children: [new Paragraph({ children: [run(v, { size: 22 })] })] }),
  ] });
  const none = { style: BorderStyle.NONE, size: 0, color: "FFFFFF" };
  const cover = [
    logoPara(a, t, border),
    eyebrow("Assessment report"),
    new Paragraph({ spacing: { after: 240 }, children: [new TextRun({ text: "Physical Security Risk Assessment", font: t.head, size: 72, bold: t.headBold, color: t.ink })] }),
    new Paragraph({ children: [new TextRun({ text: m.company, font: t.head, size: 40, color: t.ink, bold: t.headBold })] }),
    new Paragraph({ spacing: { after: 480 }, children: [run(`${m.facility} · ${m.address}`, { color: t.meta, size: 22 })] }),
    new Table({
      width: { size: PAGE_W, type: WidthType.DXA }, columnWidths: [2800, PAGE_W - 2800],
      borders: { top: border, bottom: border, left: none, right: none, insideHorizontal: border, insideVertical: none },
      rows: [meta("Security tier", m.tier), meta("Assessment date", m.date), meta("Report version", m.version), meta("Classification", "Internal Use Only – Not for Distribution")],
    }),
    new Paragraph({ spacing: { before: 1200 }, children: [run("PREPARED BY", { font: t.label, size: 16, color: t.meta })] }),
    new Paragraph({ children: [new TextRun({ text: "Airiska", font: t.head, size: 30, color: t.ink, bold: t.headBold }), new TextRun({ text: " ●", color: t.accent, size: 30 })] }),
  ];

  const margins = { top: 1080, bottom: 1080, left: 1080, right: 1080 };
  const doc = new Document({
    creator: "Airiska",
    title: `Physical Security Risk Assessment – ${m.company}`,
    features: { updateFields: true },
    background: t.paper ? { color: t.paper } : undefined,
    styles: {
      default: { document: { run: { font: t.body, size: 21, color: t.ink } } },
      paragraphStyles: [
        { id: "Heading1", name: "Heading 1", basedOn: "Normal", next: "Normal", quickFormat: true, run: { font: t.head, size: 44, bold: t.headBold, color: t.ink } },
        { id: "Heading2", name: "Heading 2", basedOn: "Normal", next: "Normal", quickFormat: true, run: { font: t.head, size: 30, bold: t.headBold, color: t.ink } },
      ],
    },
    sections: [
      { properties: { page: { margin: margins } }, children: cover },
      { properties: { page: { margin: margins, pageNumbers: { start: 2 } } }, footers: { default: footer }, children: body },
    ],
  });
  return Packer.toBlob(doc);
}
