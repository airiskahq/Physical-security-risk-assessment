// The single question set. The app screens, the Word/PDF report and the
// printable field worksheet are all generated from this file.

import type { Unit } from "./units";
import { US_STATES, DIRECTIONS } from "./lists";


export type FieldType =
  | "text" | "longtext" | "number" | "date"
  | "yesno" | "select" | "multiselect"
  | "photos" | "sides" | "rows" | "fixedrows"
  | "reference" | "tcoa"
  | "contacts" | "hours" | "country" | "logo" | "tier" | "units" | "participants" | "maplink";

export type ColumnType = "text" | "longtext" | "number" | "date" | "yesno" | "select" | "multiselect" | "boolean";

export interface Column {
  key: string;
  label: string;
  type: ColumnType;
  options?: string[];
  unit?: Unit;            // number columns: stored in metric, shown in the assessment's units
}

export interface FollowUp { when: string; columns: Column[] }

export interface Question {
  key: string;
  label: string;
  labelIntl?: string;     // label used for international addresses
  type: FieldType;
  options?: string[];
  columns?: Column[];     // sides / rows / fixedrows
  rowLabels?: string[];   // fixedrows
  prompt?: string;        // photos: what to capture
  hint?: string;
  wide?: boolean;         // photos: allow full width (floor plans)
  unit?: Unit;            // number questions
  followUp?: FollowUp;    // extra boxes shown when the answer matches
  addLabel?: string;      // rows: text on the add button, e.g. "Add observation"
  showIf?: { key: string; equals: string }; // full question id within answers
}

export interface Section {
  id: string;
  group: string;
  title: string;
  questions: Question[];
  showIf?: { section: string; key: string; includesAny: string[] };
  naSwitch?: boolean;     // a "Not applicable" switch beside the title closes the section
}

/** Options that open a text box when picked. */
export const isOther = (o: string) => /^other\b/i.test(o);

export const YESNO = ["Yes", "No", "Partial", "Not observed", "N/A"];

export const L = {
  floor: ["Concrete slab", "Raised access floor", "Steel deck", "Wood", "Tile over concrete", "Other"],
  walls: ["Concrete / tilt-up", "CMU block", "Brick", "Metal panel", "Glass curtain wall", "Wood frame", "Drywall partition", "Other"],
  ceiling: ["Suspended tile", "Drywall", "Exposed structure", "Concrete", "Other"],
  functions: ["Corporate headquarters / executive offices", "Regional or sales office", "Customer call center", "Data center / server room", "Check, statement or card printing", "Print services", "Payroll / finance processing", "Financial / banking", "Warehouse / distribution", "Manufacturing / assembly", "Research and development lab", "Retail or branch handling cash", "Medical / clinical services", "Training site", "Records storage", "Other"],
  buildingType: ["Single-story", "Low-rise (2–4 floors)", "Mid-rise (5–12 floors)", "High-rise (13+ floors)", "Multi-tenant tower", "Campus of several buildings", "Warehouse / industrial shell", "Other"],
  structure: ["Steel frame", "Reinforced concrete", "Masonry / brick", "Tilt-up concrete", "Wood frame", "Pre-engineered metal", "Other"],
  boundary: ["Fence", "Wall", "Road", "Water", "Neighboring property", "Building wall", "Open land", "Nothing marks it", "Other"],
  scope: ["Whole campus", "Single building", "Floor or suite in a shared building"],
  addressMode: ["United States", "International"],
  popType: ["Residential neighborhood", "Apartment complex", "School / college", "Daycare", "Hospital / nursing home", "Shopping center / restaurants", "Office park / large employer", "Stadium / venue", "Transit station", "Other"],
  proxType: ["Interstate / highway", "Major road", "Freight rail line", "Passenger rail", "Rail yard", "River / canal", "Lake / port", "Flood channel", "Airport / flight path", "Pipeline", "Power substation", "Other"],
  participantRole: ["Client contact", "Facility manager", "Facility engineer", "Security manager / officer", "Non-security staff", "IT", "Police", "Fire department", "Landlord / property manager", "Vendor / contractor", "Other"],
  participantHow: ["Interview", "Walk-through", "Phone", "Email"],
  neighborhood: ["Urban", "Suburban", "Rural", "Commercial", "Industrial", "Residential", "Mixed", "Other"],
  structures: ["Office", "Retail", "Residential", "Industrial", "Warehouse", "Government", "Military", "School", "Medical", "Parking structure", "Vacant land", "Water body", "Other"],
  hazard: [
    "Munitions / explosives storage", "Chemical plant", "Fuel storage / tank farm", "Pipeline", "Rail line (hazmat)", "Airport / flight path", "Power substation", "Military installation",
    "Foreign embassy or consulate", "Government building or courthouse", "Police or military headquarters", "Place of worship", "Political party or campaign office",
    "Controversial business", "Iconic landmark", "Large public venue", "Critical infrastructure (power plant, water treatment)", "Other",
  ],
  fence: ["Chain link", "Chain link with barbed / razor wire", "Ornamental steel", "Masonry wall", "Wood", "Bollards", "Jersey / water barriers", "None", "Other"],
  accessControl: ["None", "Key", "Keypad / cypher", "Gate", "Barrier arm", "Card / proximity reader", "Biometric", "Guard", "Intercom", "Other"],
  accessType: ["Open", "Restricted", "Gated", "Guarded"],
  decals: ["None", "No firearms", "No trespassing", "CCTV in use", "Permit parking", "Other"],
  locked: ["Locked / secured", "Unlocked", "Partially", "N/A"],
  fuel: ["Diesel", "Natural gas", "Propane", "Gasoline", "Battery / UPS only", "Other"],
  genStart: ["Automatic (ATS)", "Manual"],
  failMode: ["Fail-safe", "Fail-secure", "Mixed", "Unknown", "N/A"],
  hinge: ["Interior", "Exterior, secured", "Exterior, not secured", "Mixed"],
  monitoring: ["Active (live)", "Passive (review only)", "None"],
  glass: ["Tempered", "Plate / annealed", "Laminated", "Bullet-resistant", "Security film", "Unknown", "Other"],
  cameraType: ["Fixed", "PTZ", "Dome", "Bullet", "Multi-sensor / 360", "Other"],
  housing: ["Indoor", "Weatherproof", "Vandal-resistant", "Bullet-resistant", "Other"],
  recorder: ["DVR", "NVR", "On-prem VMS", "Cloud VMS", "Other"],
  recording: ["Continuous", "Motion", "Scheduled", "Mixed"],
  retention: ["Under 30 days", "30 days", "60 days", "90 days", "180 days or more"],
  age: ["Under 3 years", "3–5 years", "5–10 years", "Over 10 years", "Unknown"],
  shred: ["In-house", "Vendor", "None"],
  shredSchedule: ["Weekly", "Every two weeks", "Monthly", "On call"],
  alarmTypes: ["Central station", "Silent", "Audible", "Motion", "Panic", "Audio", "Other"],
  frequency: ["Monthly", "Quarterly", "Every six months", "Annually", "Never", "Unknown"],
  staff: ["Proprietary", "Contract", "Off-duty police", "None", "Other"],
  compass: ["North", "South", "East", "West", "Other"],
};

