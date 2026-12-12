import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";
import { localizedMetadata } from "@/lib/metadata";
import { article, comments, counts } from "@/lib/blog/read";
import { excerpt, readingTime } from "@/lib/blog/model";
import { Engagement } from "@/components/blog/engagement";
import { Gallery } from "@/components/blog/gallery";
import { Prose } from "@/components/blog/prose";
import { Byline } from "@/components/blog/feed";
import { ReadingMeter } from "@/components/blog/traffic";
import { profile } from "@/content/profile";

type Props = { params: Promise<{ locale: Locale; slug: string }> };
export const dynamic = "force-dynamic";
export async function generateMetadata({ params }: Props) {
  const { locale, slug } = await params;
  const post = await article(slug);
  if (!post) return notFound();
  const image = post.images[0];
  const meta = localizedMetadata(
    locale,
    post.title + " · Cisco",
    post.description ||
      excerpt(post.body).slice(0, 160) ||
      image?.alt ||
      post.title,
    "/blog/" + slug,
    image
      ? {
          url: "/media/" + image.path,
          width: image.width,
          height: image.height,
          alt: image.alt,
        }
      : undefined,
  );
  return {
    ...meta,
    keywords: post.tags,
    openGraph: {
      ...meta.openGraph,
      type: "article",
      publishedTime: post.published_at,
      authors: [profile.name],
    },
  };
}
export default async function Article({ params }: Props) {
  const post = await article((await params).slug);
  if (!post) return notFound();
  const [stats, thread, t] = await Promise.all([
    counts([post.id]),
    comments(post.id),
    getTranslations("blog"),
  ]);
  return (
    <article className="journal-detail">
      <Link href="/blog" className="journal-link">
        <ArrowLeft size={17} />
        {t("back")}
      </Link>
      <h1>{post.title}</h1>
      <strong>{profile.name}</strong>
      <Byline
        post={{
          published_at: post.published_at,
          category: post.category,
          minutes: readingTime(post.body),
        }}
      />
      <Gallery images={post.images} priority />
      <Prose body={post.body} />
      {post.tags.length > 0 && (
        <p>{post.tags.map((tag) => "#" + tag).join("  ")}</p>
      )}
      <ReadingMeter id={post.id} />
      <Engagement
        id={post.id}
        slug={post.slug}
        title={post.title}
        initial={stats}
        initialComments={thread.items}
        hearts={thread.hearts}
        thread
      />
    </article>
  );
}
