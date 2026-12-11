// Help prose lives in content/help/*.md. These types are for help panels built
// from data (e.g. a tier's requirements), plus short labels used in the TCOA helper.
export type HelpBlock =
  | string
  | { h: string }
  | { ul: string[] }
  | { ol: string[] }
  | { table: { head: string[]; rows: string[][] } }
  | { note: string }
  | { links: { label: string; url: string }[] }
  | { guide: { label: string; route: string } }
  | { cards: { k: string; t: string; d: string }[] }
  | { doDont: { do: string[]; dont: string[] } };

export interface Help { title: string; blocks: HelpBlock[] }

export const MD_ANCHORS: Record<string, [string, string, string]> = {
  mission: ["Routine; work easily moved", "Important regional function", "Critical function, no quick backup"],
  demography: ["General workforce", "Some sensitive staff or visitors", "Officials, targeted group, or vulnerable people"],
  symbolism: ["Anonymous building", "Known local brand or landmark", "National icon or opposed cause"],
  history: ["No incidents here or in sector", "Incidents in sector or area", "Repeated incidents here or by this group"],
  accessibility: ["Layered controls; can't get close", "Some gaps; needs planning", "Open, unmonitored, no control point"],
  recognizability: ["Unmarked; hard to identify", "Signed or listed online", "Obvious; critical areas marked"],
  population: ["Few or none present", "Normal daytime staff", "Crowds, 24-hour or public spaces"],
  proximity: ["Isolated", "Busy roads, other businesses", "Next to high-value target or hazard"],
};

export const GROUP_DESC: Record<string, string> = {
  "Criminal (theft / burglary)": "Outsiders after money or goods: copper, equipment, cash, check stock.",
  Insider: "Employees, contractors, cleaners or vendors with access.",
  "Workplace violence": "Current or former employee, or a staff member's partner.",
  "Activist / protest": "Cause-driven groups aiming to disrupt or embarrass.",
  "Domestic extremist": "Ideologically driven people willing to use violence.",
  "International terrorist": "Groups directed or inspired from abroad.",
  Vandal: "Opportunistic, usually local: graffiti, broken lights, damaged cameras.",
};

export const CRIT_MEANING: Record<string, string[]> = {
  life: ["No one likely hurt", "Minor injuries", "Some injuries", "Serious injuries", "Deaths likely"],
  property: ["Minor, quickly fixed", "Some repairs needed", "Part of the facility out of use", "Most of the facility out of use", "Building or key systems destroyed"],
  disruption: ["Hours; work moves elsewhere", "A day or two", "Days; some customers affected", "A week or more", "Weeks, or a critical service lost"],
  advantage: ["Nothing gained", "Minor publicity", "Publicity or useful material", "Valuable data or a public win", "Sensitive data, symbolic victory, follow-on attacks"],
};
