"use client";
import { useEffect, useMemo } from "react";
import type { Assessment, Photo, ReportStyle } from "@/lib/types";
import { buildReport, type Block, type ReportSection } from "@/lib/report";
import { BrandMark } from "./Brand";

function cssString(s: string) {
  return `"${s.replace(/\\/g, "\\\\").replace(/"/g, '\\"')}"`;
}

function useUrls(photos: Photo[]) {
  const urls = useMemo(() => new Map(photos.map((p) => [p.id, URL.createObjectURL(p.blob)])), [photos]);
  useEffect(() => () => urls.forEach((u) => URL.revokeObjectURL(u)), [urls]);
  return urls;
}

function BlockView({ b, urls }: { b: Block; urls: Map<string, string> }) {
  switch (b.kind) {
    case "kv":
      return (
        <div className="r-kv">
          {b.rows.map((r, i) => (
            <div key={i}><span className="k">{r.label}</span><span>{r.value}{r.note ? <><br /><span style={{ color: "var(--meta)" }}>{r.note}</span></> : null}</span></div>
          ))}
        </div>
      );
    case "text":
      return <>{b.title && <h4 className="r-h3">{b.title}</h4>}<p className="r-text">{b.text}</p></>;
    case "table":
      return (
        <>
          {b.title && <h4 className="r-h3">{b.title}</h4>}
          <div className="r-table">
            <table>
              <thead><tr>{b.headers.map((h, i) => <th key={i} className={b.numeric?.includes(i) ? "num" : ""}>{h}</th>)}</tr></thead>
              <tbody>{b.rows.map((r, i) => <tr key={i}>{r.map((c, j) => <td key={j} className={b.numeric?.includes(j) ? "num" : ""}>{c}</td>)}</tr>)}</tbody>
            </table>
          </div>
        </>
      );
    case "photos":
      return (
        <div className="r-photos">
          {b.photos.map((p) => (
            <figure key={p.id} className={b.wide ? "wide" : ""}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={urls.get(p.id)} alt={p.caption || "Assessment photo"} />
              {p.caption && <figcaption>{p.caption}</figcaption>}
            </figure>
          ))}
        </div>
      );
  }
}

function Foot({ company, page }: { company: string; page: string }) {
  return <div className="r-foot"><span>{company} – Internal Use Only – Not for Distribution</span><span>{page}</span></div>;
}

