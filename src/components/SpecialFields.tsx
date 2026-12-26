"use client";
import { useEffect, useRef, useState } from "react";
import type { Assessment, Contact, DayHours, Hours, Participant } from "@/lib/types";
import { frameworkOf, unitsOf } from "@/lib/types";
import { COUNTRIES, DAYS } from "@/lib/lists";
import { L } from "@/lib/schema";
import { logoDataUrl } from "@/lib/photo";
import { formatAddress } from "@/lib/report";
import { fmtMeasure, type UnitSystem } from "@/lib/units";
import { BUILT_IN_FRAMEWORKS, type TierFramework } from "@/lib/frameworks";
import { getSettings } from "@/lib/db";
import { Chips, SimpleInput } from "./Fields";
import { HelpDrawer } from "./Help";
import { logoOf } from "@/lib/backupCheck";

type Update = (fn: (a: Assessment) => Assessment) => void;
const setAns = (update: Update, id: string, v: unknown) =>
  update((x) => {
    const answers = { ...x.answers };
    if (v === undefined) delete answers[id]; else answers[id] = v;
    return { ...x, answers };
  });

// ---------------- Contacts ----------------
export const CONTACT_ROLES = [
  "Senior management", "Primary on-site contact", "Emergency contact", "24/7 line", "Landlord / property manager",
  "Electricity provider", "Water provider", "Natural gas provider", "Telecom / internet provider",
  "Police liaison officer", "Off-duty police program", "Other",
];
const DEFAULT_ROLES = CONTACT_ROLES.slice(0, 5);
const UTILITY = /provider$/;

export function ContactsField({ value, onChange }: { value: unknown; onChange: (v: unknown) => void }) {
  const rows = (Array.isArray(value) ? value : []) as Contact[];
  const list: Contact[] = rows.length ? rows : DEFAULT_ROLES.map((role) => ({ role }));
  const set = (i: number, patch: Partial<Contact>) => onChange(list.map((c, j) => (j === i ? { ...c, ...patch } : c)));
  const input = (i: number, k: keyof Contact, label: string, type = "text") => (
    <div className="field">
      <label htmlFor={`ct-${i}-${k}`}>{label}</label>
      <input id={`ct-${i}-${k}`} className="input" type={type} value={(list[i][k] as string) ?? ""} onChange={(e) => set(i, { [k]: e.target.value || undefined })} />
    </div>
  );
  return (
    <div>
      {list.map((c, i) => {
        const util = UTILITY.test(c.role);
        return (
          <div key={i} className="row-block">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, marginBottom: 8 }}>
              <select className="input" aria-label="Contact role" style={{ maxWidth: 320 }} value={c.role} onChange={(e) => set(i, { role: e.target.value })}>
                {!CONTACT_ROLES.includes(c.role) && <option>{c.role}</option>}
                {CONTACT_ROLES.map((r) => <option key={r}>{r}</option>)}
              </select>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => onChange(list.filter((_, j) => j !== i))}>Remove</button>
            </div>
            {c.role === "Other" && <div style={{ marginBottom: 8 }}>{input(i, "roleOther", "Role")}</div>}
            <div className="fields-grid">
              {input(i, "name", util ? "Company" : "Name or organization")}
              {!util && input(i, "title", "Title")}
              {input(i, "phone", util ? "Outage / emergency line" : "Phone", "tel")}
              {util ? input(i, "label2", "Account / meter number") : input(i, "mobile", "Mobile", "tel")}
              {!util && input(i, "email", "Email", "email")}
              {input(i, "note", "Note")}
            </div>
          </div>
        );
      })}
      <button type="button" className="btn btn-secondary btn-sm" style={{ marginTop: 12 }} onClick={() => onChange([...list, { role: "Other" }])}>+ Add contact</button>
    </div>
  );
}

