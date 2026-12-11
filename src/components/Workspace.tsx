"use client";
import { useEffect, useState } from "react";
import { SECTIONS, labelFor, questionVisible, sectionNA, sectionVisible, type Question, type Section } from "@/lib/schema";
import type { Assessment, Contact, Finding, Participant, Photo } from "@/lib/types";
import { classify, facilityName, unitsOf, uid } from "@/lib/types";
import { helpCard, helpPage } from "@/lib/helpContent";
import { unitLabel } from "@/lib/units";
import { ColumnFields, FixedRowsField, PhotosField, RowsField, SidesField, SimpleInput } from "./Fields";
import { AddressSearch, ContactsField, MapLinks, NearestServices, CountryField, HoursField, LogoField, ParticipantsField, TierField, UnitsField } from "./SpecialFields";
import { HelpHtml, InfoButton, fmtText } from "./Help";
import { TcoaHelper } from "./TcoaHelper";
import { StandoffTable } from "./Reference";

const SHORT = new Set(["text", "number", "date", "country"]);
// Consecutive short fields share one two-column card; everything else gets its own card.
function chunk(qs: Question[]): Question[][] {
  const out: Question[][] = [];
  for (const q of qs) {
    const last = out[out.length - 1];
    if (SHORT.has(q.type) && last && SHORT.has(last[0].type)) last.push(q);
    else out.push([q]);
  }
  return out;
}

export function isAnswered(v: unknown): boolean {
  if (v === undefined || v === null || v === "") return false;
  if (Array.isArray(v)) return v.length > 0;
  if (typeof v === "object") return Object.values(v as object).some(isAnswered);
  return true;
}

export function sectionProgress(s: Section, a: Assessment, photos: Photo[]): { done: number; total: number } {
  let done = 0, total = 0;
  if (sectionNA(s, a.answers)) return { done: 1, total: 1 };
  for (const q of s.questions) {
    if (q.type === "reference" || q.type === "units" || q.type === "logo" || q.type === "maplink" || !questionVisible(q, a.answers)) continue;
    total++;
    const id = `${s.id}.${q.key}`;
    if (q.type === "photos" ? photos.some((p) => p.ref === id) : q.type === "tcoa" ? !!a.tcoa.tcoa1 : isAnswered(a.answers[id])) done++;
  }
  return { done, total };
}