export function ReportView({ a, photos, style, back, logo }: { a: Assessment; photos: Photo[]; style: ReportStyle; back: () => void; logo?: string }) {
  const m = useMemo(() => buildReport(a, photos), [a, photos]);
  const urls = useUrls(photos);
  const groups: { name: string; secs: ReportSection[] }[] = [];
  for (const s of m.sections) {
    const g = groups.find((x) => x.name === s.group);
    if (g) g.secs.push(s); else groups.push({ name: s.group, secs: [s] });
  }
  const birch = style === "birchline";
  const paper = birch ? "#FAF9F5" : "#FFFFFF";
  const meta = birch ? "#87867F" : "#5B6B7D";
  const pageCss = `
    @page { size: letter; margin: .7in .75in .85in; background: ${paper};
      @bottom-left { content: ${cssString(`${m.company} – Internal Use Only – Not for Distribution`)}; font: 8pt system-ui, sans-serif; color: ${meta}; }
      @bottom-right { content: "Page " counter(page) " of " counter(pages); font: 8pt system-ui, sans-serif; color: ${meta}; } }
    @page :first { @bottom-left { content: none } @bottom-right { content: none } }
    @media print { html, body { background: ${paper} !important } }`;
  let secNo = 0;

  return (
    <div className={`doc theme-${style}`}>
      <style>{pageCss}</style>
      <div className="doc-toolbar no-print">
        <button type="button" className="btn btn-secondary" onClick={back}>← Back to export</button>
        <span className="small muted">Print, then choose “Save as PDF”. On iPad: Share → Print → pinch out on the preview → Share → Save to Files.</span>
        <button type="button" className="btn btn-primary" onClick={() => window.print()}>Print / Save as PDF</button>
      </div>

      <section className="sheet cover r-body">
        <div className="r-cover-logo">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {logo ? <img src={logo} alt="Client logo" /> : "[CLIENT LOGO]"}
        </div>
        <div style={{ flex: 1, minHeight: "2.4in" }} />
        <div className="r-eyebrow">Assessment report · HLS-CAM method</div>
        <div className="r-h1" style={{ fontSize: 42, marginTop: 10 }}>Physical Security Risk Assessment</div>
        <div style={{ fontFamily: "var(--headfont)", fontSize: 22, marginTop: 14 }}>{m.company}</div>
        <div style={{ color: "var(--meta)", marginTop: 4 }}>{m.facility} · {m.address}</div>
        <div className="r-kv" style={{ marginTop: 36 }}>
          <div><span className="k">Security tier</span><span>{m.tier}</span></div>
          <div><span className="k">Assessment date</span><span>{m.date}</span></div>
          <div><span className="k">Report version</span><span>{m.version}</span></div>
          <div><span className="k">Classification</span><span>Internal Use Only – Not for Distribution</span></div>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 12, marginTop: 40 }}>
          <BrandMark accent={birch ? "#D97757" : "#1E3A5F"} />
          <div><div className="r-eyebrow" style={{ color: "var(--meta)" }}>Prepared by</div><div style={{ fontFamily: "var(--headfont)", fontSize: 17 }}>Airiska</div></div>
        </div>
      </section>

      <section className="sheet r-body">
        <div className="r-eyebrow">Contents</div>
        <div className="r-h1">Contents</div>
        <ol className="r-toc">
          {groups.map((g, i) => (
            <li key={g.name}><span className="n">{i + 1}</span><span><b style={{ fontWeight: 600 }}>{g.name}</b><br /><span style={{ color: "var(--meta)", fontSize: "9.5pt" }}>{g.secs.map((s) => s.title).join(" · ")}</span></span></li>
          ))}
          <li><span className="n">{groups.length + 1}</span><b style={{ fontWeight: 600 }}>Findings and Recommendations</b></li>
          <li><span className="n">A</span><span><b style={{ fontWeight: 600 }}>Appendix</b><br /><span style={{ color: "var(--meta)", fontSize: "9.5pt" }}>{m.appendix.map((s) => s.title).join(" · ")}</span></span></li>
        </ol>
        <Foot company={m.company} page="2" />
      </section>

      {groups.map((g, gi) => (
        <section key={g.name} className="sheet r-body">
          <div className="r-eyebrow">{String(gi + 1).padStart(2, "0")} — {g.name}</div>
          {g.secs.map((s) => {
            secNo++;
            return (
              <div key={s.id}>
                <h2 className="r-h2" style={secNo === 1 || s === g.secs[0] ? { marginTop: 4, fontSize: 26 } : undefined}>{s.title}</h2>
                {s.blocks.map((b, i) => <BlockView key={i} b={b} urls={urls} />)}
              </div>
            );
          })}
          <Foot company={m.company} page="" />
        </section>
      ))}

      <section className="sheet r-body">
        <div className="r-eyebrow">{String(groups.length + 1).padStart(2, "0")} — Results</div>
        <h2 className="r-h2" style={{ marginTop: 4, fontSize: 26 }}>Findings and Recommendations</h2>
        {m.findings.length === 0 ? <p className="r-text">No findings recorded.</p> : (
          <div className="r-table">
            <table>
              <thead><tr><th>#</th><th>Section</th><th>Classification</th><th>Finding (F) and Recommendation (R)</th></tr></thead>
              <tbody>
                {m.findings.map((f) => (
                  <tr key={f.n}>
                    <td>{f.n}</td><td>{f.section}</td><td><span className={`r-class ${f.classification}`}>{f.classification}</span></td>
                    <td><b>F.</b> {f.finding}<br /><b>R.</b> {f.recommendation}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <Foot company={m.company} page="" />
      </section>

      {m.appendix.map((s) => (
        <section key={s.id} className="sheet r-body">
          <div className="r-eyebrow">Appendix</div>
          <h2 className="r-h2" style={{ marginTop: 4, fontSize: 26 }}>{s.title}</h2>
          {s.blocks.map((b, i) => <BlockView key={i} b={b} urls={urls} />)}
          <Foot company={m.company} page="" />
        </section>
      ))}
    </div>
  );
}
