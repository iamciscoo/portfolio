"use client";
import { useState, useTransition } from "react";
import { Heart, MessageCircle, Send, SmilePlus, Share2 } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { discussion, reactToPost, reply } from "@/lib/blog/actions";
import { kinds, type Comment, type Count, type Kind } from "@/lib/blog/model";

export function Engagement({
  id,
  slug,
  title,
  initial,
}: {
  id: string;
  slug: string;
  title: string;
  initial: Count[];
}) {
  const t = useTranslations("blog"),
    common = useTranslations("common"),
    locale = useLocale();
  const [stats, setStats] = useState(initial);
  const [pending, start] = useTransition();
  const [open, setOpen] = useState(false),
    [tray, setTray] = useState(false);
  const [comments, setComments] = useState<Comment[]>([]);
  const [notice, setNotice] = useState("");
  const stat = (kind: Count["kind"]) => stats.find((c) => c.kind === kind);
  const total = stat("comments")?.total ?? 0;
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
  function load(offset: number) {
    run(async () => {
      const next = await discussion(id, offset);
      setComments((old) => (offset ? [...old, ...next] : next));
      setOpen(true);
    });
  }
  async function share() {
    const url = new URL(`/${locale}/blog/${slug}`, location.origin).href;
    try {
      if (navigator.share) await navigator.share({ title, url });
      else {
        await navigator.clipboard.writeText(url);
        setNotice(t("copied"));
      }
    } catch (error) {
      if ((error as Error).name !== "AbortError") setNotice(url);
    }
  }
  return (
    <div className="conversation">
      <div className="journal-row">
        {reaction("like")}
        <button
          aria-expanded={open}
          aria-label={t("comments")}
          disabled={pending}
          onClick={() => (open ? setOpen(false) : load(0))}
        >
          <MessageCircle size={20} />
          {total}
        </button>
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
        <button onClick={share}>
          <Share2 size={18} />
          {t("share")}
        </button>
      </div>
      {tray && (
        <div className="journal-row emoji-tray">
          {kinds.slice(1).map(reaction)}
        </div>
      )}
      {open && (
        <div className="discussion">
          <h3>
            {t("comments")} ({total})
          </h3>
          {comments.map((c) => (
            <div key={c.id}>
              <strong>{c.name}</strong>
              <p>{c.message}</p>
            </div>
          ))}
          {comments.length < total && (
            <button disabled={pending} onClick={() => load(comments.length)}>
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
        </div>
      )}
      <p role="status">{notice}</p>
    </div>
  );
}
