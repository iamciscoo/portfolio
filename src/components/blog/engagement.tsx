"use client";
import { useState, useTransition } from "react";
import { Heart, MessageCircle, Send, SmilePlus } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { discussion, heart, reactToPost, reply } from "@/lib/blog/actions";
import { kinds, type Comment, type Count, type Kind } from "@/lib/blog/model";
import { Link } from "@/i18n/navigation";
import { Share } from "./share";

export function Engagement({
  id,
  slug,
  title,
  initial,
  initialComments = [],
  hearts = false,
  thread = false,
}: {
  id: string;
  slug: string;
  title: string;
  initial: Count[];
  initialComments?: Comment[];
  hearts?: boolean;
  thread?: boolean;
}) {
  const t = useTranslations("blog"),
    common = useTranslations("common"),
    locale = useLocale();
  const [stats, setStats] = useState(initial);
  const [pending, start] = useTransition();
  const [tray, setTray] = useState(false);
  const [comments, setComments] = useState(initialComments);
  const [canHeart, setCanHeart] = useState(hearts);
  const [notice, setNotice] = useState("");
  const stat = (kind: Count["kind"]) => stats.find((c) => c.kind === kind);
  const total = stat("comments")?.total ?? 0;
  const date = (value: string) =>
    new Date(value).toLocaleDateString(locale, {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  function run(task: () => Promise<void>) {
    setNotice("");
    start(async () => {
      try {
        await task();
      } catch {
        setNotice(t("failed"));
      }
    });
  }
  function reaction(kind: Kind) {
    const active = !!stat(kind)?.mine;
    return (
      <button
        key={kind}
        aria-label={kind === "like" ? t("like") : kind}
        aria-pressed={active}
        disabled={pending}
        onClick={() =>
          run(async () => {
            const res = await reactToPost(id, kind, !active);
            if (res.result === "ok") setStats(res.counts);
            else setNotice(t(res.result === "limited" ? "limited" : "failed"));
          })
        }
      >
        {kind === "like" ? (
          <Heart size={20} fill={active ? "currentColor" : "none"} />
        ) : (
          kind
        )}{" "}
        {stat(kind)?.total ?? 0}
      </button>
    );
  }
  function heartOnce(comment: string) {
    run(async () => {
      if ((await heart(comment)) === "ok")
        setComments((old) =>
          old.map((c) =>
            c.id === comment ? { ...c, likes: (c.likes ?? 0) + 1 } : c,
          ),
        );
      else setNotice(t("failed"));
    });
  }
  return (
    <div className="conversation">
      <div className="journal-row">
        {reaction("like")}
        <Link
          className="comment-jump"
          aria-label={t("comments")}
          prefetch={false}
          href={"/blog/" + slug + "#comments"}
        >
          <MessageCircle size={20} />
          {total}
        </Link>
        <button
          aria-expanded={tray}
          aria-label={t("react")}
          onClick={() => setTray(!tray)}
        >
          <SmilePlus size={20} />
          {stats
            .filter((c) => c.kind !== "comments" && c.kind !== "like")
            .reduce((n, c) => n + c.total, 0) || null}
        </button>
        <Share id={id} path={`/${locale}/blog/${slug}`} title={title} />
      </div>
      {tray && (
        <div className="journal-row emoji-tray">
          {kinds.slice(1).map(reaction)}
        </div>
      )}
      {thread && (
        <section className="discussion" id="comments">
          <h3>
            {t("comments")} ({total})
          </h3>
          <ol className="discussion-list">
            {comments.map((c) => (
              <li key={c.id} className="discussion-item">
                <span className="discussion-avatar" aria-hidden="true">
                  {c.name.trim().charAt(0).toUpperCase()}
                </span>
                <div className="discussion-body">
                  <p className="discussion-meta">
                    <strong>{c.name}</strong>
                    <time dateTime={c.created_at}>{date(c.created_at)}</time>
                  </p>
                  <p className="discussion-message">{c.message}</p>
                </div>
                {canHeart && (
                  <button
                    type="button"
                    className="discussion-heart"
                    aria-label={t("likeComment")}
                    disabled={pending}
                    onClick={() => heartOnce(c.id)}
                  >
                    <Heart size={14} />
                    {c.likes ?? 0}
                  </button>
                )}
              </li>
            ))}
          </ol>
          {!comments.length && (
            <p className="discussion-empty">{t("noComments")}</p>
          )}
          {comments.length < total && (
            <button
              className="discussion-more"
              disabled={pending}
              onClick={() =>
                run(async () => {
                  const next = await discussion(id, comments.length);
                  setComments((old) => [...old, ...next.items]);
                  setCanHeart(next.hearts);
                })
              }
            >
              {t("more")}
            </button>
          )}
          <form
            onSubmit={(event) => {
              event.preventDefault();
              const form = event.currentTarget;
              run(async () => {
                const result = await reply(id, new FormData(form));
                if (result === "ok") {
                  form.reset();
                  setNotice(t("sent"));
                } else
                  setNotice(
                    t(
                      result === "invalid" || result === "limited"
                        ? result
                        : "failed",
                    ),
                  );
              });
            }}
          >
            <input
              required
              name="name"
              aria-label={t("name")}
              placeholder={t("name")}
              maxLength={50}
            />
            <input hidden name="website" tabIndex={-1} autoComplete="off" />
            <textarea
              required
              name="message"
              rows={3}
              maxLength={1500}
              aria-label={t("message")}
              placeholder={t("message")}
            />
            <p>{t("review")}</p>
            <button className="button small" disabled={pending}>
              <Send size={15} />
              {common("send")}
            </button>
          </form>
        </section>
      )}
      <p role="status">{notice}</p>
    </div>
  );
}
