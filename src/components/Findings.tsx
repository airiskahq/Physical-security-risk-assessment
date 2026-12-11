"use client";
import { useEffect } from "react";
import { CLASSIFICATIONS, SECTIONS } from "@/lib/schema";
import type { Assessment, Classification, Finding } from "@/lib/types";
import { classify, uid } from "@/lib/types";
import { Chips } from "./Fields";

const CLASS_BADGE: Record<Classification, string> = { Critical: "b-danger", High: "b-accent", Medium: "b-warning", Low: "b-neutral", Informational: "b-info" };
const LIKE = ["1 Unlikely", "2 Possible", "3 Likely", "4 Almost certain"];
const IMP = ["1 Minor", "2 Moderate", "3 Major", "4 Severe"];

export function Findings({ a, update, go, focusId }: { a: Assessment; update: (fn: (a: Assessment) => Assessment) => void; go: (r: string) => void; focusId?: string }) {
  useEffect(() => {
    if (focusId) document.getElementById(`f-${focusId}`)?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [focusId]);

  const setF = (id: string, patch: Partial<Finding>) =>
    update((x) => ({
      ...x,
      findings: x.findings.map((f) => {
        if (f.id !== id) return f;
        const n = { ...f, ...patch };
        if (!n.manualClass && n.classification !== "Informational") n.classification = classify(n.likelihood, n.impact);
        return n;
      }),
    }));

  const counts = CLASSIFICATIONS.map((c) => [c, a.findings.filter((f) => f.classification === c).length] as const);

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <div className="eyebrow">Report section</div>
          <h1>Findings and Recommendations</h1>
          <p className="muted" style={{ marginTop: 6 }}>Rate likelihood and impact from 1 to 4; the product sets the classification. Critical 12–16 · High 8–9 · Medium 4–6 · Low 1–3. Informational records an observation with no rating, e.g. “No weather radio; alerts come by phone.”</p>
        </div>
        <button type="button" className="btn btn-primary" onClick={() => update((x) => ({ ...x, findings: [...x.findings, { id: uid(), section: "policy", likelihood: 2, impact: 2, classification: "Medium", finding: "", recommendation: "" }] }))}>+ Add finding</button>
      </div>

      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 24 }}>
        {counts.map(([c, n]) => <span key={c} className={`badge ${CLASS_BADGE[c]}`}>{c} · {n}</span>)}
      </div>

      {a.findings.length === 0 && (
        <div className="panel muted">No findings yet. Use “Flag as finding” on any question, or add one here.</div>
      )}

      <div className="qlist">
        {a.findings.map((f, i) => (
          <div key={f.id} id={`f-${f.id}`} className="q">
            <div className="q-head">
              <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
                <span className="mono muted">.{String(i + 1).padStart(2, "0")}</span>
                <span className={`badge ${CLASS_BADGE[f.classification]}`}>{f.classification}</span>
              </div>
              <div className="q-tools">
                {f.ref && <button type="button" className="btn btn-ghost btn-sm" onClick={() => go(`s/${f.section}`)}>Go to question</button>}
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => update((x) => ({ ...x, findings: x.findings.filter((y) => y.id !== f.id) }))}>Delete</button>
              </div>
            </div>
            <div className="fields-grid">
              <div className="field">
                <label htmlFor={`sec-${f.id}`}>Assessment section</label>
                <select id={`sec-${f.id}`} className="input" value={f.section} onChange={(e) => setF(f.id, { section: e.target.value })}>
                  {SECTIONS.map((s) => <option key={s.id} value={s.id}>{s.title}</option>)}
                </select>
              </div>
              <div className="field">
                <label htmlFor={`cls-${f.id}`}>Classification</label>
                <select id={`cls-${f.id}`} className="input" value={f.manualClass || f.classification === "Informational" ? f.classification : ""}
                  onChange={(e) => setF(f.id, e.target.value
                    ? { manualClass: e.target.value !== "Informational", classification: e.target.value as Classification }
                    : { manualClass: false, classification: classify(f.likelihood, f.impact) })}>
                  <option value="">Automatic ({classify(f.likelihood, f.impact)})</option>
                  {CLASSIFICATIONS.map((c) => <option key={c}>{c}</option>)}
                </select>
              </div>
              {f.classification !== "Informational" && <>
              <div className="field" style={{ gridColumn: "1 / -1" }}>
                <label>Likelihood of exploitation</label>
                <Chips label="Likelihood" square options={LIKE} value={LIKE[f.likelihood - 1]} onChange={(v) => v && setF(f.id, { likelihood: LIKE.indexOf(v as string) + 1 })} />
              </div>
              <div className="field" style={{ gridColumn: "1 / -1" }}>
                <label>Impact if exploited</label>
                <Chips label="Impact" square options={IMP} value={IMP[f.impact - 1]} onChange={(v) => v && setF(f.id, { impact: IMP.indexOf(v as string) + 1 })} />
              </div>
              </>}
              <div className="field" style={{ gridColumn: "1 / -1" }}>
                <label htmlFor={`fd-${f.id}`}>Finding (F)</label>
                <textarea id={`fd-${f.id}`} className="input" value={f.finding} onChange={(e) => setF(f.id, { finding: e.target.value })} />
              </div>
              <div className="field" style={{ gridColumn: "1 / -1" }}>
                <label htmlFor={`rc-${f.id}`}>Recommendation (R){f.classification === "Informational" ? " · optional" : ""}</label>
                <textarea id={`rc-${f.id}`} className="input" placeholder="Physical, technical or procedural fix the client can carry out" value={f.recommendation} onChange={(e) => setF(f.id, { recommendation: e.target.value })} />
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
