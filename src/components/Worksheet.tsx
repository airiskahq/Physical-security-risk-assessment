"use client";
import { createContext, useContext } from "react";
import { SECTIONS, YESNO, standoffRows, type Column, type Question } from "@/lib/schema";
import type { Assessment } from "@/lib/types";
import { companyName, facilityName, frameworkOf, sideName, unitsOf } from "@/lib/types";
import { ENTERPRISE } from "@/lib/frameworks";
import { unitLabel, type UnitSystem } from "@/lib/units";
import { DAYS } from "@/lib/lists";
import { CONTACT_ROLES } from "./SpecialFields";
import { fmtText } from "./Help";
import { cssString } from "@/lib/cssString";

const UnitsCtx = createContext<UnitSystem>("imperial");
function useLbl() {
  const u = useContext(UnitsCtx);
  return (l: string, unit?: Column["unit"]) => fmtText(l, u) + (unit ? ` (${unitLabel(unit, u)})` : "");
}

// Printable blank field worksheet, generated from the same question set.
const Box = ({ label, round }: { label: string; round?: boolean }) => (
  <span className="ws-box"><i className={round ? "round" : ""} />{label}</span>
);

function ColumnInput({ c }: { c: Column }) {
  if (c.type === "yesno") return <div>{YESNO.slice(0, 3).map((o) => <Box key={o} label={o} round />)}</div>;
  if (c.type === "select") return <div>{c.options!.map((o) => <Box key={o} label={o} round />)}</div>;
  if (c.type === "multiselect") return <div>{c.options!.map((o) => <Box key={o} label={o} />)}</div>;
  if (c.type === "longtext") return <><div className="ws-line" /><div className="ws-line" /></>;
  return <div className="ws-line" />;
}

function ColumnSet({ cols }: { cols: Column[] }) {
  const lbl = useLbl();
  return (
    <>
      {cols.map((c) => (
        <div key={c.key} style={{ marginTop: 4 }}>
          <div style={{ fontSize: "9.5pt", fontWeight: 600 }}>{lbl(c.label, c.unit)}</div>
          <ColumnInput c={c} />
        </div>
      ))}
    </>
  );
}

