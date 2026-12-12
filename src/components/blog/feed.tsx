"use client";
import { useState, useRef, useEffect, useCallback } from "react";
import { useTranslations, useLocale } from "next-intl";
import { ArrowUpRight } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { loadMore } from "@/lib/blog/actions";
import { excerpt, type Entry, type AboutPost } from "@/lib/blog/model";
import { Engagement } from "./engagement";
import { Gallery } from "./gallery";

export function Byline({ post }: { post: AboutPost }) {
  const locale = useLocale(),
    t = useTranslations("blog");
  return (
    <div className="journal-meta">
      {post.category && <strong>{post.category}</strong>}
      <time dateTime={post.published_at!}>
        {new Date(post.published_at!).toLocaleDateString(locale, {
          dateStyle: "medium",
          timeZone: "UTC",
        })}
      </time>
      {post.minutes > 0 && <span>{t("minutes", { n: post.minutes })}</span>}
    </div>
  );
}

export function Feed({
  initial,
}: {
  initial: { items: Entry[]; more: boolean };
}) {
  const [items, setItems] = useState(initial.items),
    [more, setMore] = useState(initial.more);
  const [busy, setBusy] = useState(false),
    [error, setError] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null),
    loading = useRef(false);
  const t = useTranslations();
  const next = useCallback(async () => {
    if (loading.current) return;
    loading.current = true;
    setBusy(true);
    setError(false);
    const last = items[items.length - 1];
    try {
      const page = await loadMore(last.published_at!, last.id);
      setItems((old) => [
        ...old,
        ...page.items.filter((p) => !old.some((o) => o.id === p.id)),
      ]);
      setMore(page.more);
    } catch {
      setError(true);
    } finally {
      loading.current = false;
      setBusy(false);
    }
  }, [items]);
  useEffect(() => {
    if (
      !more ||
      error ||
      !trigger.current ||
      typeof IntersectionObserver === "undefined"
    )
      return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) void next();
      },
      { rootMargin: "350px" },
    );
    io.observe(trigger.current);
    return () => io.disconnect();
  }, [next, more, error]);
  return (
    <>
      {items.map((post, index) => {
        const href = `/blog/${post.slug}`;
        return (
          <article key={post.id}>
            <Byline post={post} />
            <h2>
              <Link href={href}>{post.title}</Link>
            </h2>
            <Gallery images={post.images} priority={index === 0} />
            {post.body && (
              <p className="journal-excerpt">
                {post.description || excerpt(post.body)}
              </p>
            )}
            <Link href={href} className="journal-link">
              {t("common.read")}
              <ArrowUpRight size={17} />
            </Link>
            <Engagement
              id={post.id}
              slug={post.slug}
              title={post.title}
              initial={post.counts}
            />
          </article>
        );
      })}
      {error && <p role="alert">{t("blog.failed")}</p>}
      {more && (
        <button ref={trigger} className="button" disabled={busy} onClick={next}>
          {busy ? t("common.loading") : t("blog.more")}
        </button>
      )}
    </>
  );
}
