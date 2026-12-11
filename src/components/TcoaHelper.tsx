"use client";
import { ATTACK_METHODS, MDSHARPP, THREAT_GROUPS, THREAT_SCALE } from "@/lib/schema";
import type { Tcoa } from "@/lib/types";
import { draftTcoa, groupFor, rankMethods } from "@/lib/tcoa";
import { CRIT_MEANING, GROUP_DESC, MD_ANCHORS } from "@/lib/help";
import { helpCard } from "@/lib/helpContent";
import { fmtMeasure, type UnitSystem } from "@/lib/units";
import { Chips } from "./Fields";
import { InfoButton } from "./Help";

const METHOD_DESC: Record<string, string> = {
  "Forced entry": "Breaking in through doors, windows, roof or fences.",
  "Tailgating / social engineering": "Following staff through doors, posing as a vendor.",
  "Theft of assets or data media": "Removing equipment, stock, backup tapes or drives.",
  "Active assailant": "Armed person attacking people on site.",
  "Vehicle-borne IED": "Explosives in a vehicle, parked or driven close.",
  "Person-borne IED": "Explosives carried or worn by a person.",
  "Placed IED / suspicious package": "Device left on site or mailed in.",
  Arson: "Deliberately set fire.",
  "Sabotage of utilities": "Cutting power, water, gas or telecom.",
  "Vehicle ramming": "Driving into the building or people.",
  "Surveillance / reconnaissance": "Watching or photographing the site to plan.",
};

function StepHead({ n, title, help, units }: { n: string; title: string; help?: "groups" | "methods" | "grid" | "criticality" | "writing"; units: UnitSystem }) {
  const card = help ? helpCard(`tcoa.step.${help}`) : undefined;
  return (
    <>
      <div className="label">{n}</div>
      <div style={{ display: "flex", alignItems: "center", gap: 8, margin: "4px 0 12px" }}>
        <h3 style={{ margin: 0 }}>{title}</h3>
        {card && <InfoButton help={card} units={units} />}
      </div>
    </>
  );
}

const CRIT = [
  { key: "life", label: "Loss of life" },
  { key: "property", label: "Property damage" },
  { key: "disruption", label: "Disruption of operations" },
  { key: "advantage", label: "Advantage gained by adversary" },
];

