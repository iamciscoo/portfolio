"use server";
import { z } from "zod";
import { entries, counts } from "./read";
import { database, reader, submit } from "./server";
import { commentSchema, kinds, type Comment, type Kind } from "./model";

export async function loadMore(date: string, id: string) {
  return entries({
    date: z.iso.datetime({ offset: true }).parse(date),
    id: z.uuid().parse(id),
  });
}
export async function reactToPost(id: string, kind: Kind, active: boolean) {
  const fields = {
    target: z.uuid().parse(id),
    reaction: z.enum(kinds).parse(kind),
    reader: await reader(true),
  };
  const result = await submit(
    z.boolean().parse(active) ? "add" : "remove",
    fields,
  );
  return { result, counts: result === "ok" ? await counts([id]) : [] };
}
export async function reply(id: string, form: FormData) {
  const parsed = commentSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return "invalid";
  return submit("comment", {
    target: z.uuid().parse(id),
    author: parsed.data.name,
    content: parsed.data.message,
  });
}
export async function discussion(id: string, offset: number) {
  const start = z.int().nonnegative().max(1000000).parse(offset);
  const { data, error } = await database()
    .from("blog_comments")
    .select("id,name,message,created_at")
    .eq("post_id", z.uuid().parse(id))
    .order("created_at", { ascending: false })
    .range(start, start + 19);
  if (error) throw Error("Cannot load comments");
  return data as Comment[];
}
