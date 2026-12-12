"use client";
import { useRef, useState, useTransition } from "react";
import Image from "next/image";
import * as DropdownMenu from "@radix-ui/react-dropdown-menu";
import { MoreHorizontal } from "lucide-react";
import { useRouter } from "next/navigation";
import { useLocale } from "next-intl";
import { Link } from "@/i18n/navigation";
import { save, upload } from "@/lib/blog/admin";
import { slugFor, type Photo, type Post } from "@/lib/blog/model";
import { Prose } from "./prose";
import { Schedule } from "./schedule";

function localTime(value?: string | null) {
  if (!value) return "";
  const date = new Date(value);
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 16);
}
export function Editor({ initial }: { initial?: Post }) {
  const [post, setPost] = useState(initial),
    [body, setBody] = useState(initial?.body ?? "");
  const [images, setImages] = useState<Photo[]>(initial?.images ?? []);
  const [notice, setNotice] = useState(""),
    [preview, setPreview] = useState(false);
  const [pending, start] = useTransition();
  const area = useRef<HTMLTextAreaElement>(null);
  const form = useRef<HTMLFormElement>(null);
  const router = useRouter(),
    locale = useLocale();
  const scheduled =
    post?.published_at && new Date(post.published_at) > new Date()
      ? post.published_at
      : null;
  function format(before: string, after = "") {
    const el = area.current;
    if (!el) return;
    const { selectionStart: a, selectionEnd: b } = el;
    el.setRangeText(
      before + (body.slice(a, b) || "text") + after,
      a,
      b,
      "select",
    );
    setBody(el.value);
    el.focus();
    el.setSelectionRange(a + before.length, el.selectionEnd - after.length);
  }
  function attach(file: File) {
    if (file.size > 3500000) {
      setNotice("Choose a JPEG, PNG or WebP under 3.5 MB.");
      return;
    }
    const data = new FormData();
    data.append("image", file);
    setNotice("Uploading…");
    start(async () => {
      try {
        const photo = await upload(data);
        if (photo) {
          setImages((old) => [...old, photo]);
          setNotice("Image uploaded. Add alt text, then save.");
          return;
        }
      } catch {}
      setNotice("Upload failed. Check your session and file format.");
    });
  }
  function submit(form: FormData, mode: string) {
    const date = String(form.get("schedule") || "");
    if (mode === "schedule" && (!date || new Date(date) <= new Date())) {
      setNotice("Choose a future date and time.");
      return;
    }
    if (
      post?.published_at &&
      mode !== "publish" &&
      !confirm("Take this post offline until it is published again?")
    )
      return;
    const id = post?.id ?? crypto.randomUUID();
    const title = String(form.get("title"));
    const updated: Post = {
      id,
      title,
      body,
      images,
      slug: post?.slug ?? slugFor(title, id),
      category: String(form.get("category")),
      tags: String(form.get("tags"))
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
      description: String(form.get("description")),
      updated_at: post?.updated_at,
      published_at:
        mode === "draft"
          ? null
          : mode === "schedule"
            ? new Date(date).toISOString()
            : post?.published_at && new Date(post.published_at) <= new Date()
              ? post.published_at
              : new Date().toISOString(),
    };
    setNotice("Saving…");
    start(async () => {
      try {
        const result = await save(updated);
        if (result.post) {
          setPost(result.post);
          setNotice(
            mode === "draft"
              ? "Draft saved"
              : mode === "schedule"
                ? "Scheduled"
                : "Published",
          );
          if (!post)
            router.replace(`/${locale}/admin?edit=${id}`, { scroll: false });
        } else setNotice(result.error);
      } catch {
        setNotice("Could not save. Sign in again in another tab, then retry.");
      }
    });
  }
  return (
    <form
      ref={form}
      className="post-editor"
      onSubmit={(event) => {
        event.preventDefault();
        const mode =
          ((event.nativeEvent as SubmitEvent).submitter as HTMLButtonElement)
            ?.value || "draft";
        submit(new FormData(event.currentTarget), mode);
      }}
    >
      <fieldset disabled={pending}>
        <label>
          Title
          <input
            required
            name="title"
            defaultValue={initial?.title}
            maxLength={150}
          />
        </label>
        <div className="editor-toolbar">
          {!preview && (
            <>
              <button type="button" onClick={() => format("**", "**")}>
                <b>Bold</b>
              </button>
              <button type="button" onClick={() => format("*", "*")}>
                <i>Italic</i>
              </button>
              <button type="button" onClick={() => format("\n## ")}>
                Heading
              </button>
              <button type="button" onClick={() => format("\n> ")}>
                Quote
              </button>
              <button type="button" onClick={() => format("[", "](https://)")}>
                Link
              </button>
            </>
          )}
          <button type="button" onClick={() => setPreview(!preview)}>
            {preview ? "Edit text" : "Preview text"}
          </button>
        </div>
        {preview ? (
          <Prose body={body} />
        ) : (
          <textarea
            ref={area}
            aria-label="Post text"
            placeholder="Write in Markdown, or publish a photo on its own."
            rows={10}
            maxLength={60000}
            value={body}
            onChange={(e) => setBody(e.target.value)}
          />
        )}
        <div className="editor-fields">
          <label>
            Category
            <input
              name="category"
              maxLength={45}
              defaultValue={initial?.category}
            />
          </label>
          <label>
            Tags, separated by commas
            <input name="tags" defaultValue={initial?.tags.join(", ")} />
          </label>
        </div>
        <label>
          Search and social description
          <textarea
            name="description"
            rows={2}
            defaultValue={initial?.description}
            maxLength={200}
          />
        </label>
        {images.map((photo, i) => (
          <div key={photo.path} className="editor-photo">
            <Image
              unoptimized
              src={`/media/${photo.path}?preview=1`}
              alt={photo.alt}
              width={100}
              height={80}
            />
            <label>
              Alt text {i + 1}
              <input
                value={photo.alt}
                maxLength={180}
                onChange={(e) =>
                  setImages(
                    images.map((p) =>
                      p === photo ? { ...p, alt: e.target.value } : p,
                    ),
                  )
                }
              />
            </label>
            {i > 0 && (
              <button
                type="button"
                onClick={() =>
                  setImages([photo, ...images.filter((p) => p !== photo)])
                }
              >
                Make cover
              </button>
            )}
            <button
              type="button"
              onClick={() => setImages(images.filter((p) => p !== photo))}
            >
              Remove
            </button>
          </div>
        ))}
        {images.length < 10 && (
          <label>
            Add photo · JPEG, PNG or WebP up to 3.5 MB
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) attach(file);
                e.target.value = "";
              }}
            />
          </label>
        )}
        <div className="editor-field">
          <span>Publish date and time</span>
          <Schedule
            key={scheduled ?? "now"}
            name="schedule"
            initial={scheduled ? localTime(scheduled) : ""}
          />
        </div>
        <div className="editor-toolbar editor-actions">
          <DropdownMenu.Root>
            <DropdownMenu.Trigger asChild>
              <button
                type="button"
                className="editor-more"
                aria-label="More publishing options"
                disabled={pending}
              >
                <MoreHorizontal size={20} />
              </button>
            </DropdownMenu.Trigger>
            <DropdownMenu.Portal>
              <DropdownMenu.Content
                className="editor-menu"
                sideOffset={8}
                align="start"
              >
                <DropdownMenu.Item
                  className="editor-menu-item"
                  onSelect={() => {
                    const el = form.current;
                    if (el) submit(new FormData(el), "draft");
                  }}
                >
                  {post?.published_at ? "Move to drafts" : "Save draft"}
                </DropdownMenu.Item>
                <DropdownMenu.Item
                  className="editor-menu-item"
                  onSelect={() => {
                    const el = form.current;
                    if (el) submit(new FormData(el), "schedule");
                  }}
                >
                  Schedule
                </DropdownMenu.Item>
                {post?.published_at &&
                  new Date(post.published_at) <= new Date() && (
                    <DropdownMenu.Item className="editor-menu-item" asChild>
                      <Link href={"/blog/" + post.slug}>View post</Link>
                    </DropdownMenu.Item>
                  )}
              </DropdownMenu.Content>
            </DropdownMenu.Portal>
          </DropdownMenu.Root>
          <p role="status">{notice}</p>
          <button className="button" value="publish">
            Publish now
          </button>
        </div>
      </fieldset>
    </form>
  );
}
