import { get } from "@/lib/db";

const ALLOWED = new Set(["image/jpeg", "image/png", "image/webp", "image/gif", "image/svg+xml"]);

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  if (!/^[A-Za-z0-9_-]{1,64}$/.test(id)) {
    return new Response("Not found", { status: 404 });
  }
  const row = get<{ mime: string; data: Uint8Array }>(
    `SELECT mime, data FROM images WHERE id = ?`,
    id,
  );
  if (!row || !ALLOWED.has(row.mime)) {
    return new Response("Not found", { status: 404 });
  }
  const body = new Uint8Array(row.data);
  return new Response(body, {
    headers: {
      "Content-Type": row.mime,
      "Content-Length": String(body.length),
      "Cache-Control": "public, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
