"use client";
import { useRef, useState } from "react";
import type { Assessment } from "@/lib/types";
import { companyName, facilityName } from "@/lib/types";
import { SECTIONS, questionVisible, sectionNA } from "@/lib/schema";
import { isAnswered } from "./Workspace";
import { logoOf } from "@/lib/backupCheck";

function pct(a: Assessment) {
  const ids = SECTIONS.filter((s) => !sectionNA(s, a.answers)).flatMap((s) => s.questions
    .filter((q) => !["photos", "reference", "tcoa", "units", "logo", "maplink"].includes(q.type) && questionVisible(q, a.answers))
    .map((q) => `${s.id}.${q.key}`));
  return Math.round((ids.filter((id) => isAnswered(a.answers[id])).length / ids.length) * 100);
}

export function Home({ list, onNew, onOpen, onDelete, onImport }: {
  list: Assessment[]; onNew: () => void; onOpen: (id: string) => void; onDelete: (id: string) => void; onImport: (f: File) => void;
}) {
  const file = useRef<HTMLInputElement>(null);
  const [confirm, setConfirm] = useState<string | null>(null);
  return (
    <div className="page">
      <div className="page-head">
        <div>
          <div className="eyebrow" style={{ textTransform: "none", letterSpacing: ".04em" }}>Airiska</div>
          <h1>Assessments</h1>
          <p className="muted" style={{ marginTop: 6 }}>Everything is saved on this device as you work, including offline. Save a backup file from Export to keep a copy.</p>
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          <input ref={file} type="file" accept=".json,application/json" hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) onImport(f); e.target.value = ""; }} />
          <button type="button" className="btn btn-secondary" onClick={() => file.current?.click()}>Import backup file</button>
          <button type="button" className="btn btn-primary" onClick={onNew}>+ New assessment</button>
        </div>
      </div>

      {list.length === 0 ? (
        <div className="panel" style={{ textAlign: "center", padding: 48 }}>
          <h2>No assessments yet</h2>
          <p className="muted" style={{ marginTop: 8 }}>Start one here, or print a blank field worksheet to fill in on site.</p>
          <div style={{ display: "flex", gap: 8, justifyContent: "center", marginTop: 16 }}>
            <a className="btn btn-secondary" href="#/worksheet">Blank field worksheet</a>
            <button type="button" className="btn btn-primary" onClick={onNew}>+ New assessment</button>
          </div>
        </div>
      ) : (
        <div className="grid-cards">
          {list.map((a) => {
            const p = pct(a);
            const counts = a.findings.length;
            return (
              <div key={a.id} className="card">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {logoOf(a) ? <img className="card-logo" src={logoOf(a)} alt="" /> : null}
                <div className="label">Updated {new Date(a.updatedAt).toLocaleString()}</div>
                <h3>{companyName(a)}</h3>
                <div className="muted small">{facilityName(a)}{a.answers["facility.city"] ? ` · ${a.answers["facility.city"]}` : ""}</div>
                <div className="meter" aria-label={`${p}% answered`}><span style={{ width: `${p}%` }} /></div>
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                  <span className="badge b-neutral">{p}% answered</span>
                  <span className="badge b-neutral">{counts} finding{counts === 1 ? "" : "s"}</span>
                  {a.answers["facility.tier"] ? <span className="badge b-neutral">{String(a.answers["facility.tier"])}</span> : null}
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", marginTop: 8 }}>
                  {confirm === a.id ? (
                    <span style={{ display: "flex", gap: 6, alignItems: "center" }}>
                      <span className="small">Delete for good?</span>
                      <button type="button" className="btn btn-danger btn-sm" onClick={() => { onDelete(a.id); setConfirm(null); }}>Delete</button>
                      <button type="button" className="btn btn-ghost btn-sm" onClick={() => setConfirm(null)}>Cancel</button>
                    </span>
                  ) : <button type="button" className="btn btn-ghost btn-sm" onClick={() => setConfirm(a.id)}>Delete</button>}
                  <button type="button" className="btn btn-secondary btn-sm" onClick={() => onOpen(a.id)}>Open</button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
