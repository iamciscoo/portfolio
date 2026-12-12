import { z } from "zod";
import { cookies } from "next/headers";
import { configured, database, network, sessionName } from "@/lib/blog/server";

const schema = z.object({
  target: z.uuid(),
  token: z.uuid(),
  event: z.enum(["view", "read", "share"]),
});
export async function POST(request: Request) {
  if (
    request.headers.get("sec-fetch-site") !== "same-origin" ||
    request.headers.get("content-type") !== "application/json" ||
    Number(request.headers.get("content-length") ?? Infinity) > 512
  )
    return new Response(null, { status: 400 });
  if (!configured() || (await cookies()).has(sessionName))
    return new Response(null, { status: 204 });
  const result = schema.safeParse(await request.json().catch(() => null));
  if (!result.success) return new Response(null, { status: 400 });
  const { data, error } = await database().rpc("blog_track", {
    secret: process.env.BLOG_SECRET,
    network: await network(),
    ...result.data,
  });
  return new Response(null, { status: error ? 503 : data ? 204 : 202 });
}