const sideCols = (extra: Column[] = []): Column[] => [
  { key: "description", label: "Description", type: "text" },
  ...extra,
  { key: "observation", label: "Observation", type: "longtext" },
];
const lockedCols: Column[] = [
  { key: "description", label: "Description", type: "text" },
  { key: "locked", label: "Locked / secured", type: "select", options: L.locked },
  { key: "observation", label: "Observation", type: "longtext" },
];
const yn = (key: string, label: string, hint?: string): Question => ({ key, label, type: "yesno", hint });
const ynf = (key: string, label: string, when: string, columns: Column[]): Question => ({ key, label, type: "yesno", followUp: { when, columns } });
const US = { key: "facility.addressMode", equals: "United States" };
const INTL = { key: "facility.addressMode", equals: "International" };
const obsRow = (key: string, label: string): Question => ({ key, label, type: "longtext" });
const photos = (key: string, prompt: string, wide = false): Question => ({ key, label: "Photos", type: "photos", prompt, wide });

export const SECTIONS: Section[] = [
  // ---------------- Facility ----------------
  {
    id: "facility", group: "Facility", title: "Facility Information",
    questions: [
      { key: "companyName", label: "Company Name", type: "text" },
      { key: "logo", label: "Client logo", type: "logo" },
      { key: "facilityName", label: "Facility Name", type: "text" },
      { key: "mapLink", label: "Address on Google Maps", type: "maplink" },
      { key: "addressMode", label: "Location", type: "select", options: L.addressMode },
      { key: "country", label: "Country", type: "country", showIf: INTL },
      { key: "street", label: "Street Address", type: "text" },
      { key: "city", label: "City", type: "text" },
      { key: "state", label: "State", type: "select", options: US_STATES, showIf: US },
      { key: "region", label: "State / Province / Region (optional)", type: "text", showIf: INTL },
      { key: "zip", label: "ZIP code", labelIntl: "Postal code", type: "text" },
      { key: "county", label: "County", type: "text", showIf: US },
      { key: "units", label: "Units of measure", type: "units" },
      { key: "tier", label: "Security Tier Level", type: "tier" },
      { key: "sqft", label: "Facility floor area", type: "number", unit: "area" },
      { key: "scope", label: "Assessment scope", type: "select", options: L.scope },
      {
        key: "boundaryRows", label: "Facility boundaries", type: "rows", addLabel: "Add boundary",
        columns: [
          { key: "side", label: "Side", type: "select", options: L.compass },
          { key: "marker", label: "What marks this side", type: "select", options: L.boundary },
          { key: "note", label: "Note", type: "longtext" },
        ],
      },
      { key: "contacts", label: "Contacts", type: "contacts" },
      {
        key: "services", label: "Nearest emergency services", type: "fixedrows", rowLabels: ["Police", "Fire", "Hospital"],
        columns: [
          { key: "name", label: "Name", type: "text" },
          { key: "distance", label: "Distance", type: "number", unit: "long" },
          { key: "drive", label: "Drive time (minutes)", type: "number" },
          { key: "phone", label: "Non-emergency phone", type: "text" },
          { key: "note", label: "Note (e.g. trauma center, approx.)", type: "text" },
        ],
      },
      ynf("offDuty", "Does local law enforcement have an off-duty protection program?", "Yes", [
        { key: "name", label: "Contact name", type: "text" },
        { key: "phone", label: "Phone", type: "text" },
        { key: "email", label: "Email (optional)", type: "text" },
      ]),
      yn("weatherRadio", "Does the facility have a dedicated weather radio?"),
      { key: "headcount", label: "Total Headcount on Site Daily", type: "number" },
      { key: "visitors", label: "Average Visitors On-Site Monthly", type: "number" },
      yn("occupied24", "Do associates or visitors occupy the site 24 hours a day?"),
      { key: "hours", label: "Business hours / days of operation", type: "hours" },
      { key: "functions", label: "Business functions performed at this location", type: "multiselect", options: L.functions },
      { key: "functionsNote", label: "Business functions note", type: "longtext" },
      { key: "buildingType", label: "Building type", type: "select", options: L.buildingType },
      { key: "structure", label: "Main structure", type: "select", options: L.structure },
      {
        key: "construction", label: "Type of construction (one row per part of the building)", type: "rows",
        columns: [
          { key: "section", label: "Section", type: "text" },
          { key: "floor", label: "Floor", type: "select", options: L.floor },
          { key: "walls", label: "Walls", type: "multiselect", options: L.walls },
          { key: "ceiling", label: "Ceiling", type: "select", options: L.ceiling },
          { key: "observation", label: "Observations", type: "longtext" },
        ],
      },
      {
        key: "populated", label: "Populated areas around the facility", type: "rows",
        columns: [
          { key: "type", label: "Type", type: "select", options: L.popType },
          { key: "name", label: "Name", type: "text" },
          { key: "direction", label: "Direction", type: "select", options: DIRECTIONS },
          { key: "distance", label: "Distance", type: "number", unit: "long" },
          { key: "people", label: "Approx. people", type: "number" },
        ],
      },
      {
        key: "proximity", label: "Proximity to major roads, rail lines and waterways", type: "rows",
        columns: [
          { key: "type", label: "Type", type: "select", options: L.proxType },
          { key: "name", label: "Name", type: "text" },
          { key: "direction", label: "Direction", type: "select", options: DIRECTIONS },
          { key: "distance", label: "Distance", type: "number", unit: "long" },
        ],
      },
      { key: "notes", label: "Other facility notes", type: "longtext" },
    ],
  },
  {
    id: "assessors", group: "Facility", title: "Assessment Team and Participants",
    questions: [
      {
        key: "team", label: "Assessment team", type: "rows",
        columns: [
          { key: "name", label: "Name", type: "text" },
          { key: "org", label: "Organization", type: "text" },
          { key: "phone", label: "Phone", type: "text" },
          { key: "email", label: "Email", type: "text" },
        ],
      },
      { key: "participants", label: "Participants and interviews", type: "participants" },
      { key: "date", label: "Date of Assessment", type: "date" },
    ],
  },
  {
    id: "tcoa", group: "Facility", title: "Threat Course of Action",
    questions: [{ key: "helper", label: "TCOA helper", type: "tcoa" }],
  },
  {
    id: "diagram", group: "Facility", title: "Property Diagram",
    questions: [
      { key: "mapLink", label: "Address on Google Maps", type: "maplink" },
      photos("aerial", "Aerial map of the facility and surroundings", true),
      photos("plans", "Floor plans, drawings and site diagrams", true),
      photos("exterior", "Ingress/egress points, exterior, roof, parking, perimeter"),
      obsRow("comments", "Other comments"),
    ],
  },
  // ---------------- Outer Perimeter ----------------
  {
    id: "neighborhood", group: "Outer Perimeter", title: "Neighborhood",
    questions: [
      { key: "type", label: "Neighborhood type", type: "select", options: L.neighborhood },
      { key: "structures", label: "Surrounding structure types", type: "multiselect", options: L.structures },
      obsRow("infrastructure", "Surrounding critical infrastructure, adjoining land, streets, freeways, rail spurs, water; controls on shared boundaries"),
      yn("viewing", "Are there locations outside the facility that allow viewing of sensitive operations?"),
      yn("elevation", "Are there higher-elevation areas that enhance surveillance or attack (hills, buildings, parking structures)?"),
      yn("longTerm", "Are there nearby buildings that allow long-term undetected surveillance?"),
      yn("closeApproach", "Do normal activities outside allow close approach to restricted areas by unauthorized people?"),
      yn("pedestrian", "Is pedestrian or vehicle access available for surveillance?"),
      yn("signage", "Is appropriate signage posted (CCTV monitoring, no trespassing)?"),
      {
        key: "observations", label: "Observations by side", type: "rows", addLabel: "Add observation",
        columns: [{ key: "side", label: "Side", type: "select", options: L.compass }, ...sideCols()],
      },
      {
        key: "hazards", label: "Nearby hazards and high-profile targets", type: "rows",
        columns: [
          { key: "type", label: "Hazard or target", type: "select", options: L.hazard },
          { key: "detail", label: "Name / detail (e.g. which country)", type: "text" },
          { key: "side", label: "Side or direction", type: "text" },
          { key: "distance", label: "Distance", type: "number", unit: "short" },
          { key: "affectsTcoa", label: "Affects TCOA", type: "yesno" },
          { key: "observation", label: "Observation", type: "longtext" },
        ],
      },
      photos("photos", "Vantage points, neighbors, nearby hazards and targets"),
    ],
  },
  {
    id: "standoff", group: "Outer Perimeter", title: "Standoff Distance",
    questions: [{ key: "table", label: "IED safe standoff distances", type: "reference" }, obsRow("comments", "Observations")],
  },
  {
    id: "fencing", group: "Outer Perimeter", title: "Fencing / Walls / Barricades",
    questions: [
      {
        key: "fenceRows", label: "Fencing by side", type: "rows", addLabel: "Add fence line",
        columns: [{ key: "side", label: "Side", type: "select", options: L.compass }, ...sideCols([{ key: "type", label: "Type", type: "multiselect", options: L.fence }])],
      },
      photos("photos", "Fence lines, damage, barriers"),
    ],
  },
  {
    id: "parking", group: "Outer Perimeter", title: "Parking Lot / Garages / Entrances / Exits",
    questions: [
      {
        key: "entranceRows", label: "Entrances and exits by side", type: "rows", addLabel: "Add entrance / exit",
        columns: [
          { key: "side", label: "Side", type: "select", options: L.compass },
          { key: "entries", label: "Entries / exits", type: "number" },
          { key: "accessControl", label: "Access control", type: "multiselect", options: L.accessControl },
          { key: "accessType", label: "Access type", type: "select", options: L.accessType },
          { key: "decals", label: "Decals / signage", type: "multiselect", options: L.decals },
          { key: "spaces", label: "Parking spaces", type: "number" },
          { key: "observation", label: "Observation", type: "longtext" },
        ],
      },
      { key: "proximityRows", label: "How close to the facility can vehicles park?", type: "rows", addLabel: "Add parking area", columns: [{ key: "side", label: "Side", type: "select", options: L.compass }, ...lockedCols] },
      yn("visitor", "Is there a designated parking area for visitors / non-associates?"),
      { key: "outbuildingRows", label: "Outbuildings and storage buildings", type: "rows", addLabel: "Add building", columns: [{ key: "side", label: "Side", type: "select", options: L.compass }, ...lockedCols] },
      { key: "dumpsterRows", label: "Dumpsters and trash cans", type: "rows", addLabel: "Add dumpster / trash can", columns: [{ key: "side", label: "Side", type: "select", options: L.compass }, ...lockedCols] },
      { key: "visibilityRows", label: "Visibility of perimeter / building / site", type: "rows", addLabel: "Add observation", columns: [{ key: "side", label: "Side", type: "select", options: L.compass }, ...sideCols()] },
      { key: "landscapingRows", label: "Landscaping / possible concealment", type: "rows", addLabel: "Add observation", columns: [{ key: "side", label: "Side", type: "select", options: L.compass }, ...sideCols()] },
      photos("photos", "Entrances, closest parking, outbuildings, dumpsters"),
    ],
  },
  {
    id: "signage", group: "Outer Perimeter", title: "Signage / Way Finding",
    questions: [{ key: "signageRows", label: "Signage by side", type: "rows", addLabel: "Add sign / location", columns: [{ key: "side", label: "Side", type: "select", options: L.compass }, ...sideCols()] }, photos("photos", "Signs and unsigned stretches")],
  },
  {
    id: "afterHours", group: "Outer Perimeter", title: "After Hours Facility Surveillance Detection",
    questions: [
      yn("q1", "Any unusual or suspicious activity around access or egress points?"),
      yn("q2", "Any individuals showing unusual interest (notes, maps, photos)?"),
      yn("q3", "Any unusual or suspicious individuals or vehicles?"),
      yn("q4", "Are security guards following post orders and completing rounds?"),
      yn("q5", "Are guards engaged (not sleeping, reading, watching TV)?"),
      yn("q6", "Are cleaning / maintenance staff conducting duties appropriately?"),
      yn("q7", "Are any doors propped open or left unsecured?"),
      yn("q8", "Any suspicious activity around dumpsters / trash compactor?"),
      yn("q9", "Any suspicious activity around receiving areas or loading dock?"),
      yn("q10", "Are associates following the Clean Desk Policy?"),
      { key: "naturalRows", label: "Observation into / from building (natural surveillance)", type: "rows", addLabel: "Add observation", columns: [{ key: "side", label: "Side", type: "select", options: L.compass }, ...sideCols()] },
      { key: "freestandingRows", label: "Freestanding exterior lighting — when does it activate?", type: "rows", addLabel: "Add light", columns: [{ key: "side", label: "Side", type: "select", options: L.compass }, ...sideCols()] },
      { key: "wall", label: "Exterior wall lighting — manual or automatic", type: "rows", columns: [{ key: "description", label: "Description", type: "text" }, { key: "observation", label: "Observation", type: "longtext" }] },
      photos("photos", "Dark areas, blocked fixtures, after-hours activity"),
    ],
  },
  // ---------------- Building Exterior ----------------
  {
    id: "utilityConn", group: "Building Exterior", title: "Utility Connections to Building",
    questions: [
      { key: "fuelDistanceRows", label: "Are propane / diesel tanks a safe distance from electric substations?", type: "rows", addLabel: "Add tank", columns: [{ key: "side", label: "Side", type: "select", options: L.compass }, ...sideCols()] },
      { key: "feederRows", label: "Are main electrical feeders physically secured against tampering?", type: "rows", addLabel: "Add feeder", columns: [{ key: "side", label: "Side", type: "select", options: L.compass }, ...sideCols()] },
      photos("photos", "Utility connections"),
    ],
  },
  {
    id: "utilityService", group: "Building Exterior", title: "Utility Service Locations",
    questions: [
      {
        key: "services", label: "Services", type: "fixedrows", rowLabels: ["Water", "Electrical", "Gas / Fuel"],
        columns: [
          { key: "location", label: "Location", type: "text" },
          { key: "public", label: "Public access", type: "yesno" },
          { key: "secured", label: "Secured", type: "yesno" },
          { key: "shutoff", label: "Shut-off location", type: "text" },
          { key: "observation", label: "Observation", type: "longtext" },
        ],
      },
      photos("photos", "Meters, shut-offs, service entrances"),
    ],
  },
  {
    id: "power", group: "Building Exterior", title: "Emergency Power",
    naSwitch: true,
    questions: [
      { key: "location", label: "Generator physical location", type: "text" },
      obsRow("description", "Description / observations"),
      yn("fenced", "Fenced?"),
      { key: "fuel", label: "Fuel source", type: "select", options: L.fuel },
      { key: "start", label: "Self-start or manual", type: "select", options: L.genStart },
      yn("shielded", "Connections from generator to building shielded and secured?"),
      yn("cctv", "Is the generator actively monitored by CCTV?"),
      { key: "contact", label: "Service / emergency contact", type: "text" },
      yn("tested", "Are backup power units maintained and tested regularly?"),
      { key: "lastTest", label: "Date of last test", type: "date" },
      yn("ats", "Equipped with automatic transfer switch (ATS)?"),
      yn("atsTested", "Is the ATS maintained and tested regularly?"),
      { key: "atsLastTest", label: "Date of last ATS test", type: "date" },
      photos("photos", "Generator, ATS, fuel tank, fencing"),
    ],
  },
  {
    id: "roof", group: "Building Exterior", title: "Roof",
    questions: [
      { key: "access", label: "Roof access", type: "fixedrows", rowLabels: ["Access from ground", "Access from other buildings", "Skylights or vents", "Doors"], columns: [{ key: "observation", label: "Location and observation", type: "longtext" }] },
      photos("photos", "Ladders, hatches, skylights, adjoining roofs"),
    ],
  },
  {
    id: "doors", group: "Building Exterior", title: "Doors",
    questions: [
      yn("operating", "Do doors operate properly (close and latch securely) on testing?"),
      yn("electronic", "Do electronic components function as designed when locking/unlocking?"),
      { key: "failMode", label: "Electronically controlled doors are programmed", type: "select", options: L.failMode },
      yn("closers", "Are door closers adjusted (doors don't stay open too long)?"),
      { key: "hinges", label: "Perimeter door hinges", type: "select", options: L.hinge },
      { key: "deficiencies", label: "Deficiencies", type: "rows", columns: [{ key: "location", label: "Location", type: "text" }, { key: "description", label: "Problem / concern", type: "longtext" }] },
      photos("photos", "Perimeter doors, hinges, hardware"),
    ],
  },
  {
    id: "dock", group: "Building Exterior", title: "Loading Dock",
    naSwitch: true,
    questions: [
      yn("badges", "Are personnel wearing badges to gain access?"),
      { key: "cctv", label: "CCTV coverage", type: "select", options: L.monitoring },
      yn("cards", "Is there an access / proximity card system?"),
      yn("alarmed", "Is the roll-up door connected to the facility alarm?"),
      { key: "docks", label: "Loading docks", type: "rows", columns: [{ key: "location", label: "Location", type: "text" }, { key: "description", label: "Description", type: "text" }, { key: "observation", label: "Observation", type: "longtext" }] },
      photos("photos", "Dock doors, readers, cameras"),
    ],
  },
  {
    id: "windows", group: "Building Exterior", title: "Windows (accessible)",
    questions: [
      yn("intact", "Are perimeter windows intact (no cracked or broken panes)?"),
      yn("tint", "Is tinting / glazing consistent around the facility?"),
      ynf("operable", "Are any windows operable?", "Yes", [{ key: "where", label: "Which sides or rooms", type: "text" }]),
      ynf("breakGlass", "Are break-glass sensors on ground-floor windows and working?", "No", [{ key: "compensating", label: "Compensating controls", type: "text" }]),
      { key: "glass", label: "Type of perimeter glass", type: "multiselect", options: L.glass },
      photos("photos", "Ground-floor windows, damage, sensors"),
    ],
  },
  {
    id: "hvac", group: "Building Exterior", title: "Building Ventilation Intake",
    naSwitch: true,
    questions: [
      yn("height", "Are outside air intakes at least {ft:14} above ground?"),
      { key: "intakes", label: "Intakes", type: "rows", columns: [{ key: "location", label: "Location", type: "text" }, { key: "public", label: "Public access", type: "yesno" }, { key: "secured", label: "Secured", type: "yesno" }, { key: "observation", label: "Observation", type: "longtext" }] },
      yn("shutoff", "Is there an automatic or manual air-intake shut-off?"),
      { key: "shutoffTest", label: "Last shut-off test and device location", type: "text" },
      ynf("airQuality", "Air quality test in the last 12 months?", "Yes", [{ key: "results", label: "Reason and results", type: "longtext" }]),
      photos("photos", "Intake location and height"),
    ],
  },
  // ---------------- Building Interior ----------------
  {
    id: "restrooms", group: "Building Interior", title: "Restrooms",
    questions: [yn("checked", "Are restrooms checked regularly for security breaches?"), yn("panic", "Do restrooms have panic buttons?"), obsRow("observation", "Description / observation")],
  },
  {
    id: "telecom", group: "Building Interior", title: "Telecommunications",
    questions: [yn("secured", "Are access points to the telephone switch / cable room secured?"), obsRow("observation", "Description / observation"), photos("photos", "Telecom room doors and locks")],
  },
  {
    id: "fire", group: "Building Interior", title: "Fire Protection",
    questions: [
      yn("transmits", "Do fire detection and suppression systems alarm to a central station?"),
      yn("inspected", "Are fire systems maintained and inspected within the last 12 months?"),
      { key: "hydrants", label: "Fire hydrant locations", type: "rows", columns: [{ key: "location", label: "Location", type: "text" }] },
      { key: "systems", label: "Fire systems", type: "fixedrows", rowLabels: ["Audible notification", "Visual notification", "Sprinkler", "Extinguishers", "Standpipe", "Clean agent (Halon / FM-200)", "Other"], columns: [{ key: "observation", label: "Description / observation", type: "longtext" }] },
      yn("training", "Associate fire training?"),
      { key: "lastDrill", label: "Date of last fire drill", type: "date" },
      { key: "drillCoordinator", label: "Who coordinates fire drills?", type: "text" },
      yn("wardens", "Fire wardens?"),
      yn("committee", "Safety committee?"),
      { key: "committeeDate", label: "Date of last safety committee meeting", type: "date" },
      yn("evacPlan", "Documented evacuation plan?"),
      yn("evacCommunicated", "Evacuation plan communicated to all associates?"),
      yn("lifeSafety", "Are AEDs and first-aid kits in place and maintained?"),
      { key: "lifeSafetyTrained", label: "Who is trained, and where is equipment located?", type: "longtext" },
      photos("photos", "Hydrants, extinguishers, AEDs, exit signs"),
    ],
  },
  {
    id: "reception", group: "Building Interior", title: "Reception Area",
    naSwitch: true,
    questions: [
      yn("securedArea", "Secured reception area?"),
      yn("booth", "Secured receptionist booth?"),
      yn("receptionist", "Receptionist?"),
      yn("pso", "On-site security / private security officer?"),
      ynf("cctv", "Real-time CCTV viewing installed?", "Yes", [{ key: "what", label: "What is viewed", type: "text" }]),
      ynf("panic", "Panic button installed?", "Yes", [{ key: "who", label: "Who is alerted", type: "text" }, { key: "lastTest", label: "Last tested", type: "date" }]),
      obsRow("visitorProcess", "Description of reception area and visitor processing"),
      obsRow("valuables", "Safe rooms or central location for valuables"),
      { key: "shredding", label: "Document destruction", type: "select", options: L.shred },
      { key: "shredVendor", label: "Vendor name", type: "text" },
      yn("shredCert", "Does the vendor provide a certificate of destruction?"),
      { key: "shredSchedule", label: "Service schedule", type: "select", options: L.shredSchedule },
      yn("cleanDesk", "Has the Clean Desk Policy been implemented, communicated and monitored?"),
      yn("mailroom", "Designated mail handling facility?"),
      obsRow("mailObservation", "Mail room location and observations"),
      photos("photos", "Reception layout, sign-in, badge printer, panic button"),
    ],
  },
  {
    id: "elevators", group: "Building Interior", title: "Elevators",
    naSwitch: true,
    questions: [
      yn("mechSecured", "Is the elevator mechanical room secured?"),
      { key: "company", label: "Service company", type: "text" },
      { key: "phone", label: "Contact phone", type: "text" },
      { key: "inspection", label: "Date of last elevator inspection", type: "date" },
      yn("cards", "Are elevator cars controlled by card readers?"),
      yn("cctv", "Are cameras installed in elevator cars?"),
      obsRow("observation", "Observation"),
      { key: "evacuationRows", label: "Evacuation routes / fire escapes", type: "rows", addLabel: "Add route / fire escape", columns: [{ key: "side", label: "Side", type: "select", options: L.compass }, ...sideCols()] },
      photos("photos", "Machine room, evacuation routes, assembly points"),
    ],
  },
  // ---------------- CCTV ----------------
  {
    id: "cctvInt", group: "Closed Circuit TV", title: "Interior CCTV",
    naSwitch: true,
    questions: [
      { key: "manager", label: "Who manages the CCTV system?", type: "text" },
      { key: "userCount", label: "How many people have access?", type: "number" },
      { key: "accessMethod", label: "How is the system accessed?", type: "text" },
      ynf("remote", "Remote access capability?", "Yes", [{ key: "how", label: "How is it accessed?", type: "text" }]),
      { key: "recorderLocation", label: "Where is the DVR / NVR / VMS hardware?", type: "text" },
      yn("recorderSecured", "Is the recorder hardware properly secured?"),
      { key: "age", label: "Approximate age of system", type: "select", options: L.age },
      { key: "mode", label: "Recording mode", type: "select", options: L.recording },
      { key: "retention", label: "Video retention period", type: "select", options: L.retention },
      yn("monitors", "Are monitors large enough to view the cameras?"),
      yn("tooMany", "Too many cameras displayed per screen?"),
      { key: "recorder", label: "Recorder type", type: "select", options: L.recorder },
      { key: "cameras", label: "Camera locations", type: "rows", columns: [{ key: "id", label: "ID", type: "text" }, { key: "location", label: "Location", type: "text" }, { key: "type", label: "Type", type: "select", options: L.cameraType }, { key: "notes", label: "Notes", type: "longtext" }] },
      photos("photos", "Cameras, recorder, monitoring station"),
    ],
  },
  {
    id: "cctvExt", group: "Closed Circuit TV", title: "Exterior CCTV",
    naSwitch: true,
    questions: [
      {
        key: "cameraRows", label: "Cameras by side", type: "rows", addLabel: "Add camera group",
        columns: [
          { key: "side", label: "Side", type: "select", options: L.compass },
          { key: "count", label: "Number of cameras", type: "number" },
          { key: "description", label: "Description", type: "text" },
          { key: "monitored", label: "Monitoring", type: "select", options: L.monitoring },
          { key: "decoys", label: "Decoy cameras", type: "yesno" },
        ],
      },
      { key: "housing", label: "Camera housings in use", type: "multiselect", options: L.housing },
      obsRow("observation", "Observations"),
      photos("photos", "Each camera and its field of view"),
    ],
  },
  // ---------------- Other ----------------
  {
    id: "tenants", group: "Occupancy", title: "Non-Company Tenants",
    questions: [
      { key: "list", label: "Tenants", type: "rows", columns: [{ key: "company", label: "Company", type: "text" }, { key: "floor", label: "Floor", type: "text" }, { key: "poc", label: "Point of contact", type: "text" }, { key: "people", label: "Personnel", type: "number" }, { key: "phone", label: "Phone (24/7)", type: "text" }, { key: "email", label: "Email", type: "text" }] },
      obsRow("comments", "Other comments"),
    ],
  },
  {
    id: "print", group: "Occupancy", title: "Print Services Facility",
    showIf: { section: "facility", key: "functions", includesAny: ["Print services", "Check, statement or card printing"] },
    questions: [
      { key: "printers", label: "Print services", type: "rows", columns: [{ key: "description", label: "Description", type: "text" }, { key: "printer", label: "Printer type (roll, sheet, print-back…)", type: "text" }] },
      ynf("checkStock", "Does the facility store or print secure check stock?", "Yes", [{ key: "dual", label: "Two locks, two different keys, two separate key holders?", type: "yesno" }]),
      yn("checkCctv", "Is check stock storage monitored by CCTV?"),
      yn("packagesSecured", "Are packages stored securely pending shipment or pickup?"),
      yn("clientsVetted", "Are clients vetted before receiving packages?"),
      ynf("afterHours", "Are sensitive materials secured after hours?", "Yes", [{ key: "how", label: "How", type: "text" }]),
      obsRow("comments", "Other comments"),
    ],
  },
  {
    id: "hazmat", group: "Occupancy", title: "Hazardous Materials",
    questions: [
      yn("stored", "Are hazardous, combustible or chemical substances stored on site?"),
      { key: "materials", label: "Materials", type: "rows", columns: [{ key: "description", label: "Description", type: "text" }, { key: "qty", label: "Quantity on hand", type: "text" }, { key: "location", label: "Storage location", type: "text" }, { key: "security", label: "Security", type: "text" }] },
      obsRow("comments", "Other comments"),
    ],
  },
  {
    id: "alarm", group: "Security Systems", title: "Security Provisioning / Alarm System",
    naSwitch: true,
    questions: [
      { key: "types", label: "Type of alarm", type: "fixedrows", rowLabels: L.alarmTypes, columns: [{ key: "description", label: "Description", type: "text" }, { key: "observation", label: "Observation", type: "longtext" }] },
      yn("operational", "Is the security system fully operational as designed?"),
      { key: "lastTest", label: "Last alarm system test", type: "date" },
      { key: "listUpdated", label: "Notification list last reviewed", type: "date" },
      { key: "codesChanged", label: "Access codes last changed / user lists reviewed", type: "date" },
      { key: "vendors", label: "Alarm / security vendors", type: "rows", columns: [{ key: "company", label: "Company", type: "text" }, { key: "system", label: "Type of system", type: "text" }, { key: "age", label: "Age", type: "select", options: L.age }, { key: "notes", label: "Service issues", type: "longtext" }] },
      { key: "staffType", label: "Security personnel", type: "select", options: L.staff },
      { key: "staffCompany", label: "Security company contacts", type: "rows", columns: [{ key: "company", label: "Company", type: "text" }, { key: "contact", label: "Contact", type: "text" }, { key: "phone", label: "Phone", type: "text" }, { key: "email", label: "Email", type: "text" }] },
      { key: "staffCount", label: "Number of security personnel on site", type: "number" },
      { key: "posts", label: "Post locations", type: "text" },
      { key: "patrols", label: "Patrols conducted and how often", type: "text" },
      yn("armed", "Are any security personnel armed?"),
      { key: "schedules", label: "Weekly shift schedules", type: "text" },
      photos("photos", "Keypads, sensors, sirens, guard posts"),
    ],
  },
  {
    id: "policy", group: "Security Systems", title: "Policy / Procedures",
    naSwitch: true,
    questions: [
      yn("securityPlan", "Is there a security plan? (obtain a copy)"),
      yn("photoId", "Do associates have photo ID badges?"),
      yn("idRequired", "Are associates required to wear them, visibly at all times?"),
      yn("badgeDoors", "Are badges also used for door access control?"),
      { key: "readers", label: "Reader / card type, turnstiles, access schedules", type: "longtext" },
      { key: "software", label: "Access control software (model / version)", type: "text" },
      { key: "acRetention", label: "Access history retention period", type: "text" },
      { key: "acAge", label: "Approximate age of access equipment", type: "select", options: L.age },
      yn("passwordProtected", "Is the access control software password-protected?"),
      { key: "acUsers", label: "People with system access", type: "number" },
      { key: "acAdmins", label: "People with administrator access", type: "number" },
      { key: "provisioner", label: "Who provisions / deprovisions badges?", type: "text" },
      yn("provisionDocs", "Documented provisioning / deprovisioning procedures?"),
      yn("badgeReview", "Are active badge lists reviewed regularly?"),
      yn("visitorMgmt", "Visitor management system issuing temporary IDs?"),
      yn("visitorLog", "Visitor log with date, time, name and company?"),
      yn("cypher", "Are cypher locks used?"),
      { key: "cypherChange", label: "How often are cypher codes changed?", type: "select", options: L.frequency },
      yn("externalKeys", "Do non-associates have keys or access codes?"),
      { key: "masterKeys", label: "Master key holders", type: "rows", columns: [{ key: "individual", label: "Individual", type: "text" }, { key: "reason", label: "Reason for possession", type: "text" }] },
      yn("keyLocker", "Central key locker with documented check-out / check-in?"),
      { key: "keyInventory", label: "How often are keys inventoried?", type: "select", options: L.frequency },
      yn("unrestricted", "Can contractors, vendors or visitors obtain unrestricted access?"),
      yn("checkIn", "Do contractors / vendors / janitorial staff check in before service?"),
      yn("route", "Do they have a routine entry point and route?"),
      yn("openClose", "Are opening / closing procedures in place?"),
      yn("backgrounds", "Are background checks done on contractors, vendors and janitorial staff?"),
      yn("evacPosted", "Are evacuation plans current and posted?"),
      yn("disabledVehicles", "Procedures to verify disabled vehicles or people near the perimeter?"),
      yn("activeThreat", "Are associates trained for active threat and bomb threats?"),
      yn("packages", "Are associates trained to handle suspicious packages?"),
      yn("dropOff", "Designated associate drop-off / pick-up area?"),
      { key: "incidents", label: "Security incidents in the past 12 months", type: "rows", columns: [{ key: "date", label: "Approximate date", type: "text" }, { key: "description", label: "Incident description", type: "longtext" }] },
      obsRow("comments", "Other comments"),
    ],
  },
];

