// Measurements are stored in metric (meters, square meters) and shown in the
// assessment's chosen system, so switching units never changes the data.
export type UnitSystem = "imperial" | "metric";
export type Unit = "long" | "short" | "area";

const FT = 0.3048;
const MI = 1609.344;
const SQFT = 0.09290304;

export function unitLabel(unit: Unit, sys: UnitSystem): string {
  if (unit === "long") return sys === "imperial" ? "mi" : "km";
  if (unit === "short") return sys === "imperial" ? "ft" : "m";
  return sys === "imperial" ? "sq ft" : "m²";
}

const factor = (unit: Unit, sys: UnitSystem) =>
  unit === "long" ? (sys === "imperial" ? MI : 1000) : unit === "short" ? (sys === "imperial" ? FT : 1) : sys === "imperial" ? SQFT : 1;

const decimals = (unit: Unit) => (unit === "long" ? 2 : 0);

/** Stored metric value -> number shown to the assessor. */
export function toDisplay(v: unknown, unit: Unit, sys: UnitSystem): number | undefined {
  if (typeof v !== "number" || !isFinite(v)) return undefined;
  const d = decimals(unit);
  const n = v / factor(unit, sys);
  return Number(n.toFixed(d));
}

/** Number typed by the assessor -> stored metric value. */
export function fromDisplay(v: number | undefined, unit: Unit, sys: UnitSystem): number | undefined {
  if (v === undefined || !isFinite(v)) return undefined;
  return v * factor(unit, sys);
}

export function fmtMeasure(v: unknown, unit: Unit, sys: UnitSystem): string {
  const n = toDisplay(v, unit, sys);
  if (n === undefined) return "";
  return `${n.toLocaleString("en-US", { maximumFractionDigits: decimals(unit) })} ${unitLabel(unit, sys)}`;
}

/** Converts a measurement written in help text, e.g. m(14, "ft") -> "14 ft" or "4.3 m". */
export function helpLen(feet: number, sys: UnitSystem): string {
  if (sys === "imperial") return `${feet} ft`;
  const m = feet * FT;
  return `${m < 10 ? m.toFixed(1) : Math.round(m)} m`;
}