function Q({ q, sides, tiers }: { q: Question; sides: string[]; tiers: string[] }) {
  const lbl = useLbl();
  const units = useContext(UnitsCtx);
  const fu = q.followUp && (
    <div style={{ fontSize: "9pt", marginTop: 4 }}>If {q.followUp.when}: {q.followUp.columns.map((c) => c.label).join(" · ")}<div className="ws-line" /></div>
  );
  const head = <div style={{ fontWeight: 600 }}>{lbl(q.label + (q.labelIntl ? ` / ${q.labelIntl}` : ""), q.unit)}{q.showIf ? <span style={{ fontWeight: 400, color: "#4B5563" }}> ({q.showIf.equals} only)</span> : null} {q.type === "multiselect" && <span style={{ fontWeight: 400, color: "#4B5563" }}>(☐ any)</span>}{q.type === "select" && <span style={{ fontWeight: 400, color: "#4B5563" }}>(○ one)</span>}</div>;
  switch (q.type) {
    case "yesno":
      return <div className="ws-q">{head}<div>{YESNO.map((o) => <Box key={o} label={o} round />)}</div>{fu}<div className="ws-line" /></div>;
    case "tier":
      return <div className="ws-q">{head}<div>{tiers.map((o) => <Box key={o} label={o} round />)}</div></div>;
    case "units":
      return <div className="ws-q">{head}<div><Box label="Imperial" round /><Box label="Metric" round /></div></div>;
    case "logo":
    case "maplink":
      return null;
    case "hours":
      return (
        <div className="ws-q">{head}
          <div>{DAYS.map((d) => <Box key={d} label={d} />)}<Box label="24/7" /></div>
          <div style={{ display: "flex", gap: 8, alignItems: "flex-end" }}><span>Opens</span><div className="ws-line" style={{ flex: 1 }} /><span>Closes</span><div className="ws-line" style={{ flex: 1 }} /></div>
        </div>
      );
    case "contacts":
      return (
        <div className="ws-q">{head}
          <table style={{ fontSize: "9.5pt", marginTop: 4 }}>
            <thead><tr>{["Role", "Name / organization", "Phone", "Email", "Note"].map((h) => <th key={h} style={{ background: "#F3F4F6", fontFamily: "inherit", textTransform: "none", letterSpacing: 0, color: "#111" }}>{h}</th>)}</tr></thead>
            <tbody>{CONTACT_ROLES.slice(0, 9).concat(["", ""]).map((r, i) => <tr key={i}><td style={{ height: 26, borderBottom: "1px solid #D1D5DB", fontSize: "9pt" }}>{r}</td>{[0, 1, 2, 3].map((k) => <td key={k} style={{ borderBottom: "1px solid #D1D5DB" }} />)}</tr>)}</tbody>
          </table>
        </div>
      );
    case "participants":
      return (
        <div className="ws-q">{head}
          <table style={{ fontSize: "9.5pt", marginTop: 4 }}>
            <thead><tr>{["Name", "Title / organization", "Role", "How", "Date", "Topics", "Name in report?"].map((h) => <th key={h} style={{ background: "#F3F4F6", fontFamily: "inherit", textTransform: "none", letterSpacing: 0, color: "#111" }}>{h}</th>)}</tr></thead>
            <tbody>{[0, 1, 2, 3, 4].map((i) => <tr key={i}>{[0, 1, 2, 3, 4, 5, 6].map((k) => <td key={k} style={{ height: 26, borderBottom: "1px solid #D1D5DB" }} />)}</tr>)}</tbody>
          </table>
        </div>
      );
    case "select":
      return <div className="ws-q">{head}<div>{q.options!.map((o) => <Box key={o} label={o} round />)}</div></div>;
    case "multiselect":
      return <div className="ws-q">{head}<div>{q.options!.map((o) => <Box key={o} label={o} />)}</div></div>;
    case "longtext":
      return <div className="ws-q">{head}<div className="ws-line" /><div className="ws-line" /><div className="ws-line" /></div>;
    case "photos":
      return <div className="ws-q">{head}<div style={{ display: "flex", gap: 8, alignItems: "flex-end" }}><span>Photo #s</span><div className="ws-line" style={{ flex: 1 }} /></div><div style={{ fontSize: "9pt", color: "#4B5563" }}>{q.prompt}</div></div>;
    case "sides":
      return (
        <div className="ws-q">{head}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0,1fr))", gap: 8 }}>
            {sides.map((s) => <div key={s} className="ws-side"><div style={{ fontWeight: 700 }}>{s} &nbsp; <span style={{ fontWeight: 400 }}><Box label="N" /><Box label="E" /><Box label="S" /><Box label="W" /></span></div><ColumnSet cols={q.columns!} /></div>)}
          </div>
        </div>
      );
    case "rows":
      return (
        <div className="ws-q">{head}
          <table style={{ fontSize: "9.5pt", marginTop: 4 }}>
            <thead><tr>{q.columns!.map((c) => <th key={c.key} style={{ background: "#F3F4F6", fontFamily: "inherit", textTransform: "none", letterSpacing: 0, color: "#111" }}>{lbl(c.label, c.unit)}</th>)}</tr></thead>
            <tbody>{[0, 1, 2, 3].map((i) => <tr key={i}>{q.columns!.map((c) => <td key={c.key} style={{ height: 26, borderBottom: "1px solid #D1D5DB" }} />)}</tr>)}</tbody>
          </table>
        </div>
      );
    case "fixedrows":
      return (
        <div className="ws-q">{head}
          {q.rowLabels!.map((l) => <div key={l} className="ws-side"><div style={{ fontWeight: 700 }}>{l}</div><ColumnSet cols={q.columns!} /></div>)}
        </div>
      );
    case "reference":
      return <div className="ws-q">{head}<div style={{ fontSize: "9pt" }}>{standoffRows(units).map((r) => r.join(" · ")).join("  |  ")}</div></div>;
    case "tcoa":
      return (
        <div className="ws-q">
          <div style={{ fontWeight: 600 }}>Threat groups (score 1–5)</div>
          <div className="ws-line" /><div className="ws-line" />
          <div style={{ fontWeight: 600, marginTop: 6 }}>TCOA #1</div><div className="ws-line" /><div className="ws-line" />
          <div style={{ fontWeight: 600, marginTop: 6 }}>TCOA #2</div><div className="ws-line" /><div className="ws-line" />
        </div>
      );
    default:
      return <div className="ws-q" style={{ display: "grid", gridTemplateColumns: "45% 1fr", gap: 12, alignItems: "end" }}>{head}<div className="ws-line" /></div>;
  }
}

