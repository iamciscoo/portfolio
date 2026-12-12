import "server-only";
import { createClient } from "@supabase/supabase-js";
import { cookies, headers } from "next/headers";
import { createHmac, randomUUID } from "node:crypto";

export function configured() {
  return Boolean(
    process.env.SUPABASE_URL &&
    process.env.SUPABASE_PUBLISHABLE_KEY &&
    (process.env.BLOG_SECRET?.length ?? 0) >= 32,
  );
}
export function database(token?: string) {
  if (!configured()) throw Error("Blog configuration missing");
  const url = process.env.SUPABASE_URL!;
  const address =
    process.env.IN_DOCKER === "1" && url === "http://127.0.0.1:55421"
      ? "http://host.docker.internal:55421"
      : url;
  return createClient(address, process.env.SUPABASE_PUBLISHABLE_KEY!, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
    global: {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      fetch: (url, init) => fetch(url, { ...init, cache: "no-store" }),
    },
  });
}
export const sessionName = "cisco-editor";
export async function editor() {
  const token = (await cookies()).get(sessionName)?.value;
  if (!token || !configured()) return null;
  const db = database(token);
  const {
    data: { user },
  } = await db.auth.getUser(token);
  if (!user || !(await db.rpc("blog_owner")).data) return null;
  return db;
}
export async function requireEditor() {
  const db = await editor();
  if (!db) throw Error("Sign in again");
  return db;
}
export function cookieOptions(maxAge: number) {
  return {
    httpOnly: true,
    secure:
      !!process.env.VERCEL ||
      process.env.PORTFOLIO_ORIGIN?.startsWith("https://") === true,
    sameSite: "lax" as const,
    path: "/",
    maxAge,
  };
}
function hash(value: string) {
  return createHmac("sha256", process.env.BLOG_SECRET!)
    .update(value)
    .digest("hex");
}
export async function reader(create = false) {
  const jar = await cookies();
  let id = jar.get("cisco-reader")?.value;
  if (!id && create) {
    id = randomUUID();
    jar.set("cisco-reader", id, cookieOptions(31536000));
  }
  return id ? hash("reader:" + id) : null;
}
export async function network() {
  const h = await headers();
  const ip = process.env.VERCEL
    ? (h.get("x-vercel-forwarded-for")?.split(",")[0] ?? h.get("x-real-ip"))
    : "local";
  return hash("network:" + ip);
}
export async function submit(
  action: "add" | "remove" | "comment" | "login",
  fields: Record<string, string | null> = {},
) {
  const { data, error } = await database().rpc("blog_submit", {
    secret: process.env.BLOG_SECRET,
    network: await network(),
    action,
    ...fields,
  });
  return error ? "failed" : (data as string);
}
// Needs 20261212120000_comment_hearts.sql; callers only render hearts when it exists.
export async function submitHeart(comment: string) {
  const { data, error } = await database().rpc("blog_comment_heart", {
    secret: process.env.BLOG_SECRET,
    network: await network(),
    comment,
  });
  return error ? "failed" : (data as string);
}
