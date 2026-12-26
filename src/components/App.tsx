"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import type { Assessment, Photo } from "@/lib/types";
import { companyName, newAssessment } from "@/lib/types";
import * as db from "@/lib/db";
import { Home } from "./Home";
import { Workspace } from "./Workspace";
import { Findings } from "./Findings";
import { ExportView } from "./ExportView";
import { ReportView } from "./ReportView";
import { Worksheet } from "./Worksheet";
import { BrandMark } from "./Brand";
import { GuidePage, PageHelpButton } from "./Help";
import { SettingsView } from "./Settings";
import { BUILT_IN_FRAMEWORKS } from "@/lib/frameworks";
import { logoOf } from "@/lib/backupCheck";

// Hash routes: #/  ·  #/worksheet  ·  #/settings  ·  #/help/<guide>  ·  #/a/<id>/s/<section>  ·  #/a/<id>/findings[#id]  ·  #/a/<id>/export|report|worksheet
function parse(hash: string): { id?: string; view: string; arg?: string } {
  const parts = hash.replace(/^#\/?/, "").split("/").filter(Boolean);
  if (parts[0] === "a" && parts[1]) return { id: parts[1], view: parts[2] ?? "s", arg: parts[3] };
  if (parts[0] === "worksheet") return { id: undefined, view: "blank-worksheet", arg: undefined };
  if (parts[0] === "settings") return { id: undefined, view: "settings", arg: undefined };
  if (parts[0] === "help" && parts[1]) return { id: undefined, view: "help", arg: parts[1] };
  return { id: undefined, view: "home", arg: undefined };
}

export default function App() {
  const [route, setRoute] = useState(() => parse(typeof window === "undefined" ? "" : window.location.hash));
  const [list, setList] = useState<Assessment[]>([]);
  const [a, setA] = useState<Assessment | null>(null);
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [toast, setToast] = useState("");
  const [saved, setSaved] = useState<"saved" | "saving">("saved");
  const [ready, setReady] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pending = useRef<Assessment | null>(null);

  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const notify = useCallback((m: string) => {
    setToast(m);
    // A new message restarts the clock, so it isn't cleared early by the previous message's timer.
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(""), 3500);
  }, []);

  useEffect(() => {
    const on = () => { setRoute(parse(window.location.hash)); window.scrollTo(0, 0); };
    window.addEventListener("hashchange", on);
    on();
    db.listAssessments().then((l) => { setList(l); setReady(true); });
    if ("serviceWorker" in navigator && process.env.NODE_ENV === "production") navigator.serviceWorker.register("/sw.js").catch(() => {});
    if (navigator.storage?.persist) navigator.storage.persist().catch(() => {});
    return () => window.removeEventListener("hashchange", on);
  }, []);

  const flush = useCallback(async () => {
    if (timer.current) { clearTimeout(timer.current); timer.current = null; }
    if (pending.current) { const x = pending.current; pending.current = null; await db.saveAssessment(x); setSaved("saved"); }
  }, []);

  useEffect(() => {
    const onHide = () => { void flush(); };
    window.addEventListener("pagehide", onHide);
    document.addEventListener("visibilitychange", onHide);
    return () => { window.removeEventListener("pagehide", onHide); document.removeEventListener("visibilitychange", onHide); };
  }, [flush]);

  // Load the assessment for the current route.
  useEffect(() => {
    let cancel = false;
    (async () => {
      if (!route.id) { await flush(); setA(null); setPhotos([]); setList(await db.listAssessments()); return; }
      if (a?.id === route.id) return;
      await flush();
      const x = await db.getAssessment(route.id);
      if (cancel) return;
      if (!x) { notify("That assessment is not on this device."); window.location.hash = "#/"; return; }
      setA(x);
      setPhotos(await db.getPhotos(x.id));
    })();
    return () => { cancel = true; };
  }, [route.id, a?.id, flush, notify]);

  const update = useCallback((fn: (x: Assessment) => Assessment) => {
    setA((prev) => {
      if (!prev) return prev;
      const next = { ...fn(prev), updatedAt: Date.now() };
      pending.current = next;
      setSaved("saving");
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => { void flush(); }, 400);
      return next;
    });
  }, [flush]);

  const photoOps = {
    add: (p: Photo) => { setPhotos((ps) => [...ps, p]); void db.savePhoto(p); update((x) => x); },
    update: (p: Photo) => { setPhotos((ps) => ps.map((q) => (q.id === p.id ? p : q))); void db.savePhoto(p); update((x) => x); },
    remove: (id: string) => { setPhotos((ps) => ps.filter((q) => q.id !== id)); void db.deletePhoto(id); update((x) => x); },
  };

  const go = (r: string) => { if (a) window.location.hash = `#/a/${a.id}/${r}`; };

  if (!ready) return null;

  // Printable documents get their own full-screen view.
  if (route.view === "report" && a) return <ReportView a={a} photos={photos} style={a.reportStyle} back={() => go("export")} logo={logoOf(a)} />;
  if (route.view === "worksheet" && a) return <Worksheet a={a} back={() => go("export")} />;
  if (route.view === "blank-worksheet") return <Worksheet back={() => { window.location.hash = "#/"; }} />;
  if (route.view === "help" && route.arg) return <GuidePage id={route.arg} />;

  const tab = route.view === "findings" ? "findings" : route.view === "export" ? "export" : "s";
  return (
    <>
      <div className="banner no-print">
        <span>No sign-in · saved on this device only.</span>
        <span className="muted">{a ? (saved === "saving" ? "Saving…" : "All changes saved") : ""}</span>
      </div>
      <header className="topbar no-print">
        <a className="brand" href="#/">
          <b>Physical Security Risk Assessment</b>
          <span>Airiska</span>
        </a>
        <nav className="nav" aria-label="Primary">
          <a href="#/" aria-current={!a && route.view === "home" ? "page" : undefined}>Assessments</a>
          {a && <>
            <a href={`#/a/${a.id}/s/${route.view === "s" && route.arg ? route.arg : "facility"}`} aria-current={tab === "s" ? "page" : undefined}>Questions</a>
            <a href={`#/a/${a.id}/findings`} aria-current={tab === "findings" ? "page" : undefined}>Findings{a.findings.length ? ` (${a.findings.length})` : ""}</a>
            <a href={`#/a/${a.id}/export`} aria-current={tab === "export" ? "page" : undefined}>Export</a>
          </>}
          {!a && <a href="#/settings" aria-current={route.view === "settings" ? "page" : undefined}>Settings</a>}
        </nav>
        <div className="topbar-right">
          <PageHelpButton key={route.view} pageId={a ? (tab === "s" ? "questions" : tab) : route.view === "settings" ? "settings" : "assessments"} units={a?.units} />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {a && logoOf(a) && <img className="topbar-logo" src={logoOf(a)} alt="" />}
          {a && <span className="small muted" style={{ maxWidth: 220, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{companyName(a)}</span>}
          <span className="avatar" title="Airiska"><BrandMark size={22} /></span>
        </div>
      </header>

      {!a && route.view === "home" && (
        <Home list={list}
          onNew={async () => {
            const st = await db.getSettings();
            const fw = [...BUILT_IN_FRAMEWORKS, ...st.frameworks].find((f) => f.id === st.defaultFramework) ?? BUILT_IN_FRAMEWORKS[0];
            const x = newAssessment(st.units, fw);
            if (st.units === "metric") x.answers["facility.addressMode"] = "International";
            await db.saveAssessment(x); window.location.hash = `#/a/${x.id}/s/facility`;
          }}
          onOpen={(id) => { window.location.hash = `#/a/${id}/s/facility`; }}
          onDelete={async (id) => { await db.deleteAssessment(id); setList(await db.listAssessments()); notify("Assessment deleted."); }}
          onImport={async (f) => {
            try { const x = await db.importBackup(f); setList(await db.listAssessments()); notify(`Imported ${companyName(x)}.`); }
            catch (e) { notify((e as Error).message); }
          }} />
      )}

      {!a && route.view === "settings" && <SettingsView notify={notify} />}

      {a && tab === "s" && <Workspace a={a} photos={photos} sectionId={route.arg ?? "facility"} go={go} update={update} photoOps={photoOps} notify={notify} />}
      {a && tab === "findings" && <Findings a={a} update={update} go={go} focusId={route.arg} />}
      {a && tab === "export" && <ExportView a={a} photos={photos} update={update} go={go} notify={notify} />}

      {toast && <div className="toast" role="status">{toast}</div>}
    </>
  );
}
