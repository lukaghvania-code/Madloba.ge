import "server-only";
import { newId } from "@/lib/db";
import { run } from "@/lib/db";
import { MAX_IMAGE_BYTES } from "@/lib/constants";

const SIGNATURES: { mime: string; test: (b: Uint8Array) => boolean }[] = [
  { mime: "image/jpeg", test: (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff },
  {
    mime: "image/png",
    test: (b) => b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47,
  },
  { mime: "image/gif", test: (b) => b[0] === 0x47 && b[1] === 0x49 && b[2] === 0x46 },
  {
    mime: "image/webp",
    test: (b) =>
      b[0] === 0x52 &&
      b[1] === 0x49 &&
      b[2] === 0x46 &&
      b[3] === 0x46 &&
      b[8] === 0x57 &&
      b[9] === 0x45 &&
      b[10] === 0x42 &&
      b[11] === 0x50,
  },
];

export type UploadResult =
  | { ok: true; imageId: string; mime: string }
  | { ok: false; error: "invalid_type" | "too_large" | "empty" };

/**
 * Validates an uploaded image by size and magic bytes (never by the declared
 * MIME type alone) and stores it in the images table.
 */
export async function storeImage(file: File | null): Promise<UploadResult> {
  if (!file || typeof file === "string") return { ok: false, error: "empty" };
  if (file.size === 0) return { ok: false, error: "empty" };
  if (file.size > MAX_IMAGE_BYTES) return { ok: false, error: "too_large" };

  const buffer = new Uint8Array(await file.arrayBuffer());
  const signature = SIGNATURES.find((entry) => entry.test(buffer));
  if (!signature) return { ok: false, error: "invalid_type" };

  const imageId = newId();
  run(
    `INSERT INTO images (id, mime, data, size, created_at) VALUES (?, ?, ?, ?, ?)`,
    imageId,
    signature.mime,
    buffer,
    buffer.length,
    new Date().toISOString(),
  );
  return { ok: true, imageId, mime: signature.mime };
}

export function filesFrom(formData: FormData, name: string): File[] {
  return formData
    .getAll(name)
    .filter((value): value is File => typeof value !== "string" && value.size > 0);
}