export function TcoaHelper({ t, onChange, facility, units, answers }: {
  t: Tcoa; onChange: (t: Tcoa) => void; facility: string; units: UnitSystem; answers: Record<string, unknown>;
}) {
  const set = (patch: Partial<Tcoa>) => onChange({ ...t, ...patch });
  const ranked = rankMethods(t);
  const groupNames = t.groups.map((g) => g.name);
  const nearby = ((answers["neighborhood.hazards"] as Record<string, unknown>[] | undefined) ?? [])
    .filter((h) => h.affectsTcoa === "Yes" || h.affectsTcoa === "Partial");

  return (
    <div className="qlist">
      <div className="q">
        <StepHead n="Step 1" title="Threat groups" help="groups" units={units} />
        <Chips label="Threat groups" multi square options={THREAT_GROUPS} value={groupNames}
          onChange={(v) => {
            const names = (v as string[]) ?? [];
            set({ groups: names.map((n) => t.groups.find((g) => g.name === n) ?? { name: n, score: 0, notes: "" }) });
          }} />
        {t.groups.some((g) => GROUP_DESC[g.name]) && (
          <ul className="chip-desc">{t.groups.filter((g) => GROUP_DESC[g.name]).map((g) => <li key={g.name}><b>{g.name}:</b> {GROUP_DESC[g.name]}</li>)}</ul>
        )}
        {t.groups.length > 0 && (
          <div className="tbl" style={{ marginTop: 16 }}>
            <table>
              <thead><tr><th>Group</th><th>Threat score</th><th>Intent, capability, history</th></tr></thead>
              <tbody>
                {t.groups.map((g, i) => (
                  <tr key={g.name}>
                    <td style={{ fontWeight: 500 }}>{g.name}</td>
                    <td style={{ width: 170 }}>
                      <select className="input" aria-label={`Threat score for ${g.name}`} value={g.score || ""}
                        onChange={(e) => set({ groups: t.groups.map((x, j) => (j === i ? { ...x, score: Number(e.target.value) || 0 } : x)) })}>
                        <option value="">Score…</option>
                        {THREAT_SCALE.map((s, k) => <option key={s} value={k + 1}>{s}</option>)}
                      </select>
                    </td>
                    <td>
                      <input className="input" aria-label={`Notes for ${g.name}`} value={g.notes}
                        placeholder="e.g. copper thieves; truck and cutters; 3 thefts in 12 months (police data)"
                        onChange={(e) => set({ groups: t.groups.map((x, j) => (j === i ? { ...x, notes: e.target.value } : x)) })} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="q">
        <StepHead n="Step 2" title="Attack methods to consider" help="methods" units={units} />
        <Chips label="Attack methods" multi square options={ATTACK_METHODS} value={t.methods} onChange={(v) => set({ methods: (v as string[]) ?? [] })} />
        {t.methods.some((m) => METHOD_DESC[m]) && (
          <ul className="chip-desc">{t.methods.filter((m) => METHOD_DESC[m]).map((m) => <li key={m}><b>{m}:</b> {METHOD_DESC[m]}</li>)}</ul>
        )}
      </div>

      {t.methods.length > 0 && (
        <div className="q">
          <StepHead n="Step 3" title="M/D-SHARPP grid" help="grid" units={units} />
          <p className="hint">Score each method 1 to 5 from the attacker&apos;s point of view: a 5 helps the attacker. Pick the group most likely to use each method; its threat score weights the ranking.</p>
          {nearby.length > 0 && (
            <div className="callout" style={{ margin: "8px 0 12px" }}>
              <b>Nearby targets and hazards marked “Affects TCOA”</b> (consider them for Proximity):
              <ul style={{ margin: "6px 0 0" }}>
                {nearby.map((h, i) => (
                  <li key={i}>{[h.type === "Other" ? h.type__other || "Other" : h.type, h.detail, h.side, fmtMeasure(h.distance, "short", units)].filter(Boolean).join(" · ")}</li>
                ))}
              </ul>
            </div>
          )}
          <div className="tbl mdgrid">
            <table>
              <thead>
                <tr>
                  <th>Method</th>
                  {MDSHARPP.map((f) => <th key={f.key} title={f.hint}><abbr title={`${f.label}: ${f.hint}`}>{f.label.slice(0, 2)}</abbr></th>)}
                  <th>Likely group</th>
                </tr>
              </thead>
              <tbody>
                {t.methods.map((m) => (
                  <tr key={m}>
                    <td style={{ fontWeight: 500, minWidth: 160 }}>
                      {m}
                      <input className="input row-note" placeholder="Note (why any 1 or 5)" aria-label={`Note for ${m}`}
                        value={t.methodNotes?.[m] ?? ""} onChange={(e) => set({ methodNotes: { ...(t.methodNotes ?? {}), [m]: e.target.value } })} />
                    </td>
                    {MDSHARPP.map((f) => (
                      <td key={f.key} className="md-cell">
                        <div className="md-wrap">
                        <span className="md-val" aria-hidden="true">{t.grid[m]?.[f.key] || "–"}</span>
                        <select aria-label={`${f.label} for ${m}`} className="input" value={t.grid[m]?.[f.key] ?? ""}
                          onChange={(e) => set({ grid: { ...t.grid, [m]: { ...(t.grid[m] ?? {}), [f.key]: Number(e.target.value) || 0 } } })}>
                          <option value="">–</option>
                          {[1, 2, 3, 4, 5].map((n) => {
                            const an = MD_ANCHORS[f.key];
                            const txt = n === 1 ? an?.[0] : n === 3 ? an?.[1] : n === 5 ? an?.[2] : "";
                            return <option key={n} value={n}>{txt ? `${n} · ${txt}` : n}</option>;
                          })}
                        </select>
                        </div>
                      </td>
                    ))}
                    <td>
                      <select className="input" aria-label={`Group most likely to use ${m}`} value={t.methodGroup?.[m] ?? ""}
                        onChange={(e) => set({ methodGroup: { ...(t.methodGroup ?? {}), [m]: e.target.value } })}>
                        <option value="">{groupFor(t, m).group ? `Highest (${groupFor(t, m).group!.name})` : "Pick in Step 1"}</option>
                        {t.groups.map((g) => <option key={g.name}>{g.name}</option>)}
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <div className="q">
        <StepHead n="Step 4" title="Criticality of this facility" help="criticality" units={units} />
        <div className="fields-grid">
          {CRIT.map((c) => (
            <div key={c.key} className="field">
              <label>{c.label}</label>
              <Chips label={c.label} square options={["1", "2", "3", "4", "5"]} value={t.criticality[c.key] ? String(t.criticality[c.key]) : undefined}
                onChange={(v) => set({ criticality: { ...t.criticality, [c.key]: Number(v) || 0 } })} />
              {t.criticality[c.key] ? <span className="hint">{t.criticality[c.key]} · {CRIT_MEANING[c.key]?.[t.criticality[c.key] - 1]}</span> : null}
            </div>
          ))}
        </div>
        <p className="hint" style={{ marginTop: 10 }}>1 Negligible · 2 Low · 3 Medium · 4 High · 5 Extreme</p>
      </div>

      {ranked.length > 0 && (
        <div className="q">
          <StepHead n="Step 5 · calculated" title="Ranking" units={units} />
          <p className="hint" style={{ marginTop: -6 }}>Score = the method&apos;s M/D-SHARPP total × the threat score of the group most likely to use it. The top two become TCOA drafts.</p>
          <div className="tbl">
            <table>
              <thead><tr><th>Method</th><th className="num">Grid total</th><th>Likely group</th><th className="num">× threat</th><th className="num">Score</th><th></th></tr></thead>
              <tbody>
                {ranked.map((r, i) => (
                  <tr key={r.method}>
                    <td style={{ fontWeight: i < 2 ? 600 : 430 }}>{r.method} {!r.complete && <span className="badge b-warning">Grid incomplete</span>}</td>
                    <td className="num mono">{r.gridTotal}</td>
                    <td className="small">{r.group}{r.guessed && r.group ? <span className="muted"> (highest)</span> : null}</td>
                    <td className="num mono">{r.threat}</td>
                    <td className="num mono">{r.score}</td>
                    <td style={{ whiteSpace: "nowrap" }}>
                      <button type="button" className="btn btn-ghost btn-sm" onClick={() => set({ tcoa1: draftTcoa(t, r.method, facility) })}>Use as #1</button>
                      <button type="button" className="btn btn-ghost btn-sm" onClick={() => set({ tcoa2: draftTcoa(t, r.method, facility) })}>Use as #2</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {ranked.length >= 1 && !t.tcoa1 && (
            <button type="button" className="btn btn-secondary" style={{ marginTop: 12 }}
              onClick={() => set({ tcoa1: draftTcoa(t, ranked[0].method, facility), tcoa2: ranked[1] ? draftTcoa(t, ranked[1].method, facility) : t.tcoa2 })}>
              Draft TCOA #1 and #2 from the top two
            </button>
          )}
        </div>
      )}

      <div className="q">
        <StepHead n="Step 6 · prints in the report" title="What course of action is the threat most likely to use against this facility?" help="writing" units={units} />
        <div className="qlist" style={{ gap: 12 }}>
          {([["tcoa1", "TCOA #1"], ["tcoa1Comments", "Comments"], ["tcoa2", "TCOA #2"], ["tcoa2Comments", "Comments"]] as const).map(([k, l]) => (
            <div key={k} className="field">
              <label htmlFor={`tcoa-${k}`}>{l}</label>
              <textarea id={`tcoa-${k}`} className="input" value={t[k]} onChange={(e) => set({ [k]: e.target.value } as Partial<Tcoa>)} />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