// ---------------- Business hours ----------------
const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri"];
export function HoursField({ value, onChange, intl, onAllDay }: { value: unknown; onChange: (v: unknown) => void; intl: boolean; onAllDay: (on: boolean) => void }) {
  const h: Hours = value && typeof value === "object" ? (value as Hours) : { days: {} };
  const days = h.days ?? {};
  const set = (patch: Partial<Hours>) => onChange({ ...h, ...patch });
  const def: DayHours = { open: "08:00", close: "17:00" };
  const first = Object.values(days)[0] ?? def;
  const pick = (list: string[]) => set({ allDay: false, days: Object.fromEntries(list.map((d) => [d, days[d] ?? first])) });
  return (
    <div>
      <div className="chips" style={{ marginBottom: 10 }}>
        <button type="button" className="chip square" onClick={() => pick(WEEKDAYS)}>Mon–Fri</button>
        <button type="button" className="chip square" onClick={() => pick(DAYS)}>Every day</button>
        <button type="button" className="chip square" aria-pressed={!!h.allDay} onClick={() => { const on = !h.allDay; set({ allDay: on }); onAllDay(on); }}>24/7</button>
      </div>
      {!h.allDay && (
        <>
          <div className="chips" role="group" aria-label="Days open">
            {DAYS.map((d) => (
              <button key={d} type="button" className="chip square" aria-pressed={!!days[d]}
                onClick={() => { const n = { ...days }; if (n[d]) delete n[d]; else n[d] = first; set({ days: n }); }}>{d}</button>
            ))}
          </div>
          <div className="hours-rows">
            {DAYS.filter((d) => days[d]).map((d) => {
              const v = days[d];
              const upd = (p: Partial<DayHours>) => set({ days: { ...days, [d]: { ...v, ...p } } });
              const t = (k: keyof DayHours, label: string) => (
                <input type="time" className="input" aria-label={`${d} ${label}`} value={v[k] ?? ""} step={intl ? 60 : 900}
                  onChange={(e) => upd({ [k]: e.target.value || undefined })} />
              );
              return (
                <div key={d} className="hours-row">
                  <span className="mono" style={{ width: 40 }}>{d}</span>
                  {t("open", "opens")}<span className="muted">to</span>{t("close", "closes")}
                  {v.open2 !== undefined ? (
                    <>
                      <span className="muted">and</span>{t("open2", "reopens")}<span className="muted">to</span>{t("close2", "closes again")}
                      <button type="button" className="btn btn-ghost btn-sm" aria-label={`Remove second period on ${d}`} onClick={() => upd({ open2: undefined, close2: undefined })}>✕</button>
                    </>
                  ) : (
                    <button type="button" className="btn btn-ghost btn-sm" onClick={() => upd({ open2: "", close2: "" })}>+ Split</button>
                  )}
                  <button type="button" className="btn btn-ghost btn-sm" onClick={() => set({ days: Object.fromEntries(Object.keys(days).map((k) => [k, v])) })}>Copy to all</button>
                </div>
              );
            })}
          </div>
        </>
      )}
      <input className="input" style={{ marginTop: 10 }} placeholder="Note (e.g. closed public holidays, security staffed 24/7)" aria-label="Business hours note"
        value={h.note ?? ""} onChange={(e) => set({ note: e.target.value || undefined })} />
      <p className="hint" style={{ marginTop: 6 }}>Times print in {intl ? "24-hour" : "12-hour"} format.</p>
    </div>
  );
}

// ---------------- Country ----------------
export function CountryField({ id, value, onChange }: { id: string; value: unknown; onChange: (v: unknown) => void }) {
  return (
    <select id={id} className="input" value={(value as string) ?? ""} onChange={(e) => onChange(e.target.value || undefined)}>
      <option value="">Select a country…</option>
      {COUNTRIES.map((c) => <option key={c}>{c}</option>)}
    </select>
  );
}

