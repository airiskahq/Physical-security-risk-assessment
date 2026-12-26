"use client";
import { openDB, type IDBPDatabase } from "idb";
import type { Assessment, Photo } from "./types";
import { uid } from "./types";
import { resizeImage } from "./photo";
import { BackupError, MAX_BACKUP_BYTES, checkAssessmentShape, checkPhotos, normalizeAssessment } from "./backupCheck";
import { migrate, OLD_ENTERPRISE_ID } from "./migrate";
import type { UnitSystem } from "./units";
import type { TierFramework } from "./frameworks";

// Everything is stored on this device (IndexedDB). Nothing is sent anywhere.
let dbp: Promise<IDBPDatabase> | null = null;
function db() {
  if (!dbp) {
    dbp = openDB("psra", 2, {
      upgrade(d, oldVersion) {
        if (oldVersion < 1) {
          d.createObjectStore("assessments", { keyPath: "id" });
          const p = d.createObjectStore("photos", { keyPath: "id" });
          p.createIndex("byAssessment", "assessmentId");
        }
        if (oldVersion < 2) d.createObjectStore("settings");
      },
    });
  }
  return dbp;
}

export async function listAssessments(): Promise<Assessment[]> {
  const all = ((await (await db()).getAll("assessments")) as Assessment[]).map(migrate);
  return all.sort((a, b) => b.updatedAt - a.updatedAt);
}
export async function getAssessment(id: string) {
  const a = (await (await db()).get("assessments", id)) as Assessment | undefined;
  if (!a) return undefined;
  const m = migrate(a);
  if (m !== a) await saveAssessment(m);
  return m;
}
export async function saveAssessment(a: Assessment) {
  await (await db()).put("assessments", a);
}
export async function deleteAssessment(id: string) {
  const d = await db();
  const tx = d.transaction(["assessments", "photos"], "readwrite");
  await tx.objectStore("assessments").delete(id);
  const idx = tx.objectStore("photos").index("byAssessment");
  for (const key of await idx.getAllKeys(id)) await tx.objectStore("photos").delete(key);
  await tx.done;
}

export async function getPhotos(assessmentId: string): Promise<Photo[]> {
  const all = (await (await db()).getAllFromIndex("photos", "byAssessment", assessmentId)) as Photo[];
  return all.sort((a, b) => a.createdAt - b.createdAt);
}
export async function savePhoto(p: Photo) {
  await (await db()).put("photos", p);
}
export async function deletePhoto(id: string) {
  await (await db()).delete("photos", id);
}

// ---- Backup file: one JSON file with answers and photos (base64) ----
interface BackupFile {
  format: "psra-backup";
  version: 1;
  exportedAt: string;
  assessment: Assessment;
  photos: (Omit<Photo, "blob"> & { data: string; type: string })[];
}

const toB64 = (b: Blob) => new Promise<string>((res, rej) => {
  const r = new FileReader();
  r.onload = () => res(String(r.result).split(",")[1] ?? "");
  r.onerror = () => rej(r.error);
  r.readAsDataURL(b);
});
const fromB64 = (data: string, type: string) => {
  const bin = atob(data);
  const arr = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
  return new Blob([arr], { type });
};

export async function exportBackup(a: Assessment): Promise<Blob> {
  const photos = await getPhotos(a.id);
  const file: BackupFile = {
    format: "psra-backup", version: 1, exportedAt: new Date().toISOString(), assessment: a,
    photos: await Promise.all(photos.map(async ({ blob, ...rest }) => ({ ...rest, data: await toB64(blob), type: blob.type || "image/jpeg" }))),
  };
  return new Blob([JSON.stringify(file)], { type: "application/json" });
}

export async function importBackup(file: File): Promise<Assessment> {
  // 1. Size first, before the file is read into memory.
  if (file.size > MAX_BACKUP_BYTES) throw new BackupError("This backup file is over 400 MB, too large to import.");
  let parsed: Partial<BackupFile>;
  try { parsed = JSON.parse(await file.text()); }
  catch { throw new BackupError("This is not an assessment backup file."); }
  if (parsed?.format !== "psra-backup") throw new BackupError("This is not an assessment backup file.");

  // 2. Shape and content checks. Nothing is written until everything below has passed.
  checkAssessmentShape(parsed.assessment);
  const incoming = checkPhotos(parsed.photos);
  const assessment = normalizeAssessment(migrate(parsed.assessment));
  const existing = await getAssessment(assessment.id);
  if (existing && existing.updatedAt > assessment.updatedAt) {
    throw new BackupError("This device already has a newer copy of this assessment.");
  }

  // 3. Re-encode every photo the same way camera photos are, and bind it to this assessment.
  //    A photo id already used by another assessment on this device gets a new id.
  const d = await db();
  const seen = new Set<string>();
  const photos: Photo[] = [];
  for (const [i, p] of incoming.entries()) {
    let img: Awaited<ReturnType<typeof resizeImage>>;
    try { img = await resizeImage(fromB64(p.data, p.type)); }
    catch { throw new BackupError(`Photo ${i + 1} in the backup file is not a readable image.`); }
    const other = (await d.get("photos", p.id)) as Photo | undefined;
    const id = seen.has(p.id) || (other && other.assessmentId !== assessment.id) ? uid() : p.id;
    seen.add(id);
    photos.push({ id, assessmentId: assessment.id, ref: p.ref, caption: p.caption, createdAt: p.createdAt, blob: img.blob, width: img.width, height: img.height });
  }

  // 4. Replace the old copy and write the new one in one transaction: if anything fails, the old copy stays.
  const tx = d.transaction(["assessments", "photos"], "readwrite");
  const store = tx.objectStore("photos");
  const writes: Promise<unknown>[] = [];
  for (const key of await store.index("byAssessment").getAllKeys(assessment.id)) writes.push(store.delete(key));
  writes.push(tx.objectStore("assessments").put(assessment));
  for (const p of photos) writes.push(store.put(p));
  await Promise.all([...writes, tx.done]);
  return assessment;
}

// ---- Settings (this device) ----
export interface Settings { units: UnitSystem; frameworks: TierFramework[]; defaultFramework: string }
const DEFAULT_SETTINGS: Settings = { units: "imperial", frameworks: [], defaultFramework: "enterprise" };

export async function getSettings(): Promise<Settings> {
  const s = (await (await db()).get("settings", "app")) as Partial<Settings> | undefined;
  const merged = { ...DEFAULT_SETTINGS, ...(s ?? {}) };
  if (merged.defaultFramework === OLD_ENTERPRISE_ID) merged.defaultFramework = "enterprise";
  return merged;
}
export async function saveSettings(s: Settings) {
  await (await db()).put("settings", s, "app");
}
