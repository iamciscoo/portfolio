import { describe, it, expect } from "vitest";
import {
  postSchema,
  slugFor,
  commentSchema,
  mediaPath,
} from "@/lib/blog/model";

const id = "c43ce09c-81f7-4185-aec6-94b80b5f932f";
const draft = {
  id,
  title: "A title",
  slug: slugFor("A title", id),
  category: "",
  description: "",
  tags: [],
  images: [],
  body: "",
  published_at: null,
};
describe("journal validation", () => {
  it("supports drafts and image-only publishing but requires alt text", () => {
    expect(postSchema.safeParse(draft).success).toBe(true);
    const post = { ...draft, published_at: new Date().toISOString() };
    expect(postSchema.safeParse(post).success).toBe(false);
    const image = { width: 400, height: 300, path: id + ".webp", alt: "" };
    expect(postSchema.safeParse({ ...post, images: [image] }).success).toBe(
      false,
    );
    expect(
      postSchema.safeParse({ ...post, images: [{ ...image, alt: "Sunset" }] })
        .success,
    ).toBe(true);
    expect(
      postSchema.safeParse({ ...post, body: "A short note." }).success,
    ).toBe(true);
  });
  it("restricts paths and generates stable links for multilingual titles", () => {
    expect(slugFor("Привет", id)).toBe("post-c43ce09c");
    expect(slugFor("À bientôt", id)).toBe("a-bientot-c43ce09c");
    expect(mediaPath.safeParse("../" + id + ".webp").success).toBe(false);
  });
  it("rejects links, filled honeypots and oversized replies", () => {
    const comment = { name: "Reader", message: "Great article", website: "" };
    expect(commentSchema.safeParse(comment).success).toBe(true);
    for (const entry of [
      { website: "spam" },
      { message: "www.example.com" },
      { message: "x".repeat(1501) },
      { name: "  " },
    ]) {
      expect(commentSchema.safeParse({ ...comment, ...entry }).success).toBe(
        false,
      );
    }
  });
});