// ---------------- Logo ----------------
export function LogoField({ a, update, notify }: { a: Assessment; update: Update; notify: (m: string) => void }) {
  const logo = logoOf(a);
  const ref = useRef<HTMLInputElement>(null);
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 16, flexWrap: "wrap" }}>
      <div className="logo-box">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {logo ? <img src={logo} alt="Client logo" /> : <span className="label">No logo</span>}
      </div>
      <label className="btn btn-secondary btn-sm">
        <input ref={ref} type="file" accept="image/*" hidden onChange={async (e) => {
          const f = e.target.files?.[0]; if (!f) return;
          try { setAns(update, "report.logo", await logoDataUrl(f)); } catch { notify("That logo could not be read."); }
          if (ref.current) ref.current.value = "";
        }} />
        {logo ? "Replace logo" : "Upload logo"}
      </label>
      {logo && <button type="button" className="btn btn-ghost btn-sm" onClick={() => setAns(update, "report.logo", undefined)}>Remove</button>}
      <span className="hint">PNG with a transparent background works best. Shows in the top bar and on the report cover.</span>
    </div>
  );
}

// ---------------- Units ----------------
export function UnitsField({ a, update }: { a: Assessment; update: Update }) {
  const u = unitsOf(a);
  return (
    <div>
      <Chips label="Units of measure" square options={["Imperial (ft, mi, sq ft)", "Metric (m, km, m²)"]}
        value={u === "metric" ? "Metric (m, km, m²)" : "Imperial (ft, mi, sq ft)"}
        onChange={(v) => v && update((x) => ({ ...x, units: String(v).startsWith("Metric") ? "metric" : "imperial" }))} />
      <p className="hint" style={{ marginTop: 6 }}>Switching converts every measurement already entered; nothing is lost.</p>
    </div>
  );
}

// ---------------- Security tier ----------------
export function TierField({ a, update, units }: { a: Assessment; update: Update; units: UnitSystem }) {
  const fw = frameworkOf(a);
  const value = a.answers["facility.tier"] as string | undefined;
  const [info, setInfo] = useState<number | null>(null);
  const [table, setTable] = useState(false);
  const [all, setAll] = useState<TierFramework[]>(BUILT_IN_FRAMEWORKS);
  useEffect(() => { getSettings().then((s) => setAll([...BUILT_IN_FRAMEWORKS, ...s.frameworks])); }, []);
  const options = all.some((f) => f.id === fw.id) ? all : [fw, ...all];
  return (
    <div>
      <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 10, flexWrap: "wrap" }}>
        <label htmlFor="tier-fw" className="hint">Framework</label>
        <select id="tier-fw" className="input" style={{ maxWidth: 280, minHeight: 34, padding: "4px 8px" }} value={fw.id}
          onChange={(e) => {
            const next = options.find((f) => f.id === e.target.value);
            if (next) update((x) => { const answers = { ...x.answers }; delete answers["facility.tier"]; return { ...x, framework: structuredClone(next), answers }; });
          }}>
          {options.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
        </select>
        <span className="hint">Client tiers are set up under Settings.</span>
      </div>
      <div className="tier-list">
        {fw.tiers.map((t, i) => (
          <div key={t.name} className="tier-opt">
            <button type="button" className="chip square" aria-pressed={value === t.name}
              onClick={() => setAns(update, "facility.tier", value === t.name ? undefined : t.name)}>{t.name}</button>
            <button type="button" className="iconbtn iconbtn-sm" aria-label={`What ${t.name} requires`} onClick={() => setInfo(i)}>i</button>
          </div>
        ))}
        <button type="button" className="btn btn-ghost btn-sm" onClick={() => setTable(true)}>Compare all tiers</button>
      </div>
      {info !== null && (
        <HelpDrawer units={units} onClose={() => setInfo(null)} help={{
          title: fw.tiers[info].name,
          blocks: [
            fw.tiers[info].description,
            { h: "Minimum requirements" },
            { ul: fw.requirements.filter((r) => r.minTier <= info + 1).map((r) => r.minTier < info + 1 ? `${r.text} (from ${fw.tiers[r.minTier - 1]?.name})` : r.text) },
            { h: "How to choose" },
            fw.howToChoose,
          ],
        }} />
      )}
      {table && (
        <HelpDrawer units={units} onClose={() => setTable(false)} help={{
          title: `${fw.name}: all tiers`,
          blocks: [
            fw.description,
            { table: { head: ["Requirement", ...fw.tiers.map((t) => t.name)], rows: fw.requirements.map((r) => [r.text, ...fw.tiers.map((_, i) => (r.minTier <= i + 1 ? "✓" : ""))]) } },
            { h: "How to choose" },
            fw.howToChoose,
          ],
        }} />
      )}
    </div>
  );
}