export const STANDOFF = [
  ["Pipe bomb", "5 lbs", "70 ft", "850 ft"],
  ["Suicide belt", "10 lbs", "90 ft", "1,080 ft"],
  ["Suicide vest", "20 lbs", "110 ft", "1,360 ft"],
  ["Briefcase / suitcase bomb", "50 lbs", "150 ft", "1,850 ft"],
  ["Compact sedan", "500 lbs", "320 ft", "1,500 ft"],
  ["Sedan", "1,000 lbs", "400 ft", "1,750 ft"],
  ["Passenger / cargo van", "4,000 lbs", "640 ft", "2,750 ft"],
  ["Small moving van / delivery vehicle", "10,000 lbs", "860 ft", "3,750 ft"],
  ["Water truck / moving van", "30,000 lbs", "1,240 ft", "6,500 ft"],
  ["Semi-trailer", "60,000 lbs", "1,570 ft", "7,000 ft"],
];

/** Standoff table in the assessment's units (the source figures are imperial). */
export function standoffRows(units: "imperial" | "metric"): string[][] {
  if (units === "imperial") return STANDOFF;
  const n = (x: string) => Number(x.replace(/[^\d.]/g, ""));
  const fmt = (v: number) => Math.round(v).toLocaleString("en-US");
  return STANDOFF.map(([t, w, b, o]) => [t, `${fmt(n(w) * 0.45359237)} kg`, `${fmt(n(b) * 0.3048)} m`, `${fmt(n(o) * 0.3048)} m`]);
}

