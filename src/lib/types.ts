import type { UnitSystem } from "./units";
import type { TierFramework } from "./frameworks";
import { ENTERPRISE } from "./frameworks";

export type Classification = "Critical" | "High" | "Medium" | "Low" | "Informational";
export const SCHEMA_VERSION = 7;
export type ReportStyle = "birchline" | "neutral";

export interface Side { label: string; compass: string }

export interface Finding {
  id: string;
  section: string;        // section id
  ref?: string;           // question id it came from
  likelihood: number;     // 1–4
  impact: number;         // 1–4
  classification: Classification;
  manualClass?: boolean;  // assessor overrode the computed class
  finding: string;
  recommendation: string;
}

export interface ThreatGroup { name: string; score: number; notes: string }

export interface Tcoa {
  groups: ThreatGroup[];
  methods: string[];
  grid: Record<string, Record<string, number>>; // method -> factor -> 1..5
  criticality: Record<string, number>;          // factor -> 1..5
  tcoa1: string; tcoa1Comments: string;
  tcoa2: string; tcoa2Comments: string;
  methodGroup?: Record<string, string>;         // method -> threat group most likely to use it
  methodNotes?: Record<string, string>;         // method -> reason for any 1s and 5s
}

export interface Contact {
  role: string; roleOther?: string;
  name?: string; title?: string; phone?: string; mobile?: string; email?: string; note?: string;
  label2?: string;  // utilities: account or meter number
}

export interface Participant {
  name?: string; title?: string; org?: string;
  role?: string; roleOther?: string;
  how?: string[]; date?: string; topics?: string;
  notes?: string;   // private: never printed
  show: boolean;    // name shown in the report
}

export interface DayHours { open: string; close: string; open2?: string; close2?: string }
export interface Hours { allDay?: boolean; days: Record<string, DayHours>; note?: string }

export interface Assessment {
  id: string;
  createdAt: number;
  updatedAt: number;
  version: string;
  schemaVersion?: number;
  units?: UnitSystem;
  framework?: TierFramework;  // snapshot taken when the assessment started
  reportStyle: ReportStyle;
  sides: Side[];
  answers: Record<string, unknown>;
  findings: Finding[];
  tcoa: Tcoa;
}

export interface Photo {
  id: string;
  assessmentId: string;
  ref: string;            // question id, e.g. "parking.photos"
  blob: Blob;
  caption: string;
  width: number;
  height: number;
  createdAt: number;
}

export const uid = () =>
  (typeof crypto !== "undefined" && "randomUUID" in crypto)
    ? crypto.randomUUID()
    : Math.random().toString(36).slice(2) + Date.now().toString(36);

export function newAssessment(units: UnitSystem = "imperial", framework: TierFramework = ENTERPRISE): Assessment {
  const now = Date.now();
  return {
    id: uid(),
    createdAt: now,
    updatedAt: now,
    version: "1.0",
    schemaVersion: SCHEMA_VERSION,
    units,
    framework: structuredClone(framework),
    reportStyle: "birchline",
    sides: [1, 2, 3, 4].map((n) => ({ label: `Side ${n}`, compass: "" })),
    answers: {},
    findings: [],
    tcoa: { groups: [], methods: [], grid: {}, criticality: {}, tcoa1: "", tcoa1Comments: "", tcoa2: "", tcoa2Comments: "", methodGroup: {} },
  };
}

export function classify(likelihood: number, impact: number): Classification {
  const s = likelihood * impact;
  if (s >= 12) return "Critical";
  if (s >= 8) return "High";
  if (s >= 4) return "Medium";
  return "Low";
}

export function companyName(a: Assessment): string {
  const v = a.answers["facility.companyName"];
  return typeof v === "string" && v.trim() ? v.trim() : "[COMPANY NAME]";
}
export function facilityName(a: Assessment): string {
  const v = a.answers["facility.facilityName"];
  return typeof v === "string" && v.trim() ? v.trim() : "[Facility Name]";
}
export function sideName(s: Side): string {
  return s.compass ? `${s.label} (${s.compass})` : s.label;
}

export const unitsOf = (a: Assessment): UnitSystem => a.units ?? "imperial";
export const frameworkOf = (a: Assessment): TierFramework => a.framework ?? ENTERPRISE;

/** "Other" answers keep their free text next to them. */
export function withOther(v: unknown, other: unknown): string {
  const t = typeof other === "string" ? other.trim() : "";
  const one = (x: unknown) => (typeof x === "string" && /^other\b/i.test(x) && t ? `Other: ${t}` : String(x));
  if (Array.isArray(v)) return v.map(one).join(", ");
  if (v === undefined || v === null || v === "") return "";
  return one(v);
}
