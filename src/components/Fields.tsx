"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import type { Column, Question } from "@/lib/schema";
import { YESNO, isOther } from "@/lib/schema";
import { fromDisplay, toDisplay, unitLabel, type Unit, type UnitSystem } from "@/lib/units";
import type { Photo, Side } from "@/lib/types";
import { sideName, uid } from "@/lib/types";
import { MAX_UPLOAD_BYTES, resizeImage } from "@/lib/photo";

type Val = unknown;

export function Chips({ options, value, onChange, multi = false, square = false, label }: {
  options: string[]; value: Val; onChange: (v: Val) => void; multi?: boolean; square?: boolean; label: string;
}) {
  const sel = multi ? (Array.isArray(value) ? (value as string[]) : []) : [value as string];
  return (
    <div className="chips" role="group" aria-label={label}>
      {options.map((o) => {
        const on = sel.includes(o);
        return (
          <button key={o} type="button" className={`chip${square ? " square" : ""}`} aria-pressed={on}
            onClick={() => {
              if (multi) onChange(on ? sel.filter((x) => x !== o) : [...sel, o]);
              else onChange(on ? undefined : o);
            }}>
            {o}
          </button>
        );
      })}
    </div>
  );
}

function NumberInput({ id, value, onChange, unit, units }: { id: string; value: Val; onChange: (v: Val) => void; unit?: Unit; units: UnitSystem }) {
  const fmt = (v: Val, u: UnitSystem) => { const n = unit ? toDisplay(v, unit, u) : (v as number | undefined); return n === undefined ? "" : String(n); };
  const [text, setText] = useState(() => fmt(value, units));
  const [seen, setSeen] = useState<{ value: Val; units: UnitSystem; emitted: Val }>({ value, units, emitted: value });
  // Keep the box in step when the stored value or the unit system changes elsewhere (not while typing).
  if (seen.value !== value || seen.units !== units) {
    if (seen.units !== units || value !== seen.emitted) setText(fmt(value, units));
    setSeen({ value, units, emitted: value });
  }
  const input = (
    <input id={id} className="input" type="number" inputMode="decimal" min={0} step="any" value={text}
      onChange={(e) => {
        setText(e.target.value);
        const n = e.target.value === "" ? undefined : Number(e.target.value);
        const v = unit ? fromDisplay(n, unit, units) : n;
        setSeen((x) => ({ ...x, emitted: v }));
        onChange(v);
      }} />
  );
  if (!unit) return input;
  return <div className="unit-input">{input}<span className="unit">{unitLabel(unit, units)}</span></div>;
}

export function SimpleInput({ type, options, value, onChange, id, label, other, onOther, unit, units = "imperial" }: {
  type: Column["type"] | "text"; options?: string[]; value: Val; onChange: (v: Val) => void; id: string; label: string;
  other?: Val; onOther?: (v: Val) => void; unit?: Unit; units?: UnitSystem;
}) {
  const picked = Array.isArray(value) ? (value as string[]).some(isOther) : typeof value === "string" && isOther(value);
  const otherBox = onOther && picked && (
    <input className="input" style={{ marginTop: 8 }} placeholder="Describe “Other”" aria-label={`${label}: other`}
      value={(other as string) ?? ""} onChange={(e) => onOther(e.target.value || undefined)} />
  );
  switch (type) {
    case "longtext":
      return <textarea id={id} className="input" value={(value as string) ?? ""} onChange={(e) => onChange(e.target.value)} />;
    case "number":
      return <NumberInput id={id} value={value} onChange={onChange} unit={unit} units={units} />;
    case "date":
      return <input id={id} className="input" type="date" value={(value as string) ?? ""} onChange={(e) => onChange(e.target.value || undefined)} />;
    case "boolean":
      return (
        <label className="switch">
          <input id={id} type="checkbox" checked={value !== false} onChange={(e) => onChange(e.target.checked)} />
          <span>{value !== false ? "Yes" : "No"}</span>
        </label>
      );
    case "yesno":
      return <Chips label={label} options={YESNO} value={value} onChange={onChange} />;
    case "select":
      return (
        <>
          {options && options.length <= 6
            ? <Chips label={label} options={options} value={value} onChange={onChange} square />
            : (
              <select id={id} className="input" value={(value as string) ?? ""} onChange={(e) => onChange(e.target.value || undefined)}>
                <option value="">Select…</option>
                {options?.map((o) => <option key={o}>{o}</option>)}
              </select>
            )}
          {otherBox}
        </>
      );
    case "multiselect":
      return <><Chips label={label} options={options ?? []} value={value} onChange={onChange} multi square />{otherBox}</>;
    default:
      return <input id={id} className="input" type="text" value={(value as string) ?? ""} onChange={(e) => onChange(e.target.value)} />;
  }
}

