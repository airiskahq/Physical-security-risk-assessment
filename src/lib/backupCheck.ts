// Checks for backup files before anything is written to this device.
// A backup can come from anywhere, so nothing in it is trusted until it passes these checks.
import type { Assessment, ReportStyle } from "./types";

export const MAX_BACKUP_BYTES = 400 * 1024 * 1024;  // whole .psra.json file
export const MAX_BACKUP_PHOTOS = 500;
export const MAX_PHOTO_BYTES = 20 * 1024 * 1024;   // one decoded photo (same as camera uploads)
export const MAX_LOGO_CHARS = 3 * 1024 * 1024;     // logo data URL length

const LOGO_PREFIX = "data:image/png;base64,";
const ID_RE = /^[A-Za-z0-9-]{1,100}$/;              // crypto.randomUUID, or the app's fallback id
const B64_RE = /^[A-Za-z0-9+/]*={0,2}$/;
const STYLES: ReportStyle[] = ["birchline", "neutral"];

export class BackupError extends Error {}

const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === "object" && !Array.isArray(v);
const isNum = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);

/** A client logo is shown only if it is a PNG data URL of a sane size. Anything else is treated as no logo. */
export function safeLogo(v: unknown): string | undefined {
  return typeof v === "string" && v.startsWith(LOGO_PREFIX) && v.length <= MAX_LOGO_CHARS && B64_RE.test(v.slice(LOGO_PREFIX.length)) ? v : undefined;
}
export const logoOf = (a: Assessment) => safeLogo(a.answers["report.logo"]);

export const isSafeId = (v: unknown): v is string => typeof v === "string" && ID_RE.test(v);

/** Approximate decoded size of a base64 string, without decoding it. */
export const b64Bytes = (s: string) => Math.floor((s.length * 3) / 4);

/** Shape checks that must pass before migrate() runs (migrate expects these to exist). */
export function checkAssessmentShape(a: unknown): asserts a is Assessment {
  if (!isObj(a)) throw new BackupError("The backup file has no assessment in it.");
  if (!isSafeId(a.id)) throw new BackupError("The backup file has an invalid assessment id.");
  if (!isNum(a.createdAt) || !isNum(a.updatedAt)) throw new BackupError("The backup file has invalid dates.");
  if (!isObj(a.answers)) throw new BackupError("The backup file's answers are not readable.");
  if (!Array.isArray(a.findings) || !a.findings.every(isObj)) throw new BackupError("The backup file's findings are not readable.");
  if (!isObj(a.tcoa)) throw new BackupError("The backup file's threat assessment is not readable.");
  if (!Array.isArray(a.sides) || !a.sides.every(isObj)) throw new BackupError("The backup file's building sides are not readable.");
  if (a.schemaVersion !== undefined && !isNum(a.schemaVersion)) throw new BackupError("The backup file has an invalid version.");
  if (a.framework !== undefined && !isObj(a.framework)) throw new BackupError("The backup file's tier framework is not readable.");
}

/** Cleans fields after migrate(): drops values the app never writes, so nothing unexpected is stored. */
export function normalizeAssessment(a: Assessment): Assessment {
  checkAssessmentShape(a);
  const t = a.tcoa as unknown as Record<string, unknown>;
  const tcoaOk = Array.isArray(t.groups) && Array.isArray(t.methods) && isObj(t.grid) && isObj(t.criticality);
  if (!tcoaOk) throw new BackupError("The backup file's threat assessment is not readable.");
  const answers = { ...a.answers };
  if ("report.logo" in answers && !safeLogo(answers["report.logo"])) delete answers["report.logo"];
  // Rebuild the record from the fields the app knows, so stray fields in the file are not stored.
  return {
    id: a.id,
    createdAt: a.createdAt,
    updatedAt: a.updatedAt,
    version: typeof a.version === "string" ? a.version.slice(0, 40) : "1.0",
    schemaVersion: a.schemaVersion,
    units: a.units === "metric" ? "metric" : a.units === "imperial" ? "imperial" : undefined,
    framework: a.framework,
    reportStyle: STYLES.includes(a.reportStyle) ? a.reportStyle : "birchline",
    sides: a.sides,
    answers,
    findings: a.findings,
    tcoa: a.tcoa,
  };
}

export interface BackupPhotoIn { id: string; ref: string; caption: string; createdAt: number; data: string; type: string }

/** Checks the list of photos in a backup. Photo bytes are checked again when they are re-encoded. */
export function checkPhotos(v: unknown): BackupPhotoIn[] {
  if (v === undefined) return [];
  if (!Array.isArray(v)) throw new BackupError("The backup file's photos are not readable.");
  if (v.length > MAX_BACKUP_PHOTOS) throw new BackupError(`The backup file has more than ${MAX_BACKUP_PHOTOS} photos.`);
  return v.map((p, i) => {
    const n = i + 1;
    if (!isObj(p)) throw new BackupError(`Photo ${n} in the backup file is not readable.`);
    if (!isSafeId(p.id)) throw new BackupError(`Photo ${n} in the backup file has an invalid id.`);
    if (typeof p.ref !== "string" || p.ref.length > 200) throw new BackupError(`Photo ${n} in the backup file is not linked to a question.`);
    if (typeof p.data !== "string" || !p.data || !B64_RE.test(p.data)) throw new BackupError(`Photo ${n} in the backup file is damaged.`);
    if (b64Bytes(p.data) > MAX_PHOTO_BYTES) throw new BackupError(`Photo ${n} in the backup file is over 20 MB.`);
    return {
      id: p.id,
      ref: p.ref,
      caption: typeof p.caption === "string" ? p.caption.slice(0, 2000) : "",
      createdAt: isNum(p.createdAt) ? p.createdAt : Date.now(),
      data: p.data,
      // Only used as a decoding hint; the photo is re-encoded as JPEG on import.
      type: typeof p.type === "string" && /^image\/(jpeg|png|webp|heic|heif|gif)$/i.test(p.type) ? p.type : "image/jpeg",
    };
  });
}