// ---------------- Participants ----------------
export function ParticipantsField({ value, onChange, onAddContact }: { value: unknown; onChange: (v: unknown) => void; onAddContact: (p: Participant) => void }) {
  const rows = (Array.isArray(value) ? value : []) as Participant[];
  const set = (i: number, patch: Partial<Participant>) => onChange(rows.map((p, j) => (j === i ? { ...p, ...patch } : p)));
  const txt = (i: number, k: keyof Participant, label: string, type = "text") => (
    <div className="field">
      <label htmlFor={`pp-${i}-${k}`}>{label}</label>
      <input id={`pp-${i}-${k}`} className="input" type={type} value={(rows[i][k] as string) ?? ""} onChange={(e) => set(i, { [k]: e.target.value || undefined })} />
    </div>
  );
  return (
    <div>
      {rows.map((p, i) => (
        <div key={i} className="row-block">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8, gap: 8, flexWrap: "wrap" }}>
            <span className="label">Participant {i + 1}</span>
            <div style={{ display: "flex", gap: 4 }}>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => onAddContact(p)}>Add to contacts</button>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => onChange(rows.filter((_, j) => j !== i))}>Remove</button>
            </div>
          </div>
          <div className="fields-grid">
            {txt(i, "name", "Name")}
            {txt(i, "title", "Title")}
            {txt(i, "org", "Organization")}
            <div className="field">
              <label htmlFor={`pp-${i}-role`}>Role</label>
              <SimpleInput id={`pp-${i}-role`} label="Role" type="select" options={L.participantRole} value={p.role} onChange={(v) => set(i, { role: v as string })}
                other={p.roleOther} onOther={(v) => set(i, { roleOther: v as string })} />
            </div>
            <div className="field" style={{ gridColumn: "1 / -1" }}>
              <label>How</label>
              <Chips label="How" multi square options={L.participantHow} value={p.how} onChange={(v) => set(i, { how: v as string[] })} />
            </div>
            {txt(i, "date", "Date", "date")}
            {txt(i, "topics", "Topics covered")}
            <div className="field" style={{ gridColumn: "1 / -1" }}>
              <label htmlFor={`pp-${i}-notes`}>Interview notes <span className="badge b-neutral">Private · never prints</span></label>
              <textarea id={`pp-${i}-notes`} className="input" value={p.notes ?? ""} onChange={(e) => set(i, { notes: e.target.value || undefined })} />
            </div>
            <div className="field">
              <label htmlFor={`pp-${i}-show`}>Show name in report</label>
              <SimpleInput id={`pp-${i}-show`} label="Show name in report" type="boolean" value={p.show} onChange={(v) => set(i, { show: v as boolean })} />
            </div>
          </div>
        </div>
      ))}
      <button type="button" className="btn btn-secondary btn-sm" style={{ marginTop: 12 }} onClick={() => onChange([...rows, { show: true }])}>+ Add participant</button>
    </div>
  );
}

// ---------------- Address suggestions (Google Places, online only) ----------------
const KEY = process.env.NEXT_PUBLIC_GOOGLE_MAPS_KEY;
interface Suggestion { id: string; text: string }

