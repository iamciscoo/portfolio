import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { Link } from "@/i18n/navigation";
import { configured, editor } from "@/lib/blog/server";
import { bucket, type Post } from "@/lib/blog/model";
import { logout } from "@/lib/blog/admin";
import { Login, Control } from "@/components/blog/controls";
import { Insights, type Report } from "@/components/blog/insights";
import { profile } from "@/content/profile";
import "./signin.css";
import { Editor } from "@/components/blog/editor";
import "@/components/blog/journal.css";
import "@/components/blog/admin.css";

export const metadata: Metadata = {
  title: "Blog editor · Cisco",
  robots: { index: false, follow: false },
};
export const dynamic = "force-dynamic";
type DB = NonNullable<Awaited<ReturnType<typeof editor>>>;
const tabs = ["Posts", "Comments", "Reactions", "Images"];
function metric(n: number, label: string) {
  return n + " " + label + (n === 1 ? "" : "s");
}
const size = 20;
const stamp = (value: string) =>
  new Date(value).toLocaleString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

async function List({
  db,
  tab,
  page,
  days,
}: {
  db: DB;
  tab: string;
  page: number;
  days: number;
}) {
  const now = new Date();
  const start = (page - 1) * size,
    end = start + size - 1;
  const pager = (total: number) => (
    <div className="editor-toolbar">
      {page > 1 && (
        <Link href={`/admin?tab=${tab}&days=${days}&page=${page - 1}`}>
          Previous
        </Link>
      )}
      {total > end + 1 && (
        <Link href={`/admin?tab=${tab}&days=${days}&page=${page + 1}`}>
          Next
        </Link>
      )}
      {!total && <p>No {tab.toLowerCase()} yet.</p>}
    </div>
  );
  if (tab === "Images") {
    const { data, error } = await db.storage.from(bucket).list("", {
      limit: size + 1,
      offset: start,
      sortBy: { column: "created_at", order: "desc" },
    });
    if (error) throw Error("Image library unavailable");
    return (
      <>
        <div className="image-library">
          {data.slice(0, size).map((file) => (
            <div key={file.id}>
              <Image
                unoptimized
                src={`/media/${file.name}?preview=1`}
                alt="Uploaded photo"
                width={240}
                height={180}
              />
              <Control action="image" id={file.name} />
            </div>
          ))}
        </div>
        {pager(start + data.length)}
      </>
    );
  }
  if (tab === "Posts") {
    const { data, error, count } = await db
      .from("blog_posts")
      .select(
        "id,title,images,published_at,blog_comments(count),blog_reactions(count)",
        { count: "exact" },
      )
      .order("updated_at", { ascending: false })
      .range(start, end);
    if (error) throw Error("Post list unavailable");
    const { data: metrics } = await db.rpc("blog_insights", {
      ids: data.map((p) => p.id),
      days,
    });
    const report = metrics as Report | null;
    return (
      <>
        <Insights now={now.getTime()} report={report} days={days} />
        {data.map((p) => {
          const stats = report?.posts[p.id];
          const cover = (p.images as Post["images"])[0];
          const state = !p.published_at
            ? "Draft"
            : (new Date(p.published_at) > now
                ? "Scheduled · "
                : "Published · ") + stamp(p.published_at);
          return (
            <div key={p.id} className="editor-item editor-post">
              <div className="editor-thumb">
                {cover ? (
                  <Image
                    unoptimized
                    src={`/media/${cover.path}?preview=1`}
                    alt=""
                    width={160}
                    height={120}
                  />
                ) : (
                  <span>No photo</span>
                )}
              </div>
              <div>
                <Link href={"/admin?edit=" + p.id}>{p.title}</Link>
                <p>{state}</p>
                {report &&
                  p.published_at &&
                  new Date(p.published_at) <= now && (
                    <p>
                      <strong>
                        {metric(stats?.views ?? 0, "view")} ·{" "}
                        {metric(stats?.reads ?? 0, "read")} ·{" "}
                        {metric(stats?.shares ?? 0, "share action")}
                      </strong>{" "}
                      · {days} days
                    </p>
                  )}
                <p>
                  {metric(p.blog_comments[0].count, "comment")} ·{" "}
                  {metric(p.blog_reactions[0].count, "reaction")}
                </p>
              </div>
              <div className="editor-post-actions">
                <Link href={"/admin?edit=" + p.id}>Edit</Link>
                <Control action="post" id={p.id} />
              </div>
            </div>
          );
        })}
        {pager(count ?? 0)}
      </>
    );
  }
  const comments = tab === "Comments";
  const table = comments ? "blog_comments" : "blog_reactions";
  let query = db.from(table).select("*,blog_posts(title)", { count: "exact" });
  if (comments) query = query.order("approved");
  const { data, error, count } = await query
    .order("created_at", { ascending: false })
    .range(start, end);
  if (error) throw Error("Moderation unavailable");
  return (
    <>
      {data.map((item) => (
        <div key={item.id} className="editor-item">
          <div>
            <p>
              {item.blog_posts.title} · {stamp(item.created_at)}
            </p>
            {comments ? (
              <>
                <strong>
                  {item.name} · {item.approved ? "Approved" : "Pending"}
                </strong>
                <p>{item.message}</p>
              </>
            ) : (
              <strong>{item.kind}</strong>
            )}
          </div>
          {comments && (
            <Control action={item.approved ? "hide" : "approve"} id={item.id} />
          )}
          <Control action={comments ? "delete" : "reaction"} id={item.id} />
        </div>
      ))}
      {pager(count ?? 0)}
    </>
  );
}

