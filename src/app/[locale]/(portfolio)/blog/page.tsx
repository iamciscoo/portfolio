import { getTranslations, getLocale } from "next-intl/server";
import Image from "next/image";
import { ArrowUpRight } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { localizedMetadata } from "@/lib/metadata";
import type { Locale } from "@/i18n/routing";
import { profile } from "@/content/profile";
import { Feed } from "@/components/blog/feed";
import { entries } from "@/lib/blog/read";
import { configured, editor } from "@/lib/blog/server";

export const dynamic = "force-dynamic";
export async function generateMetadata() {
  const t = await getTranslations("blog");
  return localizedMetadata(
    (await getLocale()) as Locale,
    t("blog") + " · Cisco",
    t("intro"),
    "/blog",
  );
}
export default async function Journal() {
  const t = await getTranslations();
  const ready = configured();
  const page = ready ? await entries().catch(() => null) : null;
  const signedIn = ready ? Boolean(await editor()) : false;
  return (
    <div className="journal-index">
      <header>
        <div className="journal-top">
          <Link href="/about" className="journal-author">
            <Image
              src={profile.photos.headshot.src}
              alt=""
              width={42}
              height={42}
            />
            {profile.name}
          </Link>
          <Link href="/admin" className="journal-signin">
            {signedIn ? t("blog.editor") : t("blog.signin")}
          </Link>
        </div>
        <h1>
          {t("blog.title")}
          <span>.</span>
        </h1>
        <p>{t("blog.intro")}</p>
      </header>
      {ready && !page ? (
        <p role="alert">{t("blog.failed")}</p>
      ) : page?.items.length ? (
        <Feed initial={page} />
      ) : (
        <div className="journal-empty">
          <Image
            src={profile.photos.hero.src}
            alt=""
            width={960}
            height={409}
            sizes="(max-width:760px) 96vw,720px"
          />
          <p>{t("blog.empty")}</p>
          <Link className="journal-link" href="/projects">
            {t("common.explore")}
            <ArrowUpRight size={16} />
          </Link>
        </div>
      )}
    </div>
  );
}
