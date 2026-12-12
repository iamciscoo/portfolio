import { cache } from "react";
import { database, reader } from "./server";
import { readingTime, type Comment, type Count, type Entry, type Post } from "./model";

export async function counts(ids: string[]) {
  if (!ids.length) return [];
  const { data, error } = await database().rpc("blog_counts", {
    ids,
    reader: await reader(),
  });
  if (error) throw Error("Cannot load engagement");
  return data as Count[];
}
const pageSize = 6;
export async function entries(cursor?: { date: string; id: string }) {
  let query = database()
    .from("blog_posts")
    .select("*")
    .order("published_at", { ascending: false })
    .order("id", { ascending: false })
    .limit(pageSize + 1);
  if (cursor)
    query = query.or(
      `published_at.lt.${cursor.date},and(published_at.eq.${cursor.date},id.lt.${cursor.id})`,
    );
  const { data, error } = await query;
  if (error) throw Error("Unable to load posts");
  const posts = data.slice(0, pageSize) as Post[];
  const stats = await counts(posts.map((p) => p.id));
  const items: Entry[] = posts.map((p) => ({
    ...p,
    counts: stats.filter((c) => c.post_id === p.id),
    minutes: readingTime(p.body),
    body: p.body.slice(0, 600),
  }));
  return { items, more: data.length > pageSize };
}
export const article = cache(async (slug: string) => {
  if (!/^[a-z0-9-]{1,120}$/.test(slug)) return null;
  const { data, error } = await database()
    .from("blog_posts")
    .select("*")
    .eq("slug", slug)
    .maybeSingle();
  if (error) throw Error("Cannot load article");
  return data as Post | null;
});
// Hearts live in a column the migration adds; until it runs, comments still render.
export async function comments(postId: string, offset = 0) {
  const query = (columns: string) =>
    database()
      .from("blog_comments")
      .select(columns)
      .eq("post_id", postId)
      .order("created_at", { ascending: false })
      .range(offset, offset + 19);
  const liked = await query("id,name,message,created_at,likes");
  if (!liked.error)
    return { items: liked.data as unknown as Comment[], hearts: true };
  const plain = await query("id,name,message,created_at");
  if (plain.error) throw Error("Cannot load comments");
  return { items: plain.data as unknown as Comment[], hearts: false };
}
