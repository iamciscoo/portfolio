import { database, editor } from "@/lib/blog/server";
import { bucket, mediaPath } from "@/lib/blog/model";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ file: string }> },
) {
  const path = mediaPath.safeParse((await params).file);
  if (!path.success) return new Response(null, { status: 404 });
  const preview = new URL(request.url).searchParams.has("preview");
  const db = preview ? await editor() : database();
  if (!db) return new Response(null, { status: 403 });
  const { data, error } = await db.storage.from(bucket).download(path.data);
  if (error || !data) return new Response(null, { status: 404 });
  return new Response(data, {
    headers: {
      "Content-Type": "image/webp",
      "Cache-Control": preview ? "private, no-store" : "public, max-age=60",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
