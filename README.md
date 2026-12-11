# Physical Security Risk Assessment

A field app for physical security assessors: walk a site on an iPad, answer the assessment section by section, take photos, and produce a client-ready report in Word or PDF. Built around the HLS-CAM vulnerability assessment.

![The questions screen](docs/images/questions.png)

## Features

- Question-and-answer sections for the full facility assessment, with pick-lists, add-a-row observations by side, and photos with captions
- Help for every section and key question, plus a full M/D-SHARPP guide
- Threat Course of Action helper: threat groups, attack methods, the M/D-SHARPP grid and criticality, with drafted TCOA #1 and #2
- Findings and recommendations rated by likelihood and impact, plus Informational notes
- US and international addresses, optional address suggestions, Google Maps links and nearest police, fire and hospital lookup
- Imperial or metric units, and editable security tier frameworks
- Report export as Word (.docx) or PDF in two styles; printable blank field worksheet
- Works offline on an iPad; backup files move an assessment between devices

## Quick start

```bash
npm install
npm run dev
```

Then open http://localhost:3000.

## Usage

Start a new assessment, fill in Facility Information, work through the sections in the left-hand list, flag findings as you go, and export the report from **Export**. See the [user guide](docs/Physical%20Security%20Risk%20Assessment%20-%20User%20Guide.pdf) for the full walkthrough.

## Configuration

| Variable | Purpose |
| --- | --- |
| `NEXT_PUBLIC_GOOGLE_MAPS_KEY` | Optional. Turns on address suggestions and Find nearest services. Without it, addresses are typed by hand. |

## Deploy

Deploys to Vercel from `main`; see [INSTALL.md](INSTALL.md).

## Tech stack

Next.js, React and TypeScript; IndexedDB on the device; `docx` for Word export; installable as a web app.

## License

Source available under [PolyForm Noncommercial 1.0.0](LICENSE). Personal, educational, research, and nonprofit use is free. Commercial use needs a separate license. For commercial licensing, contact mikeminwell2002@protonmail.com.

Live app: https://physical-security-risk-assessment.vercel.app
