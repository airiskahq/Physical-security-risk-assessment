---
title: Threat Course of Action
summary: The TCOA is the threat's most likely way of attacking this facility (HLS-CAM).
---

1. List threat groups relevant to the area and score each 1–5 (Negligible to Critical).

2. Pick the attack methods worth considering.

3. Rate each method on the eight M/D-SHARPP factors, 1 (low) to 5 (high): Mission, Demography, Symbolism, History of attacks on similar targets, Accessibility, Recognizability, Population present, Proximity to other targets.

4. The helper ranks each method by its grid total × the threat score of the group most likely to use it, and drafts TCOA #1 and #2. Edit the drafts; only the final text prints. The grid prints as an appendix.

Sources: Global Terrorism Database (start.umd.edu/gtd), DHS publications, CISA critical infrastructure sectors, local police crime data.

<!-- info: tcoa.step.groups -->
## Step 1 · Threat groups

Pick every group that could realistically target this site, using police crime data, DHS and local bulletins, news, and the client's incident history. Then score each one and note why.

### What each group means

| Group | Who | Typical acts |
| --- | --- | --- |
| Criminal | Outsiders after money or goods | Copper, catalytic converters, equipment, cash, check stock |
| Insider | Employees, contractors, cleaners or vendors with access | Theft of data media or goods, sabotage, letting others in |
| Workplace violence | Current or former employee, or a staff member's partner | Threats, assault, active assailant |
| Activist / protest | Cause-driven groups aiming to disrupt or embarrass | Trespass, blockades, vandalism, stunts |
| Domestic extremist | Ideologically driven people willing to use violence | Sabotage, arson, attacks on symbolic sites |
| International terrorist | Groups directed or inspired from abroad | Mass-casualty or high-profile attacks |
| Vandal | Opportunistic, usually local | Graffiti, broken lights, damaged cameras |

### Threat score: how likely this group is to act against this site

| Score | Meaning | Typically looks like |
| --- | --- | --- |
| 1 Negligible | Attack highly unlikely | No group like this active in the area or sector |
| 2 Low | Possible but not likely | Group exists in the region; no record against sites like this |
| 3 Medium | Plausible | Active in the area, has the means, has hit similar sites |
| 4 High | Likely | Has shown intent toward this sector or company; recent incidents nearby |
| 5 Critical | Expected soon | Specific, credible threat, or this site was recently targeted |

### What to write in “intent, capability, history”

- Intent: “Copper thieves targeting industrial sites for scrap value.”
- Capability: “Cleaning contractors hold badges for after-hours access.”
- History: “3 catalytic-converter thefts from this lot in 12 months (police data).”

Name the source in the note. If you have no evidence either way, score 2 and say so. Nearby embassies and other high-profile targets can raise the threat when events abroad stir protests; check recent news.

### Where to look

Start with the crime maps, then local agency sites and social media. Search the facility address with a ½–1 mile radius over the last 12 months, and record counts with the source, e.g. “14 vehicle break-ins within ½ mile (CrimeMapping, 12 months)”.

| Source | Use it for |
| --- | --- |
| SpotCrime · CrimeMapping.com · LexisNexis Community Crime Map | Recent reported crimes near the address |
| FBI Crime Data Explorer | Yearly crime trends for the city or county |
| Police and sheriff websites and social media | Blotters, bulletins, arrests, protests, recent incidents (scroll back 12 months) |
| Fire department website and social media | Fire and hazmat incidents, nearest station |
| City or county open-data portal | Incident and call records with addresses |
| ACLED US data | Protests and political violence |
| NSOPW (Dept. of Justice) | Only for sites with children or vulnerable people; report a count within a radius, never names |
| Local news | Incidents and threats involving the area, the client or similar sites |