export function Workspace({ a, photos, sectionId, go, update, photoOps, notify }: {
  a: Assessment; photos: Photo[]; sectionId: string; go: (s: string) => void;
  update: (fn: (a: Assessment) => Assessment) => void;
  photoOps: { add: (p: Photo) => void; update: (p: Photo) => void; remove: (id: string) => void };
  notify: (m: string) => void;
}) {
  const [help, setHelp] = useState(false);
  const units = unitsOf(a);
  const intl = a.answers["facility.addressMode"] === "International";
  // Coming back from a full guide: return to where the assessor was.
  useEffect(() => {
    let y: string | null = null;
    try { y = sessionStorage.getItem("psra-restore-y"); sessionStorage.removeItem("psra-restore-y"); } catch {}
    if (y) requestAnimationFrame(() => window.scrollTo(0, Number(y)));
  }, []);
  const visible = SECTIONS.filter((s) => sectionVisible(s, a.answers));
  const section = visible.find((s) => s.id === sectionId) ?? visible[0];
  const idx = visible.indexOf(section);
  const groups = [...new Set(visible.map((s) => s.group))];

  const setAnswer = (id: string, v: unknown) =>
    update((x) => {
      const answers = { ...x.answers };
      if (v === undefined) delete answers[id]; else answers[id] = v;
      return { ...x, answers };
    });

  const flag = (q: Question) => {
    const ref = `${section.id}.${q.key}`;
    const existing = a.findings.find((f) => f.ref === ref);
    if (existing) { go(`findings/${existing.id}`); return; }
    const f: Finding = { id: uid(), section: section.id, ref, likelihood: 2, impact: 2, classification: classify(2, 2), finding: `${fmtText(labelFor(q, a.answers), units)}: `, recommendation: "" };
    update((x) => ({ ...x, findings: [...x.findings, f] }));
    notify("Added to Findings and Recommendations");
  };

  return (
    <div className="work">
      <nav className="sidebar" aria-label="Assessment sections">
        {groups.map((g) => (
          <div key={g}>
            <div className="group label">{g}</div>
            {visible.filter((s) => s.group === g).map((s) => {
              const p = sectionProgress(s, a, photos);
              const cls = p.done === 0 ? "" : p.done >= p.total ? "done" : "part";
              return (
                <button key={s.id} type="button" className="sec" aria-current={s.id === section.id} onClick={() => go(`s/${s.id}`)}>
                  <span>{s.title}</span>
                  <span className={`dot ${cls}`} title={`${p.done} of ${p.total} answered`} aria-label={`${p.done} of ${p.total} answered`} />
                </button>
              );
            })}
          </div>
        ))}
      </nav>

      <main className="content">
        <div className="eyebrow">{String(idx + 1).padStart(2, "0")} — {section.group}</div>
        <div style={{ display: "flex", alignItems: "center", gap: 12, marginTop: 4 }}>
          <h1 style={{ fontSize: 28 }}>{section.title}</h1>
          <button type="button" className="iconbtn" aria-label={`Guidance for ${section.title}`} onClick={() => setHelp(true)}>i</button>
          {section.naSwitch && (
            <label className="na-switch">
              <span>Not applicable</span>
              <input type="checkbox" role="switch" checked={sectionNA(section, a.answers)}
                onChange={(e) => setAnswer(`${section.id}.__na`, e.target.checked || undefined)} />
            </label>
          )}
        </div>
        <p className="muted small" style={{ marginTop: 4 }}>{fmtText(helpPage(section.id)?.summary ?? "", units)}</p>
        <hr className="rule" />

        {sectionNA(section, a.answers) ? (
          <div className="na-panel">
            <p><strong>{section.title} is marked not applicable.</strong> The report shows one line for it, and its questions are hidden.</p>
            <p className="muted small">Anything already entered is kept. Turn the switch off to see and answer the questions again.</p>
          </div>
        ) : section.id === "tcoa" ? (
          <TcoaHelper t={a.tcoa} facility={facilityName(a)} units={units} answers={a.answers} onChange={(t) => update((x) => ({ ...x, tcoa: t }))} />
        ) : (
          <div className="qlist">
                        {chunk(section.questions.filter((q) => questionVisible(q, a.answers))).map((grp) => grp.length > 1 || SHORT.has(grp[0].type) ? (
              <div key={grp[0].key} className="q">
                <div className="fields-grid">
                  {grp.map((q) => {
                    const id = `${section.id}.${q.key}`;
                    const flagged = a.findings.some((f) => f.ref === id);
                    const label = fmtText(labelFor(q, a.answers), units) + (q.unit ? ` (${unitLabel(q.unit, units)})` : "");
                    return (
                      <div key={q.key} className="field">
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 8 }}>
                          <label htmlFor={id}>{label}</label>
                          <button type="button" className="btn btn-ghost btn-sm" style={{ minHeight: 24, padding: "0 6px", color: flagged ? "var(--clay)" : "var(--gray-500)" }}
                            aria-label={`${flagged ? "View finding for" : "Flag as finding:"} ${label}`} onClick={() => flag(q)}>{flagged ? "Finding" : "Flag"}</button>
                        </div>
                        {q.type === "country"
                          ? <CountryField id={id} value={a.answers[id]} onChange={(v) => setAnswer(id, v)} />
                          : <SimpleInput id={id} label={label} type={q.type as "text"} options={q.options} value={a.answers[id]} onChange={(v) => setAnswer(id, v)} unit={q.unit} units={units} />}
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : grp.map((q) => {
              const id = `${section.id}.${q.key}`;
              const flagged = a.findings.some((f) => f.ref === id);
              const canFlag = !["reference", "units", "logo", "maplink"].includes(q.type);
              const noteId = `${id}.__note`;
              const label = fmtText(labelFor(q, a.answers), units);
              const info = helpCard(id);
              const fu = q.followUp && a.answers[id] === q.followUp.when ? q.followUp : null;
              const fuId = `${id}.__fu`;
              return (
                <div key={q.key} className={`q${flagged ? " flagged" : ""}`}>
                  <div className="q-head">
                    <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
                      <label className="qlabel" htmlFor={id}>{label}</label>
                      {info && <InfoButton help={info} units={units} />}
                    </span>
                    {canFlag && (
                      <div className="q-tools">
                        <button type="button" className={`btn btn-sm ${flagged ? "btn-secondary" : "btn-ghost"}`} onClick={() => flag(q)}>
                          {flagged ? "View finding" : "Flag as finding"}
                        </button>
                      </div>
                    )}
                  </div>
                  {q.hint && <p className="hint" style={{ marginTop: -4 }}>{fmtText(q.hint, units)}</p>}
                  {q.type === "sides" ? (
                    <SidesField q={q} qid={id} units={units} value={a.answers[id]} onChange={(v) => setAnswer(id, v)} sides={a.sides}
                      onAddSide={() => update((x) => ({ ...x, sides: [...x.sides, { label: `Side ${x.sides.length + 1}`, compass: "" }] }))}
                      onRenameSide={(i, compass) => update((x) => ({ ...x, sides: x.sides.map((s, j) => (j === i ? { ...s, compass } : s)) }))} />
                  ) : q.type === "rows" ? (
                    <RowsField q={q} qid={id} units={units} value={a.answers[id]} onChange={(v) => setAnswer(id, v)} />
                  ) : q.type === "fixedrows" ? (
                    <>
                      {id === "facility.services" && <NearestServices answers={a.answers} setAnswer={setAnswer} notify={notify} units={units} />}
                      <FixedRowsField q={q} qid={id} units={units} value={a.answers[id]} onChange={(v) => setAnswer(id, v)} />
                    </>
                  ) : q.type === "contacts" ? (
                    <ContactsField value={a.answers[id]} onChange={(v) => setAnswer(id, v)} />
                  ) : q.type === "hours" ? (
                    <HoursField value={a.answers[id]} intl={intl} onChange={(v) => setAnswer(id, v)}
                      onAllDay={(on) => on && setAnswer("facility.occupied24", "Yes")} />
                  ) : q.type === "logo" ? (
                    <LogoField a={a} update={update} notify={notify} />
                  ) : q.type === "maplink" ? (
                    id === "diagram.mapLink"
                      ? <MapLinks answers={a.answers} addressOnly />
                      : <><AddressSearch update={update} /><MapLinks answers={a.answers} /></>
                  ) : q.type === "units" ? (
                    <UnitsField a={a} update={update} />
                  ) : q.type === "tier" ? (
                    <TierField a={a} update={update} units={units} />
                  ) : q.type === "participants" ? (
                    <ParticipantsField value={a.answers[id]} onChange={(v) => setAnswer(id, v)}
                      onAddContact={(p: Participant) => {
                        const list = (a.answers["facility.contacts"] as Contact[] | undefined) ?? [];
                        setAnswer("facility.contacts", [...list, { role: "Other", roleOther: p.title ?? p.role, name: p.name, title: p.title, note: p.org }]);
                        notify("Added to Contacts in Facility Information.");
                      }} />
                  ) : q.type === "photos" ? (
                    <PhotosField q={q} qid={id} photos={photos} assessmentId={a.id} onAdd={photoOps.add} onUpdate={photoOps.update} onDelete={photoOps.remove} notify={notify} />
                  ) : q.type === "reference" ? (
                    <StandoffTable units={units} />
                  ) : (
                    <SimpleInput id={id} label={label} type={q.type as "text"} options={q.options} value={a.answers[id]} onChange={(v) => setAnswer(id, v)}
                      other={a.answers[`${id}.__other`]} onOther={(v) => setAnswer(`${id}.__other`, v)} unit={q.unit} units={units} />
                  )}
                  {fu && (
                    <div className="followup">
                      <ColumnFields columns={fu.columns} units={units} idPrefix={fuId} data={(a.answers[fuId] as Record<string, unknown>) ?? {}}
                        onChange={(k, v) => setAnswer(fuId, { ...((a.answers[fuId] as Record<string, unknown>) ?? {}), [k]: v })} />
                    </div>
                  )}
                  {q.type === "yesno" && (
                    <input className="input" style={{ marginTop: 10 }} placeholder="Note (optional)" aria-label={`Note for ${label}`}
                      value={(a.answers[noteId] as string) ?? ""} onChange={(e) => setAnswer(noteId, e.target.value || undefined)} />
                  )}
                </div>
              );
            }))}
          </div>
        )}

        <div className="sticky-foot no-print">
          <button type="button" className="btn btn-secondary" disabled={idx === 0} onClick={() => go(`s/${visible[idx - 1].id}`)}>← {visible[idx - 1]?.title ?? "Previous"}</button>
          {idx < visible.length - 1
            ? <button type="button" className="btn btn-primary" onClick={() => go(`s/${visible[idx + 1].id}`)}>{visible[idx + 1].title} →</button>
            : <button type="button" className="btn btn-primary" onClick={() => go("findings")}>Findings and Recommendations →</button>}
        </div>
      </main>

      {help && (
        <>
          <div className="drawer-back" onClick={() => setHelp(false)} />
          <aside className="drawer" role="dialog" aria-label={`Guidance: ${section.title}`}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span className="label">Guidance</span>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setHelp(false)}>Close</button>
            </div>
            <h2 style={{ marginTop: 4, marginBottom: 12 }}>{section.title}</h2>
            <HelpHtml html={(helpPage(section.id)?.summary ? `<p>${helpPage(section.id)!.summary}</p>` : "") + (helpPage(section.id)?.html ?? "")} units={units} />
            <div className="callout" style={{ marginTop: 20 }}>
              Flag any answer as a finding; rate it later under Findings. Photos need a caption: what, where, and why it matters.
            </div>
          </aside>
        </>
      )}
    </div>
  );
}
