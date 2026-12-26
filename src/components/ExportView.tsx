"use client";
import { logoDataUrl } from "@/lib/photo";
import { useState } from "react";
import type { Assessment, Photo, ReportStyle } from "@/lib/types";
import { companyName } from "@/lib/types";
import { exportWord } from "@/lib/docx";
import { exportBackup } from "@/lib/db";
import { logoOf } from "@/lib/backupCheck";

export function download(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

export const fileSafe = (s: string) => s.replace(/[^\w\- ]+/g, "").trim().replace(/\s+/g, "-") || "Assessment";

export function ExportView({ a, photos, update, go, notify }: {
  a: Assessment; photos: Photo[]; update: (fn: (a: Assessment) => Assessment) => void; go: (r: string) => void; notify: (m: string) => void;
}) {
  const [busy, setBusy] = useState("");
  const style = a.reportStyle;
  const name = fileSafe(companyName(a).replace(/[[\]]/g, ""));
  const date = new Date().toISOString().slice(0, 10);
  const missingCaptions = photos.filter((p) => !p.caption.trim()).length;
  const logo = logoOf(a);

  const word = async () => {
    setBusy("word");
    try { download(await exportWord(a, photos, style), `${name}-Physical-Security-Risk-Assessment-${date}.docx`); }
    catch (e) { notify(`Word export failed: ${(e as Error).message}`); }
    finally { setBusy(""); }
  };
  const backup = async () => {
    setBusy("backup");
    try { download(await exportBackup(a), `${name}-assessment-backup-${date}.psra.json`); notify("Backup file saved. It holds private interview notes and photos: keep it somewhere safe."); }
    finally { setBusy(""); }
  };

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <div className="eyebrow">Export</div>
          <h1>Export the report</h1>
          <p className="muted" style={{ marginTop: 6 }}>Choose a style, then download Word or print to PDF. Both use the same content.</p>
        </div>
      </div>

      {missingCaptions > 0 && <div className="callout" style={{ marginBottom: 24 }}>{missingCaptions} photo{missingCaptions > 1 ? "s are" : " is"} missing a caption. Captions print under each photo.</div>}

      <div className="qlist">
        <div className="q">
          <div className="label">Report style</div>
          <div className="chips" role="radiogroup" aria-label="Report style" style={{ marginTop: 10 }}>
            {([["birchline", "Birchline (default)"], ["neutral", "Neutral corporate"]] as [ReportStyle, string][]).map(([k, l]) => (
              <button key={k} type="button" role="radio" aria-checked={style === k} className="chip square" onClick={() => update((x) => ({ ...x, reportStyle: k }))}>{l}</button>
            ))}
          </div>
          <p className="hint" style={{ marginTop: 10 }}>Birchline: ivory pages, serif headings, clay accent. Neutral: white pages, navy accent, plain sans type.</p>
        </div>

        <div className="q">
          <div className="label">Client logo · cover page</div>
          <div style={{ display: "flex", gap: 16, alignItems: "center", marginTop: 10, flexWrap: "wrap" }}>
            <div style={{ width: 200, height: 80, border: "1.5px dashed var(--gray-300)", borderRadius: 10, display: "flex", alignItems: "center", justifyContent: "center", background: "var(--white)" }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {logo ? <img src={logo} alt="Client logo" style={{ maxWidth: "100%", maxHeight: "100%" }} /> : <span className="label">[CLIENT LOGO]</span>}
            </div>
            <label className="btn btn-secondary">
              <input type="file" accept="image/*" hidden onChange={async (e) => {
                const f = e.target.files?.[0];
                if (!f) return;
                try { const d = await logoDataUrl(f); update((x) => ({ ...x, answers: { ...x.answers, "report.logo": d } })); }
                catch { notify("That logo could not be read."); }
              }} />
              {logo ? "Replace logo" : "Upload logo"}
            </label>
            {logo && <button type="button" className="btn btn-ghost" onClick={() => update((x) => { const answers = { ...x.answers }; delete answers["report.logo"]; return { ...x, answers }; })}>Remove</button>}
          </div>
        </div>

        <div className="q">
          <div className="label">Report version</div>
          <div style={{ display: "flex", gap: 12, alignItems: "center", marginTop: 10 }}>
            <input className="input mono" style={{ width: 120 }} aria-label="Report version" value={a.version} onChange={(e) => update((x) => ({ ...x, version: e.target.value }))} />
            <span className="hint">Raise it when you re-issue a report to the client.</span>
          </div>
        </div>

        <div className="q">
          <div className="label">Download</div>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 12 }}>
            <button type="button" className="btn btn-primary" onClick={word} disabled={!!busy}>{busy === "word" ? "Building…" : "Download Word (.docx)"}</button>
            <button type="button" className="btn btn-secondary" onClick={() => go("report")}>Preview and print to PDF</button>
          </div>
          <p className="hint" style={{ marginTop: 10 }}>In Word, accept “update fields” when asked so the contents page fills in.</p>
        </div>

        <div className="q">
          <div className="label">Field worksheet</div>
          <p style={{ marginTop: 8 }}>Printable blank sheets for every section, for interviews or when you are not carrying the iPad.</p>
          <button type="button" className="btn btn-secondary" onClick={() => go("worksheet")}>Open field worksheet</button>
        </div>

        <div className="q">
          <div className="label">Backup and move</div>
          <p style={{ marginTop: 8 }}>Answers and photos are saved on this device as you go. Save a backup file to keep a copy or to continue on another device (import it from the Assessments page).</p>
          <p className="hint" style={{ marginTop: 6 }}>The backup file is not encrypted and includes private interview notes and every photo. Store and share it the way you would the client&rsquo;s confidential documents.</p>
          <button type="button" className="btn btn-secondary" onClick={backup} disabled={!!busy}>{busy === "backup" ? "Preparing…" : "Save backup file"}</button>
        </div>
      </div>
    </div>
  );
}