export function AddressSearch({ update }: { update: Update }) {
  const [q, setQ] = useState("");
  const [list, setList] = useState<Suggestion[]>([]);
  const [online, setOnline] = useState(true);
  const token = useRef<string>("");
  useEffect(() => {
    const on = () => setOnline(navigator.onLine);
    on(); window.addEventListener("online", on); window.addEventListener("offline", on);
    return () => { window.removeEventListener("online", on); window.removeEventListener("offline", on); };
  }, []);
  useEffect(() => {
    if (!KEY || q.trim().length < 4) return;
    if (!token.current) token.current = crypto.randomUUID();
    const t = setTimeout(async () => {
      try {
        const r = await fetch("https://places.googleapis.com/v1/places:autocomplete", {
          method: "POST",
          headers: { "Content-Type": "application/json", "X-Goog-Api-Key": KEY },
          // Worldwide: Google ranks results near the device first; picking one sets US or International.
          body: JSON.stringify({ input: q, sessionToken: token.current }),
        });
        const j = await r.json();
        setList((j.suggestions ?? []).filter((s: { placePrediction?: unknown }) => s.placePrediction).slice(0, 5)
          .map((s: { placePrediction: { placeId: string; text: { text: string } } }) => ({ id: s.placePrediction.placeId, text: s.placePrediction.text.text })));
      } catch { setList([]); }
    }, 300);
    return () => clearTimeout(t);
  }, [q]);

  if (!KEY) return null;
  if (!online) return <p className="hint">Address suggestions need a signal. Type the address below; everything else works offline.</p>;

  async function choose(s: Suggestion) {
    setList([]); setQ("");
    try {
      const r = await fetch(`https://places.googleapis.com/v1/places/${encodeURIComponent(s.id)}?sessionToken=${encodeURIComponent(token.current)}`, {
        headers: { "X-Goog-Api-Key": KEY!, "X-Goog-FieldMask": "addressComponents,location,formattedAddress" },
      });
      token.current = "";
      const p = await r.json();
      const comp = (type: string, short = false) => {
        const c = (p.addressComponents ?? []).find((x: { types: string[] }) => x.types.includes(type));
        return c ? (short ? c.shortText : c.longText) : undefined;
      };
      const country = comp("country");
      const us = ["US", "PR", "GU", "VI", "AS", "MP"].includes(comp("country", true) ?? "");
      update((x) => {
        const ans = { ...x.answers };
        const put = (k: string, v: unknown) => { if (v) ans[`facility.${k}`] = v; else delete ans[`facility.${k}`]; };
        put("addressMode", us ? "United States" : "International");
        put("street", [comp("street_number"), comp("route")].filter(Boolean).join(" ") || p.formattedAddress);
        put("city", comp("locality") ?? comp("postal_town") ?? comp("sublocality"));
        put("zip", comp("postal_code"));
        if (us) { put("state", comp("administrative_area_level_1")); put("county", comp("administrative_area_level_2")); put("country", undefined); put("region", undefined); }
        else { put("country", COUNTRIES.find((c) => c === country) ?? country); put("region", comp("administrative_area_level_1")); put("state", undefined); put("county", undefined); }
        if (p.location) ans["facility.location"] = { lat: p.location.latitude, lng: p.location.longitude, address: formatAddress(ans) };
        return { ...x, answers: ans, units: x.units ?? (us ? "imperial" : "metric") };
      });
    } catch { /* keep manual entry */ }
  }

  return (
    <div className="addr-search" style={{ marginBottom: 14 }}>
      <label htmlFor="addr-q" className="qlabel">Find the address</label>
      <input id="addr-q" className="input" placeholder="Start typing the street address…" value={q} onChange={(e) => setQ(e.target.value)} autoComplete="off" />
      {list.length > 0 && q.trim().length >= 4 && (
        <ul className="addr-list" role="listbox">
          {list.map((s) => <li key={s.id}><button type="button" onClick={() => choose(s)}>{s.text}</button></li>)}
        </ul>
      )}
      <p className="hint" style={{ marginTop: 6 }}>Pick a suggestion to fill in the address fields, or type them yourself below. Powered by Google.</p>
    </div>
  );
}

