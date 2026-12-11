"use client";
import { useEffect, useState, type ReactNode } from "react";
import type { HelpBlock } from "@/lib/help";
import { helpPage, USER_GUIDE_URL } from "@/lib/helpContent";
import { helpLen, type UnitSystem } from "@/lib/units";

/** Replaces {ft:14} in help and labels with the measurement in the assessment's units. */
export function fmtText(s: string, units: UnitSystem = "imperial"): string {
  return s.replace(/\{ft:(\d+(?:\.\d+)?)\}/g, (_, n) => helpLen(Number(n), units));
}

export function openGuide(route: string) {
  try { sessionStorage.setItem("psra-return", JSON.stringify({ hash: window.location.hash, y: window.scrollY })); } catch {}
  window.location.hash = `#/help/${route}`;
}

export function HelpBlocks({ blocks, units }: { blocks: HelpBlock[]; units?: UnitSystem }) {
  const t = (s: string) => fmtText(s, units);
  return (
    <div className="helpblocks">
      {blocks.map((b, i): ReactNode => {
        if (typeof b === "string") return <p key={i}>{t(b)}</p>;
        if ("h" in b) return <h3 key={i} className="help-h">{t(b.h)}</h3>;
        if ("ul" in b) return <ul key={i}>{b.ul.map((x) => <li key={x}>{t(x)}</li>)}</ul>;
        if ("ol" in b) return <ol key={i}>{b.ol.map((x) => <li key={x}>{t(x)}</li>)}</ol>;
        if ("note" in b) return <div key={i} className="callout" style={{ margin: "12px 0" }}>{t(b.note)}</div>;
        if ("table" in b) return (
          <div key={i} className="tbl help-tbl">
            <table>
              <thead><tr>{b.table.head.map((h, j) => <th key={j}>{h}</th>)}</tr></thead>
              <tbody>{b.table.rows.map((r, j) => <tr key={j}>{r.map((c, k) => <td key={k} style={k === 0 ? { fontWeight: 500 } : undefined}>{t(c)}</td>)}</tr>)}</tbody>
            </table>
          </div>
        );
        if ("links" in b) return (
          <ul key={i} className="help-links">
            {b.links.map((l) => <li key={l.url}><a href={l.url} target="_blank" rel="noreferrer">{l.label} ↗</a></li>)}
          </ul>
        );
        if ("guide" in b) return (
          <button key={i} type="button" className="btn btn-secondary" style={{ marginTop: 8 }} onClick={() => openGuide(b.guide.route)}>{b.guide.label} →</button>
        );
        if ("cards" in b) return (
          <div key={i} className="factor-cards">
            {b.cards.map((c, j) => <div key={j} className="factor"><b>{c.k}</b><div><strong>{c.t}</strong><span>{c.d}</span></div></div>)}
          </div>
        );
        if ("doDont" in b) return (
          <div key={i} className="dodont">
            <div className="panel"><div className="label" style={{ color: "var(--olive)" }}>✓ Do</div><ul>{b.doDont.do.map((x) => <li key={x}>{x}</li>)}</ul></div>
            <div className="panel"><div className="label" style={{ color: "var(--danger)" }}>✕ Don&apos;t</div><ul>{b.doDont.dont.map((x) => <li key={x}>{x}</li>)}</ul></div>
          </div>
        );
        return null;
      })}
    </div>
  );
}

/** A help panel: either markdown-built HTML (content/help) or blocks built from data. */
export interface HelpView { title: string; html?: string; blocks?: HelpBlock[] }

/** Renders help HTML from content/help, converting {ft:N} to the assessment's units. */
export function HelpHtml({ html, units }: { html: string; units?: UnitSystem }) {
  return (
    <div className="helpblocks" dangerouslySetInnerHTML={{ __html: fmtText(html, units) }}
      onClick={(e) => {
        const a = (e.target as HTMLElement).closest("a");
        const href = a?.getAttribute("href") ?? "";
        if (href.startsWith("#/help/")) { e.preventDefault(); openGuide(href.slice(7)); }
      }} />
  );
}

export function HelpDrawer({ help, units, onClose, children }: { help: HelpView; units?: UnitSystem; onClose: () => void; children?: ReactNode }) {
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [onClose]);
  return (
    <>
      <div className="drawer-back" onClick={onClose} />
      <aside className="drawer" role="dialog" aria-label={`Guidance: ${help.title}`}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <span className="label">Guidance</span>
          <button type="button" className="btn btn-ghost btn-sm" onClick={onClose}>Close</button>
        </div>
        <h2 style={{ marginTop: 4, marginBottom: 12 }}>{help.title}</h2>
        {help.html !== undefined && <HelpHtml html={help.html} units={units} />}
        {help.blocks && <HelpBlocks blocks={help.blocks} units={units} />}
        {children}
      </aside>
    </>
  );
}

export function InfoButton({ help, units, label, children }: { help: HelpView; units?: UnitSystem; label?: string; children?: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" className="iconbtn iconbtn-sm" aria-label={label ?? `About ${help.title}`} onClick={() => setOpen(true)}>i</button>
      {open && <HelpDrawer help={help} units={units} onClose={() => setOpen(false)}>{children}</HelpDrawer>}
    </>
  );
}

export function GuidePage({ id }: { id: string }) {
  const g = helpPage(`guide-${id}`);
  const back = () => {
    let ret: { hash: string; y: number } | null = null;
    try { ret = JSON.parse(sessionStorage.getItem("psra-return") ?? "null"); } catch {}
    if (ret?.hash) {
      try { sessionStorage.setItem("psra-restore-y", String(ret.y)); } catch {}
      window.location.hash = ret.hash;
    } else window.location.hash = "#/";
  };
  if (!g) return <div className="page"><p>Guide not found.</p><button className="btn btn-secondary" onClick={back}>← Back</button></div>;
  const bar = (
    <div className="guide-bar no-print">
      <button type="button" className="btn btn-secondary" onClick={back}>← Back to the assessment</button>
      <span style={{ display: "flex", gap: 8 }}>
        <a className="btn btn-ghost" href={USER_GUIDE_URL} target="_blank" rel="noreferrer">Full user guide (PDF) ↗</a>
        <button type="button" className="btn btn-ghost" onClick={() => window.print()}>Print this guide</button>
      </span>
    </div>
  );
  return (
    <div className="page guide-page">
      {bar}
      <div className="eyebrow" style={{ marginTop: 24 }}>Guide</div>
      <h1 style={{ marginTop: 4 }}>{g.title}</h1>
      <hr className="rule" />
      <HelpHtml html={g.html} />
      <div style={{ marginTop: 48 }}>{bar}</div>
    </div>
  );
}

/** Header "?" button: help for the page you're on, plus the full user guide. */
export function PageHelpButton({ pageId, units }: { pageId: string; units?: UnitSystem }) {
  const [open, setOpen] = useState(false);
  const page = helpPage(pageId);
  return (
    <>
      <button type="button" className="iconbtn" aria-label="Help for this page" title="Help" onClick={() => setOpen(true)}>?</button>
      {open && (
        <HelpDrawer units={units} onClose={() => setOpen(false)} help={{ title: page?.title ?? "Help", html: page ? `${page.summary ? `<p>${page.summary}</p>` : ""}${page.html}` : "" }}>
          <div className="callout" style={{ marginTop: 20 }}>
            Need more? <a href={USER_GUIDE_URL} target="_blank" rel="noreferrer">Open the full user guide (PDF) ↗</a>
          </div>
        </HelpDrawer>
      )}
    </>
  );
}