export function Worksheet({ a, back }: { a?: Assessment; back: () => void }) {
  const tiers = (a ? frameworkOf(a) : ENTERPRISE).tiers.map((t) => t.name);
  const sides = a ? a.sides.map(sideName) : ["Side 1", "Side 2", "Side 3", "Side 4"];
  const company = a ? companyName(a) : "[COMPANY NAME]";
  const fac = a ? facilityName(a) : "";
  return (
    <UnitsCtx.Provider value={a ? unitsOf(a) : "imperial"}>
    <div className="doc ws">
      <style>{`@media print { html, body { background: #fff !important } } @page { size: letter; margin: .5in .55in .6in; background: #fff;
        @bottom-left { content: ${cssString(`${company} – Internal Use Only – Not for Distribution · Prepared by Airiska`)}; font: 8pt system-ui, sans-serif; color: #4B5563; }
        @bottom-right { content: "Sheet " counter(page) " of " counter(pages); font: 8pt system-ui, sans-serif; color: #4B5563; } }`}</style>
      <div className="doc-toolbar no-print">
        <button type="button" className="btn btn-secondary" onClick={back}>← Back</button>
        <span className="small muted">Blank field worksheet: tick boxes for pick-lists, lines for notes, photo numbers to match photos later.</span>
        <button type="button" className="btn btn-primary" onClick={() => window.print()}>Print worksheet</button>
      </div>
      {SECTIONS.map((s, i) => (
        <section key={s.id} className="sheet" style={{ paddingTop: ".5in", breakAfter: SECTIONS[i + 1]?.group === s.group ? "auto" : "page", breakInside: "auto" }}>
          <div style={{ display: "flex", justifyContent: "space-between", gap: 16, alignItems: "flex-start" }}>
            <div>
              <div style={{ fontSize: "8.5pt", fontWeight: 600, letterSpacing: ".12em", color: "#4B5563", textTransform: "uppercase" }}>Field worksheet · {s.group}</div>
              <div style={{ fontSize: "16pt", fontWeight: 700 }}>{s.title}</div>
              {s.naSwitch && <div style={{ fontSize: "10pt", marginTop: 4 }}>☐ Not applicable (skip this section)</div>}
            </div>
            <div style={{ textAlign: "right", fontSize: "8.5pt" }}>
              <div style={{ fontWeight: 600, letterSpacing: ".1em", color: "#4B5563" }}>WORKSHEET ID</div>
              <div style={{ fontFamily: "var(--mono)", fontWeight: 600 }}>PSA-{(a?.id ?? "BLANK").slice(0, 6).toUpperCase()}-{String(i + 1).padStart(2, "0")}</div>
            </div>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(4, minmax(0,1fr))", gap: 12, margin: "8px 0 6px", fontSize: "8.5pt" }}>
            {["Facility", "Assessor", "Date", "Time"].map((h) => (
              <div key={h}><div style={{ fontWeight: 600, letterSpacing: ".08em", color: "#4B5563" }}>{h.toUpperCase()}</div><div className="ws-line" style={{ height: 18 }}>{h === "Facility" ? <span style={{ fontSize: "9pt" }}>{fac}</span> : null}</div></div>
            ))}
          </div>
          {s.showIf && <div style={{ fontSize: "9pt", color: "#4B5563" }}>Only if business functions include {s.showIf.includesAny.join(" or ")}.</div>}
          {s.questions.map((q) => <Q key={q.key} q={q} sides={sides} tiers={tiers} />)}
          <div style={{ fontSize: "8.5pt", color: "#4B5563", marginTop: 8 }}>☐ = pick any that apply · ○ = pick one · Finding? Circle the question number and note it here.</div>
        </section>
      ))}
    </div>
    </UnitsCtx.Provider>
  );
}
