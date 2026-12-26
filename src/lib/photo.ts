"use client";

// Resize to 1600 px on the long edge, JPEG quality 0.8 (about 300–500 KB).
// Drawing to a canvas also drops EXIF data, including GPS.
export async function resizeImage(file: Blob): Promise<{ blob: Blob; width: number; height: number }> {
  const bmp = await createImageBitmap(file);
  const scale = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
  const w = Math.round(bmp.width * scale);
  const h = Math.round(bmp.height * scale);
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  canvas.getContext("2d")!.drawImage(bmp, 0, 0, w, h);
  bmp.close?.();
  const blob = await new Promise<Blob>((res, rej) =>
    canvas.toBlob((b) => (b ? res(b) : rej(new Error("Could not read that image."))), "image/jpeg", 0.8),
  );
  return { blob, width: w, height: h };
}

export const MAX_UPLOAD_BYTES = 20 * 1024 * 1024;

// Client logo: PNG, 600 px on the long edge, kept as a data URL with the assessment.
export async function logoDataUrl(file: File): Promise<string> {
  if (file.size > MAX_UPLOAD_BYTES) throw new Error("That logo is over 20 MB.");
  const bmp = await createImageBitmap(file);
  const scale = Math.min(1, 600 / Math.max(bmp.width, bmp.height));
  const c = document.createElement("canvas");
  c.width = Math.round(bmp.width * scale);
  c.height = Math.round(bmp.height * scale);
  c.getContext("2d")!.drawImage(bmp, 0, 0, c.width, c.height);
  return c.toDataURL("image/png");
}
