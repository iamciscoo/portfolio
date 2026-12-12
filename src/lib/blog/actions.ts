"use server";
import { z } from "zod";
import { comments, counts, entries } from "./read";
import { reader, submit, submitHeart } from "./server";
import { commentSchema, kinds, type Kind } from "./model";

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
  return comments(z.uuid().parse(id), start);
}
export async function heart(id: string) {
  return submitHeart(z.uuid().parse(id));
}
