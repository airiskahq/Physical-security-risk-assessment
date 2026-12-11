import { MDSHARPP } from "./schema";
import type { Tcoa } from "./types";

export interface RankedMethod { method: string; group: string; gridTotal: number; threat: number; score: number; complete: boolean; guessed: boolean }

/** The group the assessor says is most likely to use this method; if none is picked, the highest-scoring group. */
export function groupFor(t: Tcoa, method: string) {
  const picked = t.methodGroup?.[method];
  const g = t.groups.find((x) => x.name === picked);
  if (g) return { group: g, guessed: false };
  const top = [...t.groups].sort((a, b) => (b.score || 0) - (a.score || 0))[0];
  return { group: top, guessed: true };
}

// Score = grid total × threat score of the group most likely to use that method.
export function rankMethods(t: Tcoa): RankedMethod[] {
  return t.methods
    .map((method) => {
      const row = t.grid[method] ?? {};
      const vals = MDSHARPP.map((f) => row[f.key] ?? 0);
      const gridTotal = vals.reduce((s, v) => s + v, 0);
      const { group, guessed } = groupFor(t, method);
      const threat = group?.score || 1;
      return { method, group: group?.name ?? "", gridTotal, threat, score: gridTotal * threat, complete: vals.every((v) => v > 0), guessed };
    })
    .sort((a, b) => b.score - a.score);
}

const TIMING: Record<string, string> = {
  "Vehicle-borne IED": "during staffed hours or shift change, when the most people are present",
  "Person-borne IED": "during staffed hours at a busy entrance",
  "Active assailant": "during staffed hours, entering through the least controlled entrance",
  "Forced entry": "at night or on a weekend, when the site is unoccupied",
  "Theft of assets or data media": "after hours, or by an insider during normal operations",
  "Tailgating / social engineering": "during peak arrival times",
  "Arson": "at night",
  "Sabotage of utilities": "at night, at an unmonitored utility connection",
};

export function draftTcoa(t: Tcoa, method: string, facility: string): string {
  const g = groupFor(t, method).group;
  const who = g?.name ?? "the most capable threat group identified";
  const when = TIMING[method] ?? "when security presence is lowest";
  const grid = t.grid[method] ?? {};
  const top = MDSHARPP.filter((f) => (grid[f.key] ?? 0) >= 4).map((f) => f.label.toLowerCase());
  const why = top.length ? ` The facility rates high for ${top.join(", ")}.` : "";
  return `${who} using ${method.toLowerCase()} against ${facility}, most likely ${when}.${why}`;
}