// ---------------- Google Maps links (no key needed; opens Maps in a new tab) ----------------
export function MapLinks({ answers, addressOnly }: { answers: Record<string, unknown>; addressOnly?: boolean }) {
  const address = formatAddress(answers);
  const maps = (q: string) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}`;
  if (addressOnly) {
    if (!address) return <p className="hint">Enter the address in Facility Information first.</p>;
    return (
      <div>
        <a className="btn btn-secondary btn-sm" href={maps(address)} target="_blank" rel="noreferrer">Open address in Google Maps ↗</a>
        <p className="hint" style={{ marginTop: 6 }}>Switch to the satellite layer in Google Maps for an aerial view, then screenshot it for the aerial map below. Needs a signal.</p>
      </div>
    );
  }
  if (!address) return <p className="hint">Enter the address below, then use these links to check it on Google Maps and find the nearest emergency services.</p>;
  return (
    <div>
      <div className="chips">
        <a className="btn btn-secondary btn-sm" href={maps(address)} target="_blank" rel="noreferrer">Open address in Google Maps ↗</a>
        <a className="btn btn-ghost btn-sm" href={maps(`police station near ${address}`)} target="_blank" rel="noreferrer">Nearest police ↗</a>
        <a className="btn btn-ghost btn-sm" href={maps(`fire station near ${address}`)} target="_blank" rel="noreferrer">Nearest fire station ↗</a>
        <a className="btn btn-ghost btn-sm" href={maps(`hospital emergency room near ${address}`)} target="_blank" rel="noreferrer">Nearest hospital ↗</a>
      </div>
      <p className="hint" style={{ marginTop: 6 }}>Opens Google Maps (needs a signal). Tap Directions there for the driving distance and time to enter under Nearest emergency services.</p>
    </div>
  );
}

// ---------------- Nearest emergency services (Google Places + Routes, online only) ----------------
type LatLng = { lat: number; lng: number };
const SERVICES: Record<string, { query: string; type: string; good: RegExp; bad: RegExp }> = {
  Police: {
    query: "police station", type: "police",
    good: /police|sheriff|precinct|patrol|trooper|constab|gendarm|carabin|polic[ií]a|polizei/i,
    bad: /civil service|victim|training|academy|records|communication|court|museum|union|credit|recruit|auction|impound|evidence|lab\b/i,
  },
  Fire: {
    query: "fire station", type: "fire_station",
    good: /fire|rescue|station|bomber|pompier|feuerwehr/i,
    bad: /marshal|training|academy|museum|union|supply|extinguisher|protection inc|sprinkler|administrative/i,
  },
  Hospital: {
    query: "hospital emergency room", type: "hospital",
    good: /hospital|emergency|medical center|health|infirmary|clinic(?!.*urgent)/i,
    bad: /urgent care|primary care|dental|dentist|veterinar|animal|pharmacy|rehab|hospice|behavioral|psychiatric|imaging|surgery center|parking|lab\b/i,
  },
};

function haversine(a: LatLng, b: LatLng) {
  const R = 6371000, r = (d: number) => (d * Math.PI) / 180;
  const h = Math.sin(r(b.lat - a.lat) / 2) ** 2 + Math.cos(r(a.lat)) * Math.cos(r(b.lat)) * Math.sin(r(b.lng - a.lng) / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

async function locate(answers: Record<string, unknown>): Promise<LatLng | null> {
  const address = formatAddress(answers);
  const saved = answers["facility.location"] as (LatLng & { address?: string }) | undefined;
  if (saved && saved.address === address) return saved;
  if (!address) return null;
  const token = crypto.randomUUID();
  const ac = await fetch("https://places.googleapis.com/v1/places:autocomplete", {
    method: "POST", headers: { "Content-Type": "application/json", "X-Goog-Api-Key": KEY! },
    body: JSON.stringify({ input: address, sessionToken: token }),
  }).then((r) => r.json());
  const id = ac.suggestions?.find((x: { placePrediction?: { placeId: string } }) => x.placePrediction)?.placePrediction.placeId;
  if (!id) return null;
  const d = await fetch(`https://places.googleapis.com/v1/places/${encodeURIComponent(id)}?sessionToken=${encodeURIComponent(token)}`, {
    headers: { "X-Goog-Api-Key": KEY!, "X-Goog-FieldMask": "location" },
  }).then((r) => r.json());
  return d.location ? { lat: d.location.latitude, lng: d.location.longitude } : null;
}

