"use client";
import { openDB, type IDBPDatabase } from "idb";
import type { Assessment, Photo } from "./types";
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
  const parsed = JSON.parse(await file.text()) as BackupFile;
  if (parsed?.format !== "psra-backup" || !parsed.assessment?.id) throw new Error("This is not an assessment backup file.");
  const existing = await getAssessment(parsed.assessment.id);
  if (existing && existing.updatedAt > parsed.assessment.updatedAt) {
    throw new Error("This device already has a newer copy of this assessment.");
  }
  if (existing) await deleteAssessment(existing.id);
  parsed.assessment = migrate(parsed.assessment);
  await saveAssessment(parsed.assessment);
  for (const { data, type, ...rest } of parsed.photos) await savePhoto({ ...rest, blob: fromB64(data, type) });
  return parsed.assessment;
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
