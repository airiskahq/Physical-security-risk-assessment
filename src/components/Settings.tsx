"use client";
import { useEffect, useState } from "react";
import * as db from "@/lib/db";
import { BUILT_IN_FRAMEWORKS, copyFramework, type TierFramework } from "@/lib/frameworks";
import { uid } from "@/lib/types";
import { Chips } from "./Fields";

export function SettingsView({ notify }: { notify: (m: string) => void }) {
  const [st, setSt] = useState<db.Settings | null>(null);
  const [edit, setEdit] = useState<string | null>(null);
  useEffect(() => { db.getSettings().then(setSt); }, []);
  if (!st) return null;

  const save = (next: db.Settings) => { setSt(next); void db.saveSettings(next); };
  const all = [...BUILT_IN_FRAMEWORKS, ...st.frameworks];
  const setFw = (id: string, fn: (f: TierFramework) => TierFramework) =>
    save({ ...st, frameworks: st.frameworks.map((f) => (f.id === id ? fn(f) : f)) });

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <div className="eyebrow">This device</div>
          <h1>Settings</h1>
          <p className="muted" style={{ marginTop: 6 }}>Defaults for new assessments. Each assessment keeps its own copy of the units and tier framework it started with, so changing these never alters work in progress.</p>
        </div>
      </div>

      <div className="qlist">
        <div className="q">
          <div className="qlabel">Default units for new assessments</div>
          <Chips label="Default units" square options={["Imperial (ft, mi, sq ft)", "Metric (m, km, m²)"]}
            value={st.units === "metric" ? "Metric (m, km, m²)" : "Imperial (ft, mi, sq ft)"}
            onChange={(v) => v && save({ ...st, units: String(v).startsWith("Metric") ? "metric" : "imperial" })} />
          <p className="hint">Metric also starts new assessments with an international address. Either can be changed on the assessment.</p>
        </div>

        <div className="q">
          <div className="qlabel">Tier frameworks</div>
          <p className="hint" style={{ marginTop: -4 }}>Pick the default for new assessments. To set up a client&apos;s own tiers, copy a framework and edit the copy.</p>
          <div className="settings-fw">
            {all.map((f) => (
              <div key={f.id} className="row-block">
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                  <div>
                    <b>{f.name}</b> {f.builtIn && <span className="badge b-neutral">Built in</span>} {st.defaultFramework === f.id && <span className="badge b-success">Default</span>}
                    <div className="hint">{f.tiers.length} tiers · {f.requirements.length} requirements · {f.description}</div>
                  </div>
                  <div style={{ display: "flex", gap: 4, flexWrap: "wrap" }}>
                    {st.defaultFramework !== f.id && <button type="button" className="btn btn-ghost btn-sm" onClick={() => save({ ...st, defaultFramework: f.id })}>Make default</button>}
                    <button type="button" className="btn btn-ghost btn-sm" onClick={() => {
                      const c = copyFramework(f, `${f.name} (copy)`, uid());
                      save({ ...st, frameworks: [...st.frameworks, c] }); setEdit(c.id); notify("Copied. Rename it for your client.");
                    }}>Copy</button>
                    {!f.builtIn && <button type="button" className="btn btn-secondary btn-sm" onClick={() => setEdit(edit === f.id ? null : f.id)}>{edit === f.id ? "Done" : "Edit"}</button>}
                    {!f.builtIn && <button type="button" className="btn btn-ghost btn-sm" onClick={() => {
                      save({ ...st, frameworks: st.frameworks.filter((x) => x.id !== f.id), defaultFramework: st.defaultFramework === f.id ? "enterprise" : st.defaultFramework });
                    }}>Delete</button>}
                  </div>
                </div>
                {edit === f.id && !f.builtIn && <FrameworkEditor f={f} onChange={(fn) => setFw(f.id, fn)} />}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function FrameworkEditor({ f, onChange }: { f: TierFramework; onChange: (fn: (f: TierFramework) => TierFramework) => void }) {
  return (
    <div style={{ marginTop: 16, display: "flex", flexDirection: "column", gap: 12 }}>
      <div className="field"><label>Name</label><input className="input" value={f.name} onChange={(e) => onChange((x) => ({ ...x, name: e.target.value }))} /></div>
      <div className="field"><label>Description</label><textarea className="input" value={f.description} onChange={(e) => onChange((x) => ({ ...x, description: e.target.value }))} /></div>
      <div className="field"><label>How to choose a tier</label><textarea className="input" value={f.howToChoose} onChange={(e) => onChange((x) => ({ ...x, howToChoose: e.target.value }))} /></div>

      <div className="label" style={{ marginTop: 8 }}>Tiers (lowest first)</div>
      {f.tiers.map((t, i) => (
        <div key={i} className="fields-grid" style={{ alignItems: "end" }}>
          <div className="field"><label>Tier {i + 1} name</label><input className="input" value={t.name} onChange={(e) => onChange((x) => ({ ...x, tiers: x.tiers.map((y, j) => (j === i ? { ...y, name: e.target.value } : y)) }))} /></div>
          <div className="field"><label>Summary</label><input className="input" value={t.description} onChange={(e) => onChange((x) => ({ ...x, tiers: x.tiers.map((y, j) => (j === i ? { ...y, description: e.target.value } : y)) }))} /></div>
          {f.tiers.length > 1 && i === f.tiers.length - 1 && (
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => onChange((x) => ({ ...x, tiers: x.tiers.slice(0, -1), requirements: x.requirements.map((r) => ({ ...r, minTier: Math.min(r.minTier, x.tiers.length - 1) })) }))}>Remove top tier</button>
          )}
        </div>
      ))}
      <button type="button" className="btn btn-secondary btn-sm" style={{ alignSelf: "flex-start" }} onClick={() => onChange((x) => ({ ...x, tiers: [...x.tiers, { name: `Tier ${x.tiers.length + 1}`, description: "" }] }))}>+ Add tier</button>

      <div className="label" style={{ marginTop: 8 }}>Requirements</div>
      {f.requirements.map((r, i) => (
        <div key={i} style={{ display: "grid", gridTemplateColumns: "1fr 180px auto", gap: 8, alignItems: "center" }}>
          <input className="input" aria-label={`Requirement ${i + 1}`} value={r.text} onChange={(e) => onChange((x) => ({ ...x, requirements: x.requirements.map((y, j) => (j === i ? { ...y, text: e.target.value } : y)) }))} />
          <select className="input" aria-label={`Lowest tier for requirement ${i + 1}`} value={r.minTier} onChange={(e) => onChange((x) => ({ ...x, requirements: x.requirements.map((y, j) => (j === i ? { ...y, minTier: Number(e.target.value) } : y)) }))}>
            {f.tiers.map((t, k) => <option key={k} value={k + 1}>From {t.name}</option>)}
          </select>
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => onChange((x) => ({ ...x, requirements: x.requirements.filter((_, j) => j !== i) }))}>Remove</button>
        </div>
      ))}
      <button type="button" className="btn btn-secondary btn-sm" style={{ alignSelf: "flex-start" }} onClick={() => onChange((x) => ({ ...x, requirements: [...x.requirements, { text: "", minTier: 1 }] }))}>+ Add requirement</button>
    </div>
  );
}
