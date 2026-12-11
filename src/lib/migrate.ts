// Brings assessments saved by earlier versions of the app up to the current
// structure. Runs every time an assessment is opened or imported; it never
// throws away an answer: text that no longer has its own box moves to a notes field.
import type { Assessment, Contact, Hours } from "./types";
import { SCHEMA_VERSION, sideName } from "./types";
import { ENTERPRISE } from "./frameworks";

const FT = 0.3048;
const SQFT = 0.09290304;

const TYPE_TO_FUNCTION: Record<string, string> = {
  Corporate: "Corporate headquarters / executive offices",
  "Sales office": "Regional or sales office",
  "Call center": "Customer call center",
  "Data center": "Data center / server room",
  Manufacturing: "Manufacturing / assembly",
  Financial: "Financial / banking",
  Banking: "Financial / banking",
  Medical: "Medical / clinical services",
  "Training site": "Training site",
  "Print services": "Print services",
};

const str = (v: unknown) => (typeof v === "string" ? v.trim() : "");

export function migrate(input: Assessment): Assessment {
  if ((input.schemaVersion ?? 1) >= SCHEMA_VERSION) return input;
  let a: Assessment = structuredClone(input);
  if ((a.schemaVersion ?? 1) < 2) a = toV2(a);
  if ((a.schemaVersion ?? 1) < 3) a = toV3(a);
  if ((a.schemaVersion ?? 1) < 4) a = toV4(a);
  if ((a.schemaVersion ?? 1) < 5) a = toV5(a);
  if ((a.schemaVersion ?? 1) < 6) a = toV6(a);
  if ((a.schemaVersion ?? 1) < 7) a = toV7(a);
  return a;
}

const COMPASS: Record<string, string> = { N: "North", S: "South", E: "East", W: "West" };

// Per-side answers (one block per building side) become add-as-you-go rows with a North/South/East/West pick.
function sidesToRows(a: Assessment, from: string, to: string) {
  const old = a.answers[from] as Record<string, Record<string, unknown>> | undefined;
  delete a.answers[from];
  if (old && typeof old === "object") {
    const rows = Object.entries(old)
      .filter(([, r]) => r && Object.values(r).some((v) => v !== undefined && v !== ""))
      .map(([i, r]) => {
        const side = a.sides[Number(i)];
        const dir = COMPASS[(side?.compass ?? "").toUpperCase()];
        return dir ? { side: dir, ...r } : { side: "Other", side__other: side ? sideName(side) : `Side ${Number(i) + 1}`, ...r };
      });
    if (rows.length) a.answers[to] = rows;
  }
}

// v3: Neighborhood "Observations by side".
function toV3(a: Assessment): Assessment {
  sidesToRows(a, "neighborhood.sides", "neighborhood.observations");
  a.schemaVersion = 3;
  return a;
}

// v4: Fencing by side; parking entrances, vehicle proximity, outbuildings.
function toV4(a: Assessment): Assessment {
  sidesToRows(a, "fencing.sides", "fencing.fenceRows");
  sidesToRows(a, "parking.entrances", "parking.entranceRows");
  sidesToRows(a, "parking.proximity", "parking.proximityRows");
  sidesToRows(a, "parking.outbuildings", "parking.outbuildingRows");
  sidesToRows(a, "parking.dumpsters", "parking.dumpsterRows");
  sidesToRows(a, "parking.visibility", "parking.visibilityRows");
  sidesToRows(a, "parking.landscaping", "parking.landscapingRows");
  a.schemaVersion = 4;
  return a;
}

// v5: Signage, after-hours natural surveillance and lighting, fuel tank distance, electrical feeders.
function toV5(a: Assessment): Assessment {
  sidesToRows(a, "signage.sides", "signage.signageRows");
  sidesToRows(a, "afterHours.natural", "afterHours.naturalRows");
  sidesToRows(a, "afterHours.freestanding", "afterHours.freestandingRows");
  sidesToRows(a, "utilityConn.fuelDistance", "utilityConn.fuelDistanceRows");
  sidesToRows(a, "utilityConn.feeders", "utilityConn.feederRows");
  a.schemaVersion = 5;
  return a;
}

// v6: the last per-side questions: facility boundaries, evacuation routes, cameras by side.
function toV6(a: Assessment): Assessment {
  if (a.answers["facility.boundaries"] && typeof a.answers["facility.boundaries"] === "object") sidesToRows(a, "facility.boundaries", "facility.boundaryRows");
  sidesToRows(a, "elevators.evacuation", "elevators.evacuationRows");
  sidesToRows(a, "cctvExt.sides", "cctvExt.cameraRows");
  a.schemaVersion = 6;
  return a;
}