export function ColumnFields({ columns, data, onChange, idPrefix, units = "imperial" }: {
  columns: Column[]; data: Record<string, Val>; onChange: (k: string, v: Val) => void; idPrefix: string; units?: UnitSystem;
}) {
  return (
    <div className="fields-grid">
      {columns.map((c) => {
        const id = `${idPrefix}-${c.key}`;
        const full = c.type === "longtext" || c.type === "multiselect" || c.type === "yesno" || (c.type === "select" && (c.options?.length ?? 0) <= 6);
        return (
          <div key={c.key} className="field" style={full ? { gridColumn: "1 / -1" } : undefined}>
            <label htmlFor={id}>{c.label}{c.unit ? ` (${unitLabel(c.unit, units)})` : ""}</label>
            <SimpleInput id={id} label={c.label} type={c.type} options={c.options} value={data?.[c.key]} onChange={(v) => onChange(c.key, v)}
              other={data?.[`${c.key}__other`]} onOther={(v) => onChange(`${c.key}__other`, v)} unit={c.unit} units={units} />
          </div>
        );
      })}
    </div>
  );
}

export function SidesField({ q, value, onChange, sides, onAddSide, onRenameSide, qid, units }: {
  q: Question; value: Val; onChange: (v: Val) => void; sides: Side[]; onAddSide: () => void;
  onRenameSide: (i: number, compass: string) => void; qid: string; units?: UnitSystem;
}) {
  const data = (value ?? {}) as Record<string, Record<string, Val>>;
  return (
    <div>
      {sides.map((s, i) => (
        <div key={i} className="side-block">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, marginBottom: 8 }}>
            <div className="label" style={{ color: "var(--gray-700)" }}>{sideName(s)}</div>
            <select className="input" aria-label={`Compass direction for ${s.label}`} style={{ width: 110, minHeight: 32, padding: "2px 8px", fontSize: 13 }}
              value={s.compass} onChange={(e) => onRenameSide(i, e.target.value)}>
              <option value="">Direction</option>
              {["N", "NE", "E", "SE", "S", "SW", "W", "NW"].map((d) => <option key={d}>{d}</option>)}
            </select>
          </div>
          <ColumnFields units={units} columns={q.columns!} data={data[i] ?? {}} idPrefix={`${qid}-${i}`}
            onChange={(k, v) => onChange({ ...data, [i]: { ...(data[i] ?? {}), [k]: v } })} />
        </div>
      ))}
      <button type="button" className="btn btn-ghost btn-sm" style={{ marginTop: 12 }} onClick={onAddSide}>+ Add side (applies to every side table)</button>
    </div>
  );
}

export function RowsField({ q, value, onChange, qid, units, renderExtra }: {
  q: Question; value: Val; onChange: (v: Val) => void; qid: string; units?: UnitSystem;
  renderExtra?: (row: Record<string, Val>, i: number) => React.ReactNode;
}) {
  const rows = (Array.isArray(value) ? value : []) as Record<string, Val>[];
  return (
    <div>
      {rows.map((r, i) => (
        <div key={i} className="row-block">
          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8 }}>
            <span className="label">{q.addLabel ? q.addLabel.replace(/^Add\s+/i, "").replace(/^./, (c) => c.toUpperCase()) : "Row"} {i + 1}</span>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => onChange(rows.filter((_, j) => j !== i))}>Remove</button>
          </div>
          <ColumnFields units={units} columns={q.columns!} data={r} idPrefix={`${qid}-${i}`}
            onChange={(k, v) => onChange(rows.map((x, j) => (j === i ? { ...x, [k]: v } : x)))} />
          {renderExtra?.(r, i)}
        </div>
      ))}
      <button type="button" className="btn btn-secondary btn-sm" style={{ marginTop: 12 }} onClick={() => onChange([...rows, {}])}>
        {q.addLabel ? (rows.length ? `+ Add another ${q.addLabel.replace(/^Add\s+/i, "")}` : `+ ${q.addLabel}`) : "+ Add row"}
      </button>
    </div>
  );
}

