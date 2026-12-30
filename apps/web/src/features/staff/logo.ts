// Shrinks a picture to a small JPEG data URL so both logos fit in one request (visits.md 16). Runs in the browser:
// the original never leaves the doctor's device. JPEG has no transparency, so the picture is laid on white paper.
import { MAX_LOGO_CHARS } from "@pedo/shared";

/** Longest side in pixels, then quality: tried in order until the result is small enough. About 3 cm at 300 dpi. */
const TRIES = [
  [360, 0.9],
  [360, 0.75],
  [280, 0.75],
  [200, 0.7],
] as const;

async function load(file: File): Promise<HTMLImageElement> {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    return img;
  } finally {
    URL.revokeObjectURL(url);
  }
}

function drawn(img: HTMLImageElement, side: number, quality: number): string | null {
  const width = img.naturalWidth || side;
  const height = img.naturalHeight || side;
  const scale = Math.min(1, side / Math.max(width, height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(width * scale));
  canvas.height = Math.max(1, Math.round(height * scale));
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  ctx.fillStyle = "white";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/jpeg", quality);
}

/** The small picture, or null when the file is not a picture the browser can read. */
export async function logoOf(file: File): Promise<string | null> {
  try {
    const img = await load(file);
    for (const [side, quality] of TRIES) {
      const url = drawn(img, side, quality);
      if (url && url.length <= MAX_LOGO_CHARS) return url;
    }
    return null;
  } catch {
    return null;
  }
}
