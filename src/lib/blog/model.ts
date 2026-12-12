import { z } from "zod";

export const kinds = ["like", "👏", "🔥", "💡", "😂"] as const;
export type Kind = (typeof kinds)[number];
export const mediaPath = z.string().regex(/^[0-9a-f-]{36}\.webp$/);
export const photoSchema = z.object({
  path: mediaPath,
  alt: z.string().trim().max(180),
  width: z.int().positive().max(2000),
  height: z.int().positive().max(2000),
});
export type Photo = z.infer<typeof photoSchema>;
export const postSchema = z
  .object({
    id: z.uuid(),
    slug: z.string().regex(/^[a-z0-9-]{1,120}$/),
    title: z.string().trim().min(1).max(150),
    body: z.string().trim().max(60000),
    description: z.string().trim().max(200),
    category: z.string().trim().max(45),
    tags: z.array(z.string().trim().min(1).max(32)).max(10),
    published_at: z.iso.datetime({ offset: true }).nullable(),
    images: z.array(photoSchema).max(10),
    updated_at: z.iso.datetime({ offset: true }).optional(),
  })
  .refine(
    (p) =>
      !p.published_at ||
      (Boolean(p.body || p.images.length) && p.images.every((i) => i.alt)),
  );
export type Post = z.infer<typeof postSchema>;
export type Count = {
  kind: Kind | "comments";
  total: number;
  mine: boolean;
  post_id: string;
};
export type AboutPost = Pick<Post, "category" | "published_at"> & {
  minutes: number;
};
export type Entry = Post & AboutPost & { counts: Count[] };
export function readingTime(body: string) {
  return body ? Math.ceil(body.split(/\s+/).length / 220) : 0;
}
export type Comment = {
  id: string;
  name: string;
  message: string;
  created_at: string;
  likes?: number;
};
export const commentSchema = z.object({
  name: z.string().trim().min(1).max(50),
  message: z
    .string()
    .trim()
    .min(1)
    .max(1500)
    .refine((v) => !/(https?:\/\/|www\.)/i.test(v)),
  website: z.literal(""),
});
export const bucket = "portfolio-journal";
export function excerpt(body: string) {
  return body
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/[*#_>`]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}
export function slugFor(title: string, id: string) {
  const slug = title
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .slice(0, 95)
    .replace(/^-|-$/g, "");
  return (slug || "post") + "-" + id.slice(0, 8);
}
