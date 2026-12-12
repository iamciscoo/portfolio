"use server";
import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import sharp from "sharp";
import { randomUUID } from "node:crypto";
import {
  database,
  submit,
  requireEditor,
  cookieOptions,
  sessionName,
} from "./server";
import { postSchema, bucket, mediaPath, type Post } from "./model";

export async function login(_: string, form: FormData) {
  const email = z.email().safeParse(form.get("email"));
  const password = z.string().min(1).max(256).safeParse(form.get("password"));
  if (!email.success || !password.success)
    return "Enter your email and password.";
  if ((await submit("login")) !== "ok")
    return "Sign-in unavailable. Try again in ten minutes.";
  const db = database();
  const { data, error } = await db.auth.signInWithPassword({
    email: email.data,
    password: password.data,
  });
  if (error || !data.session || !(await db.rpc("blog_owner")).data)
    return "Unable to sign in with those details.";
  (await cookies()).set(
    sessionName,
    data.session.access_token,
    cookieOptions(data.session.expires_in),
  );
  return "";
}
export async function logout() {
  const jar = await cookies();
  const token = jar.get(sessionName)?.value;
  jar.delete(sessionName);
  if (token) await database().auth.admin.signOut(token, "local");
}
function refresh() {
  revalidatePath("/[locale]/admin", "page");
  revalidatePath("/[locale]/blog", "layout");
}
export async function save(input: Post) {
  const db = await requireEditor();
  const parsed = postSchema.safeParse(input);
  if (!parsed.success)
    return {
      error: "Check title, tags and content. Published photos need alt text.",
    };
  const { updated_at, ...post } = parsed.data;
  const checks = await Promise.all(
    post.images.map((photo) => db.storage.from(bucket).exists(photo.path)),
  );
  if (checks.some((check) => !check.data))
    return { error: "An image is missing. Remove it or upload it again." };
  const posts = db.from("blog_posts");
  const query = updated_at
    ? posts
        .update({ ...post, updated_at: new Date().toISOString() })
        .eq("id", post.id)
        .eq("updated_at", updated_at)
    : posts.insert(post);
  const { data, error } = await query.select().maybeSingle();
  if (error || !data)
    return {
      error:
        "Could not save. Check for changes in another tab before retrying.",
    };
  refresh();
  return { post: data as Post };
}
export async function moderate(
  action: "approve" | "hide" | "delete" | "reaction" | "post",
  id: string,
) {
  const db = await requireEditor();
  z.uuid().parse(id);
  const operation = z
    .enum(["approve", "hide", "delete", "reaction", "post"])
    .parse(action);
  const query =
    operation === "approve" || operation === "hide"
      ? db.from("blog_comments").update({ approved: operation === "approve" })
      : db
          .from(
            operation === "post"
              ? "blog_posts"
              : operation === "reaction"
                ? "blog_reactions"
                : "blog_comments",
          )
          .delete();
  const { error } = await query.eq("id", id).select("id").single();
  if (error) return false;
  refresh();
  return true;
}
export async function upload(form: FormData) {
  const db = await requireEditor();
  const file = form.get("image");
  if (!(file instanceof File) || file.size > 3500000) return null;
  try {
    const source = sharp(Buffer.from(await file.arrayBuffer()), {
      limitInputPixels: 32000000,
    });
    const meta = await source.metadata();
    if (!["png", "jpeg", "webp"].includes(meta.format) || (meta.pages ?? 1) > 1)
      return null;
    const { data, info } = await source
      .rotate()
      .resize(2000, 2000, { fit: "inside", withoutEnlargement: true })
      .webp({ quality: 84 })
      .toBuffer({ resolveWithObject: true });
    const path = randomUUID() + ".webp";
    const { error } = await db.storage
      .from(bucket)
      .upload(path, data, { contentType: "image/webp" });
    if (error) return null;
    return { path, width: info.width, height: info.height, alt: "" };
  } catch {
    return null;
  }
}
export async function deleteMedia(input: string) {
  const db = await requireEditor();
  const path = mediaPath.parse(input);
  const { count, error } = await db
    .from("blog_posts")
    .select("id", { count: "exact", head: true })
    .contains("images", JSON.stringify([{ path }]));
  if (error || count !== 0) return false;
  const result = await db.storage.from(bucket).remove([path]);
  if (result.error) return false;
  refresh();
  return true;
}