export const THREAT_GROUPS = ["Criminal (theft / burglary)", "Insider", "Workplace violence", "Activist / protest", "Domestic extremist", "International terrorist", "Vandal", "Other"];
export const ATTACK_METHODS = ["Forced entry", "Tailgating / social engineering", "Theft of assets or data media", "Active assailant", "Vehicle-borne IED", "Person-borne IED", "Placed IED / suspicious package", "Arson", "Sabotage of utilities", "Vehicle ramming", "Surveillance / reconnaissance", "Other"];
export const MDSHARPP = [
  { key: "mission", label: "Mission", hint: "What the site does and how important it is" },
  { key: "demography", label: "Demography", hint: "Who is there and what they represent" },
  { key: "symbolism", label: "Symbolism", hint: "Symbolic value to the threat" },
  { key: "history", label: "History", hint: "Past attacks on similar targets" },
  { key: "accessibility", label: "Accessibility", hint: "How easily the threat can reach it" },
  { key: "recognizability", label: "Recognizability", hint: "How easily it is identified" },
  { key: "population", label: "Population", hint: "Number of people present" },
  { key: "proximity", label: "Proximity", hint: "Nearness to other targets" },
];
export const THREAT_SCALE = ["1 Negligible — highly unlikely", "2 Low — possible", "3 Medium — plausible", "4 High — likely", "5 Critical — expected soon"];
export const CLASSIFICATIONS = ["Critical", "High", "Medium", "Low", "Informational"] as const;

export function sectionVisible(s: Section, answers: Record<string, unknown>): boolean {
  if (!s.showIf) return true;
  const v = answers[`${s.showIf.section}.${s.showIf.key}`];
  return Array.isArray(v) && s.showIf.includesAny.some((x) => v.includes(x));
}

/** True when the assessor has switched this section to Not applicable. */
export function sectionNA(s: Section, answers: Record<string, unknown>): boolean {
  return !!s.naSwitch && answers[`${s.id}.__na`] === true;
}

export function questionVisible(q: Question, answers: Record<string, unknown>): boolean {
  if (!q.showIf) return true;
  const v = answers[q.showIf.key] ?? "United States";
  return v === q.showIf.equals;
}

export function labelFor(q: Question, answers: Record<string, unknown>): string {
  return q.labelIntl && answers["facility.addressMode"] === "International" ? q.labelIntl : q.label;
}