interface Candidate { name: string; address: string; loc: LatLng; meters: number; minutes?: number; score: number }

async function nearest(origin: LatLng, row: string): Promise<Candidate[]> {
  const svc = SERVICES[row];
  const j = await fetch("https://places.googleapis.com/v1/places:searchText", {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-Goog-Api-Key": KEY!, "X-Goog-FieldMask": "places.displayName,places.formattedAddress,places.location,places.primaryType" },
    body: JSON.stringify({
      textQuery: svc.query, includedType: svc.type, rankPreference: "DISTANCE", pageSize: 8,
      locationBias: { circle: { center: { latitude: origin.lat, longitude: origin.lng }, radius: 50000 } },
    }),
  }).then((r) => r.json());
  return (j.places ?? [])
    .map((p: { displayName?: { text: string }; formattedAddress?: string; primaryType?: string; location: { latitude: number; longitude: number } }) => {
      const name = p.displayName?.text ?? "";
      const loc = { lat: p.location.latitude, lng: p.location.longitude };
      // Lower is better: obvious non-stations sink to the bottom.
      const score = (svc.bad.test(name) ? 2 : 0) + (svc.good.test(name) || p.primaryType === svc.type ? 0 : 1);
      return { name, address: p.formattedAddress ?? "", loc, meters: haversine(origin, loc), score };
    })
    .filter((c: Candidate) => c.meters <= 80000)
    .sort((x: Candidate, y: Candidate) => x.score - y.score || x.meters - y.meters)
    .slice(0, 4);
}

/** Driving distance and time for each candidate; returns false if Routes API isn't available. */
async function drive(origin: LatLng, list: Candidate[]): Promise<boolean> {
  if (!list.length) return true;
  try {
    const r = await fetch("https://routes.googleapis.com/distanceMatrix/v2:computeRouteMatrix", {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-Goog-Api-Key": KEY!, "X-Goog-FieldMask": "originIndex,destinationIndex,distanceMeters,duration,condition" },
      body: JSON.stringify({
        origins: [{ waypoint: { location: { latLng: { latitude: origin.lat, longitude: origin.lng } } } }],
        destinations: list.map((c) => ({ waypoint: { location: { latLng: { latitude: c.loc.lat, longitude: c.loc.lng } } } })),
        travelMode: "DRIVE", routingPreference: "TRAFFIC_UNAWARE",
      }),
    });
    if (!r.ok) return false;
    const rows = (await r.json()) as { destinationIndex: number; distanceMeters?: number; duration?: string; condition?: string }[];
    for (const e of rows) {
      if (e.condition !== "ROUTE_EXISTS" || e.distanceMeters === undefined) continue;
      list[e.destinationIndex].meters = e.distanceMeters;
      list[e.destinationIndex].minutes = Math.max(1, Math.round(parseInt(e.duration ?? "0", 10) / 60));
    }
    return true;
  } catch { return false; }
}

const rank = (list: Candidate[]) => [...list].sort((x, y) => x.score - y.score || (x.minutes ?? x.meters / 800) - (y.minutes ?? y.meters / 800));

