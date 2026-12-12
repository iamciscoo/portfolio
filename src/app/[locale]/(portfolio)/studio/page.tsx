import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { isLocale } from "@/i18n/routing";
import { Link } from "@/i18n/navigation";
import Image from "next/image";
import { demos } from "@/content/demos";
import { PageHeading } from "@/components/common/page-heading";
import { StudioGrid } from "@/components/portfolio/studio-grid";
import { pageMetadata } from "@/lib/metadata";
import { showcase } from "@/content/showcase";
import { text } from "@/lib/localize";
export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  return pageMetadata(isLocale(locale) ? locale : "en", "studio", "/studio");
}
export default async function Studio({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  setRequestLocale(locale);
  const t = await getTranslations();
  return (
    <>
      <PageHeading
        label={t("nav.studio")}
        title={t("pages.studio")}
        description={t("pages.studioIntro")}
      >
        <div className="studio-pair">
          {demos.slice(-2).map((d) => (
            <Link key={d.slug} href={"/studio/" + d.slug} prefetch={false}>
              <Image
                alt=""
                src={d.image}
                fill
                loading="eager"
                sizes="(max-width: 720px) 42vw, 276px"
              />
              <span>{d.name} ↗</span>
            </Link>
          ))}
        </div>
      </PageHeading>
      <section className="wrap page-content">
        <div className="studio-notice">
          <span className="eyebrow">{t("studio.notice")}</span>
          <p>{t("studio.noticeBody")}</p>
        </div>
        <StudioGrid locale={locale} />
        <div className="studio-more">
          <h2>{t("studio.more")}</h2>
          <p>{text(showcase.offer, locale)}</p>
          <Link href="/contact?service=business" className="button primary">
            {text(showcase.build, locale)} ↗
          </Link>
        </div>
      </section>
    </>
  );
}
