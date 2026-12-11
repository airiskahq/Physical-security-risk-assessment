// Tier frameworks: a set of tiers and the minimum requirements for each.
// Each tier includes every requirement of the tiers below it.
export interface Tier { name: string; description: string }
export interface Requirement { text: string; minTier: number } // minTier is 1-based
export interface TierFramework {
  id: string;
  name: string;
  builtIn?: boolean;
  description: string;
  howToChoose: string;
  tiers: Tier[];
  requirements: Requirement[];
}

export const ENTERPRISE: TierFramework = {
  id: "enterprise",
  name: "Enterprise",
  builtIn: true,
  description: "Four tiers for corporate, financial and critical sites. Each tier includes everything in the tiers below it.",
  howToChoose: "Use the tier the client has assigned to this site. If none is assigned, match the tier to what the site does and holds: a data center or check-printing site is usually Tier 3 or 4. If the site does not meet its tier's requirements, record a finding.",
  tiers: [
    { name: "Tier 1", description: "Baseline: fire detection and suppression, alarmed fire exits, intrusion alarm on street-level windows, photo ID badges, approved shredding." },
    { name: "Tier 2", description: "Controlled access: computerized card access, locked stock and shredding areas, door override on power failure, digital CCTV on all entrances and exits with six months of recording." },
    { name: "Tier 3", description: "Monitored and staffed: turnstiles on all entrances and exits, secured check stock and telecom rooms, fire- and water-rated computer rooms, a CCTV monitoring station, security guards, a reception area with access control." },
    { name: "Tier 4", description: "High security: isolated receptionist with a security officer, data center mantrap, 24/7 command center, vehicle barriers, secured parking, no signage on the building, underground motion detection." },
  ],
  requirements: [
    { text: "Fire detection, alarm and suppression", minTier: 1 },
    { text: "All fire exits have an audible alarm", minTier: 1 },
    { text: "Intrusion detection alarm, including lower-level / street-accessible windows", minTier: 1 },
    { text: "Associate photo ID badge", minTier: 1 },
    { text: "Document shredding by an approved vendor", minTier: 1 },
    { text: "Secure (caged, locked) warehouse areas and documents staged for shredding", minTier: 2 },
    { text: "Computerized card key access control", minTier: 2 },
    { text: "Entrance doors have a mechanical override if power fails (UPS / battery)", minTier: 2 },
    { text: "Digital CCTV on all entrances and exits, minimum six months retention", minTier: 2 },
    { text: "Computerized access control with turnstiles on all access / egress points", minTier: 3 },
    { text: "Secure (locked) area for check stock, including telecom switch rooms", minTier: 3 },
    { text: "Computer room walls, ceilings and floors fire- and water-rated", minTier: 3 },
    { text: "Unmanned security station to monitor CCTV", minTier: 3 },
    { text: "Security guard(s)", minTier: 3 },
    { text: "Defined reception area with electronic access control", minTier: 3 },
    { text: "Isolated, secured receptionist with security officer", minTier: 4 },
    { text: "Computerized mantrap for the data center", minTier: 4 },
    { text: "Command and control center (24/7 CCTV monitoring)", minTier: 4 },
    { text: "Pop-up entrance barrier or comparable vehicle impediment", minTier: 4 },
    { text: "Secure parking with guardhouse, fencing and lighting", minTier: 4 },
    { text: "No signage atop the building", minTier: 4 },
    { text: "Underground motion detection on site", minTier: 4 },
  ],
};

export const SMALL_BUSINESS: TierFramework = {
  id: "small-business",
  name: "Small business",
  builtIn: true,
  description: "Three tiers using controls a small business can buy and maintain. Each tier includes everything in the tiers below it.",
  howToChoose: "S1 Basic: small office, no cash or valuable stock, little sensitive data, not open to the public. S2 Protected: holds cash, inventory, client records or IT equipment, or is open to the public. S3 Secured: does something the business can't do without, or holds high-value or regulated items (small data room, check printing, pharmacy stock, firearms, jewelry). A business needing turnstiles, mantraps or guards on site should use the Enterprise.",
  tiers: [
    { name: "Tier S1 · Basic", description: "Fire safety, monitored intrusion alarm, key and code control, visitor sign-in, shredding, exterior lighting." },
    { name: "Tier S2 · Protected", description: "Adds electronic door access with history, cameras on entrances and valuables (30 days), locked network and records storage, photo ID, panic button, battery backup." },
    { name: "Tier S3 · Secured", description: "Adds buzz-in reception, 90-day recording with remote view and alerts, dual control for valuables, a logged critical room, after-hours alarm response, annual access and system reviews." },
  ],
  requirements: [
    { text: "Working smoke detection and fire extinguishers, inspected yearly", minTier: 1 },
    { text: "Fire exits alarmed or monitored", minTier: 1 },
    { text: "Intrusion alarm on exterior doors and street-level windows, professionally monitored", minTier: 1 },
    { text: "Key and code control: list of holders; codes changed when someone leaves", minTier: 1 },
    { text: "Visitors signed in and escorted", minTier: 1 },
    { text: "Sensitive paper shredded (locked bin service or cross-cut shredder)", minTier: 1 },
    { text: "Exterior lighting at entrances and parking", minTier: 1 },
    { text: "Electronic access (card, fob or smart lock) on exterior doors, with access history", minTier: 2 },
    { text: "Cameras on all entrances, exits, and cash or stock areas; recording kept at least 30 days", minTier: 2 },
    { text: "Locked room or cabinet for network equipment, records and valuables", minTier: 2 },
    { text: "Photo ID badges for staff", minTier: 2 },
    { text: "Panic button at reception or the cash point", minTier: 2 },
    { text: "Battery backup for the alarm, access control and cameras", minTier: 2 },
    { text: "Defined reception with a locked inner door; visitors buzzed in", minTier: 3 },
    { text: "Recording kept at least 90 days, with remote live view and after-hours alerts", minTier: 3 },
    { text: "Dual control for cash, check stock or controlled items", minTier: 3 },
    { text: "Critical room (server, records, stock) with its own access control and logged entry", minTier: 3 },
    { text: "After-hours alarm response by a guard or patrol service", minTier: 3 },
    { text: "Access lists reviewed and alarm / camera tests documented at least yearly", minTier: 3 },
  ],
};

export const BUILT_IN_FRAMEWORKS = [ENTERPRISE, SMALL_BUSINESS];

export function copyFramework(f: TierFramework, name: string, id: string): TierFramework {
  return { ...structuredClone(f), id, name, builtIn: false };
}