export function NearestServices({ answers, setAnswer, notify, units }: {
  answers: Record<string, unknown>; setAnswer: (id: string, v: unknown) => void; notify: (m: string) => void; units: UnitSystem;
}) {
  const [busy, setBusy] = useState(false);
  const [online, setOnline] = useState(true);
  const [found, setFound] = useState<{ lists: Record<string, Candidate[]>; routed: boolean } | null>(null);
  useEffect(() => {
    const on = () => setOnline(navigator.onLine);
    on(); window.addEventListener("online", on); window.addEventListener("offline", on);
    return () => { window.removeEventListener("online", on); window.removeEventListener("offline", on); };
  }, []);
  if (!KEY) return null;
  const hasAddress = !!formatAddress(answers);
  const current = (answers["facility.services"] as Record<string, Record<string, unknown>> | undefined) ?? {};

  const fill = (base: Record<string, Record<string, unknown>>, row: string, c: Candidate, routed: boolean) => {
    const prev = base[row] ?? {};
    const autoNote = typeof prev.note === "string" && (prev.note as string).startsWith("Google:");
    return {
      ...base,
      [row]: {
        ...prev, name: c.name, distance: c.meters, drive: c.minutes,
        note: prev.note && !autoNote ? prev.note : `Google: ${c.address}${routed ? "" : " (straight-line distance)"}`,
      },
    };
  };

  async function run() {
    if (Object.values(current).some((r) => r?.name) && !window.confirm("Replace the names, distances and drive times already entered? Phone numbers and your own notes are kept.")) return;
    setBusy(true);
    try {
      const origin = await locate(answers);
      if (!origin) { notify("Couldn't find that address on Google. Check it, or fill these in by hand."); return; }
      const lists: Record<string, Candidate[]> = {};
      await Promise.all(Object.keys(SERVICES).map(async (row) => { lists[row] = await nearest(origin, row); }));
      const routed = await drive(origin, Object.values(lists).flat());
      let next = { ...current };
      const missing: string[] = [];
      for (const row of Object.keys(SERVICES)) {
        lists[row] = rank(lists[row]);
        if (lists[row][0]) next = fill(next, row, lists[row][0], routed); else missing.push(row.toLowerCase());
      }
      setAnswer("facility.services", next);
      setFound({ lists, routed });
      notify(missing.length ? `No ${missing.join(" or ")} found nearby; add it by hand.` : "Filled in. Check each pick below and confirm it serves this address.");
    } catch {
      notify("Google didn't answer. Try again with a signal, or fill these in by hand.");
    } finally { setBusy(false); }
  }

  const fmt = (c: Candidate) => `${c.name} · ${fmtMeasure(c.meters, "long", units)}${c.minutes ? ` · ${c.minutes} min` : ""}`;
  return (
    <div style={{ marginBottom: 12 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
        <button type="button" className="btn btn-secondary btn-sm" disabled={busy || !online || !hasAddress} onClick={run}>
          {busy ? "Searching…" : "Find nearest services"}
        </button>
        <span className="hint">
          {!online ? "Needs a signal." : !hasAddress ? "Enter the address first." : "Fills in the closest police station, fire station and hospital. Phone numbers stay for you to add."}
        </span>
      </div>
      {found && (
        <div className="followup" style={{ marginTop: 10 }}>
          <div className="hint" style={{ marginBottom: 8 }}>
            {found.routed ? "Closest by driving time." : "Closest by straight-line distance (drive times need Routes API)."} Not the right one? Pick another:
          </div>
          <div className="fields-grid">
            {Object.keys(SERVICES).map((row) => (
              <div key={row} className="field">
                <label htmlFor={`near-${row}`}>{row}</label>
                <select id={`near-${row}`} className="input" disabled={!found.lists[row].length}
                  value={found.lists[row].findIndex((c) => c.name === current[row]?.name)}
                  onChange={(e) => { const c = found.lists[row][Number(e.target.value)]; if (c) setAnswer("facility.services", fill(current, row, c, found.routed)); }}>
                  {found.lists[row].findIndex((c) => c.name === current[row]?.name) < 0 && <option value={-1}>{String(current[row]?.name ?? "None found")}</option>}
                  {found.lists[row].map((c, i) => <option key={i} value={i}>{fmt(c)}</option>)}
                </select>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