// v7: the built-in 4-tier framework was renamed Enterprise.
export const OLD_ENTERPRISE_ID = "proton-standard"; // id used before the rename
function toV7(a: Assessment): Assessment {
  if (a.framework?.id === OLD_ENTERPRISE_ID) {
    a.framework = { ...ENTERPRISE, requirements: a.framework.requirements, tiers: a.framework.tiers };
  }
  a.schemaVersion = 7;
  return a;
}

function toV2(input: Assessment): Assessment {
  const a: Assessment = structuredClone(input);
  const ans = a.answers;
  const take = (k: string) => { const v = ans[k]; delete ans[k]; return v; };
  const notes: string[] = [];
  const keep = (label: string, v: unknown) => { const t = str(v); if (t) notes.push(`${label}: ${t}`); };

  // Location and units
  const types = (take("facilityType.types") as string[] | undefined) ?? [];
  ans["facility.addressMode"] = types.includes("International") ? "International" : "United States";
  a.units = a.units ?? (types.includes("International") ? "metric" : "imperial");
  a.framework = a.framework ?? structuredClone(ENTERPRISE);
  if (str(ans["facility.state"]) && ans["facility.addressMode"] === "International") {
    ans["facility.region"] = ans["facility.state"]; delete ans["facility.state"];
  }

  // Business functions: facility types become function picks; old free text becomes the note.
  const fn = new Set<string>();
  for (const t of types) if (TYPE_TO_FUNCTION[t]) fn.add(TYPE_TO_FUNCTION[t]);
  if (fn.size) ans["facility.functions"] = [...fn];
  else delete ans["facility.functions"];
  const fnNote = [str(input.answers["facility.functions"]), str(take("facilityType.comments"))].filter(Boolean).join("\n");
  if (fnNote) ans["facility.functionsNote"] = fnNote;
  for (const k of Object.keys(ans)) if (k.startsWith("facilityType.")) delete ans[k];

  // Contacts
  const contacts: Contact[] = [];
  const add = (role: string, v: unknown, field: keyof Contact = "note") => {
    const t = str(v); if (t) contacts.push({ role, [field]: t } as Contact);
  };
  add("Senior management", take("facility.seniorContact"));
  add("Primary on-site contact", [str(take("facility.onsitePhone")), str(take("facility.onsiteEmail"))].filter(Boolean).join(" · "));
  add("Emergency contact", take("facility.emergencyContact"));
  add("24/7 line", take("facility.phone247"), "phone");
  add("Landlord / property manager", take("facility.landlord"));
  add("Electricity provider", take("facility.electric"));
  add("Water provider", take("facility.water"));
  add("Natural gas provider", take("facility.gas"));
  if (contacts.length) ans["facility.contacts"] = contacts;

  // Emergency services
  const le = str(take("facility.lePhone"));
  if (le) ans["facility.services"] = { Police: { phone: le } };
  keep("Nearest police / fire / hospital", take("facility.nearestServices"));

  // Text answers that are now structured
  keep("Facility boundaries", typeof ans["facility.boundaries"] === "string" ? take("facility.boundaries") : undefined);
  keep("Populated areas", typeof ans["facility.populated"] === "string" ? take("facility.populated") : undefined);
  keep("Proximity to roads, rail and waterways", typeof ans["facility.proximity"] === "string" ? take("facility.proximity") : undefined);
  const hours = ans["facility.hours"];
  if (typeof hours === "string") ans["facility.hours"] = { days: {}, note: hours } satisfies Hours;

  // Measurements are now stored in metric
  if (typeof ans["facility.sqft"] === "number") ans["facility.sqft"] = (ans["facility.sqft"] as number) * SQFT;
  const hz = ans["neighborhood.hazards"];
  if (Array.isArray(hz)) {
    ans["neighborhood.hazards"] = hz.map((r: Record<string, unknown>) =>
      typeof r.distance === "number" ? { ...r, distance: r.distance * FT } : r);
  }

  if (notes.length) {
    const prev = str(ans["facility.notes"]);
    ans["facility.notes"] = [prev, ...notes].filter(Boolean).join("\n");
  }

  // Assessment team section was renamed; nothing to move. TCOA gains per-method groups.
  a.tcoa = { ...a.tcoa, methodGroup: a.tcoa.methodGroup ?? {} };
  a.schemaVersion = 2;
  return a;
}