export default async function Admin({
  searchParams,
}: {
  searchParams: Promise<{
    edit?: string;
    tab?: string;
    page?: string;
    days?: string;
  }>;
}) {
  if (!configured())
    return (
      <main className="journal">
        <h1>Blog editor</h1>
        <p>Blog configuration is missing.</p>
      </main>
    );
  const db = await editor();
  if (!db)
    return (
      <main className="journal writer-door">
        <div className="writer-cover">
          <Image
            src={profile.photos.hero.src}
            fill
            sizes="(max-width:680px) 96vw, 1100px"
            alt=""
            loading="eager"
            fetchPriority="high"
          />
          <Link href="/" prefetch={false} aria-label="Cisco home">
            cisco<sup>*</sup>
          </Link>
          <div>
            <span>Francis Mwambene</span>
            <p>
              Between <br />
              two shores.
            </p>
          </div>
        </div>
        <div className="writer-form">
          <Login />
          <Link href="/blog" prefetch={false}>
            ← Back to the blog
          </Link>
        </div>
      </main>
    );
  const { edit, tab = "Posts", page, days } = await searchParams;
  if (!tabs.includes(tab)) notFound();
  let post: Post | undefined;
  if (edit && edit !== "new") {
    const { data } = await db
      .from("blog_posts")
      .select("*")
      .eq("id", edit)
      .maybeSingle();
    if (!data) notFound();
    post = data as Post;
  }
  return (
    <main className="journal editor">
      <header className="editor-toolbar">
        <Link href="/blog">cisco* / Blog</Link>
        <form action={logout}>
          <button className="editor-quiet">Sign out</button>
        </form>
      </header>
      <h1>{edit ? (post ? "Edit post" : "New post") : "Blog editor"}</h1>
      <nav className="editor-toolbar">
        {tabs.map((name) => (
          <Link
            aria-current={!edit && name === tab ? "page" : undefined}
            href={"/admin?tab=" + name}
            key={name}
          >
            {name}
          </Link>
        ))}
        {!edit && (
          <Link href="/admin?edit=new" className="button small">
            New post
          </Link>
        )}
      </nav>
      {edit ? (
        <Editor key={edit} initial={post} />
      ) : (
        <List
          db={db}
          tab={tab}
          days={days === "7" ? 7 : 30}
          page={Math.max(1, parseInt(page || "1", 10) || 1)}
        />
      )}
    </main>
  );
}