export function FixedRowsField({ q, value, onChange, qid, units }: { q: Question; value: Val; onChange: (v: Val) => void; qid: string; units?: UnitSystem }) {
  const data = (value ?? {}) as Record<string, Record<string, Val>>;
  return (
    <div>
      {q.rowLabels!.map((l, i) => (
        <div key={l} className="side-block">
          <div className="label" style={{ color: "var(--gray-700)", marginBottom: 8 }}>{l}</div>
          <ColumnFields units={units} columns={q.columns!} data={data[l] ?? {}} idPrefix={`${qid}-${i}`}
            onChange={(k, v) => onChange({ ...data, [l]: { ...(data[l] ?? {}), [k]: v } })} />
        </div>
      ))}
    </div>
  );
}

function PhotoThumb({ p, onCaption, onDelete }: { p: Photo; onCaption: (c: string) => void; onDelete: () => void }) {
  const url = useMemo(() => URL.createObjectURL(p.blob), [p.blob]);
  useEffect(() => () => URL.revokeObjectURL(url), [url]);
  const [cap, setCap] = useState(p.caption);
  return (
    <figure className="photo" style={{ margin: 0 }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={url} alt={p.caption || "Assessment photo"} />
      <div className="cap">
        <textarea className="input" placeholder="Caption: what, where (side or room), why it matters" value={cap}
          onChange={(e) => setCap(e.target.value)} onBlur={() => cap !== p.caption && onCaption(cap)} aria-label="Photo caption" />
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 6 }}>
          {!cap.trim() ? <span className="badge b-warning">Caption needed</span> : <span className="hint">{p.width}×{p.height}</span>}
          <button type="button" className="btn btn-ghost btn-sm" onClick={onDelete}>Delete</button>
        </div>
      </div>
    </figure>
  );
}

export function PhotosField({ q, photos, qid, assessmentId, onAdd, onUpdate, onDelete, notify }: {
  q: Question; photos: Photo[]; qid: string; assessmentId: string;
  onAdd: (p: Photo) => void; onUpdate: (p: Photo) => void; onDelete: (id: string) => void; notify: (m: string) => void;
}) {
  const ref = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const mine = photos.filter((p) => p.ref === qid);
  async function handle(files: FileList | null) {
    if (!files?.length) return;
    setBusy(true);
    try {
      for (const f of Array.from(files)) {
        if (f.size > MAX_UPLOAD_BYTES) { notify(`${f.name} is over 20 MB and was skipped.`); continue; }
        try {
          const { blob, width, height } = await resizeImage(f);
          onAdd({ id: uid(), assessmentId, ref: qid, blob, width, height, caption: "", createdAt: Date.now() });
        } catch {
          notify(`${f.name} could not be read as an image.`);
        }
      }
    } finally {
      setBusy(false);
      if (ref.current) ref.current.value = "";
    }
  }
  return (
    <div>
      {q.prompt && <p className="hint" style={{ marginBottom: 4 }}>Capture: {q.prompt}{q.wide ? " · may print full width" : " · prints about a quarter page"}</p>}
      <div className="photos">
        {mine.map((p) => (
          <PhotoThumb key={p.id} p={p} onCaption={(caption) => onUpdate({ ...p, caption })} onDelete={() => onDelete(p.id)} />
        ))}
        <label className="addphoto">
          <input ref={ref} type="file" accept="image/*" multiple hidden onChange={(e) => handle(e.target.files)} />
          <span style={{ fontSize: 22 }} aria-hidden="true">＋</span>
          <span>{busy ? "Adding…" : "Take or add photos"}</span>
          <span className="hint">JPEG, PNG or HEIC · up to 20 MB</span>
        </label>
      </div>
    </div>
  );
}