- [SpotCrime](https://spotcrime.com)
- [CrimeMapping.com](https://www.crimemapping.com): coverage is spotty; it only shows agencies that share data with it.
- [Community Crime Map](https://communitycrimemap.com): coverage is spotty; many areas show nothing.
- [FBI Crime Data Explorer](https://cde.ucr.cjis.gov)
- [ACLED US](https://acleddata.com/research-hub-united-states)
- [NSOPW](https://www.nsopw.gov)

<!-- info: tcoa.step.methods -->
## Step 2 · Attack methods

Choose the 3–6 methods the groups you picked would realistically use here. Leave out methods none of them could carry out. Each method becomes a row in the M/D-SHARPP grid.

| Method | What it means | Include it when |
| --- | --- | --- |
| Forced entry | Breaking in through doors, windows, roof or fences | Any site; higher where it is empty at night |
| Tailgating / social engineering | Following staff through doors, posing as a vendor | Staffed sites with badge doors or busy reception |
| Theft of assets or data media | Removing equipment, stock, backup tapes or drives | Data centers, warehouses, valuable stock |
| Active assailant | Armed person attacking people on site | Staffed sites; public access or workplace-violence history |
| Vehicle-borne IED | Explosives in a vehicle, parked or driven close | Vehicles can get near; symbolic or critical site |
| Person-borne IED | Explosives carried or worn by a person | Crowds, public lobbies, events |
| Placed IED / suspicious package | Device left on site or mailed in | Mail rooms, public areas, dumpsters near the building |
| Arson | Deliberately set fire | Combustible storage, unsecured outbuildings, activist history |
| Sabotage of utilities | Cutting power, water, gas or telecom | Exposed utility connections |
| Vehicle ramming | Driving into the building or people | Glass frontages, crowds near the road, no barriers |
| Surveillance / reconnaissance | Watching or photographing the site to plan | Always worth considering |

Example: criminal and insider groups only → forced entry, theft, tailgating. Add vehicle-borne IED only if a group capable of it is in Step 1.

<!-- info: tcoa.step.grid -->
## Rating the M/D-SHARPP grid

Think like the attacker. For each attack method, go across the row and score every factor from 1 (works against the attacker) to 5 (works for them).

|  | Factor |
| --- | --- |
| Mi | Mission: how important the site's work is |
| De | Demography: who is here and what they represent |
| Sy | Symbolism: the message an attack would send |
| Hi | History: past attacks or incidents here or at similar sites |
| Ac | Accessibility: how easily this method reaches the target |
| Re | Recognizability: how easily the target is found and identified |
| Po | Population: how many people would be affected |
| Pr | Proximity: nearby targets or hazards that raise the stakes |

Score one method at a time. Use 3 when unsure, and add a note on any 1 or 5. The highest-scoring methods become your TCOA drafts.

> The one rule to remember: you are not scoring how good the security is. You are scoring how attractive and workable this method is for the attacker at this site. A 5 is good news for the attacker.

[Read the full guide](#/help/md-sharpp)

<!-- info: tcoa.step.criticality -->
## Step 4 · Criticality

How bad it would be if an attack here succeeded, whatever the method. Score each line 1 (Negligible) to 5 (Extreme). A 3 sits between the two anchors.

| Factor | 1 · Negligible | 3 · Medium | 5 · Extreme |
| --- | --- | --- | --- |
| Loss of life | No one likely hurt | Some injuries | Deaths likely |
| Property damage | Minor, quickly fixed | Part of the facility out of use | Building or key systems destroyed |
| Disruption | Hours; work moves elsewhere | Days; some customers affected | Weeks, or a critical community service lost |
| Advantage to adversary | Nothing gained | Publicity or useful material | Sensitive data, symbolic victory, follow-on attacks |

<!-- info: tcoa.step.writing -->
## Step 6 · Writing TCOA #1 and #2

Write one or two sentences covering who, how, where, when, and why this site (the highest-scoring factors).

- “An insider with after-hours badge access removes backup media from the tape room during the night shift; the site rates high for mission and accessibility.”
- “Criminals force the east construction gate at night and break into the generator yard for copper; there is no gate or camera on that side.”
