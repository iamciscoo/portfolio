import { HotelSite } from "@/demos/hotel/site";
import { notFound } from "next/navigation";
import { setRequestLocale, getTranslations } from "next-intl/server";
import { isLocale, locales } from "@/i18n/routing";
import { demos } from "@/content/demos";
import { text } from "@/lib/localize";
import { DemoBar } from "@/demos/shared/demo-bar";
import { RestaurantSite } from "@/demos/restaurant/site";
import { FashionSite } from "@/demos/fashion/site";
import { ConstructionSite } from "@/demos/construction/site";
import { ConsultingSite } from "@/demos/consulting/site";
import { RecordsSite } from "@/demos/records/site";
import { FlowersSite } from "@/demos/flowers/site";
import Image from "next/image";
import { ShopSite } from "@/demos/shop/site";
import { ToursSite } from "@/demos/tours/site";
import { showcase } from "@/content/showcase";
import { Link } from "@/i18n/navigation";
import { ArrowUpRight } from "lucide-react";
import "@/demos/shared/demo.css";
const sites = {
  restaurant: RestaurantSite,
  fashion: FashionSite,
  construction: ConstructionSite,
  consulting: ConsultingSite,
  records: RecordsSite,
  flowers: FlowersSite,
  hotel: HotelSite,
  shop: ShopSite,
  tours: ToursSite,
};
export const dynamicParams = false;
export function generateStaticParams() {
  return demos.map((demo) => ({ slug: demo.slug }));
}
export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale, slug } = await params;
  const demo = demos.find((d) => d.slug === slug);
  if (!demo || !isLocale(locale)) return {};
  const t = await getTranslations({ locale });
  return {
    title: `${demo.name} · ${t("common.concept")} · Cisco`,
    description: text(demo.body, locale),
    alternates: {
      canonical: `/${locale}/studio/${slug}`,
      languages: Object.fromEntries(
        locales.map((lang) => [lang, `/${lang}/studio/${slug}`]),
      ),
    },
    openGraph: {
      title: `${demo.name} · Cisco Studio`,
      description: text(demo.body, locale),
      images: [{ url: demo.image, width: 1600, height: 1000 }],
    },
    robots: { index: false, follow: true },
  };
}
export default async function Demo({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale, slug } = await params;
  if (!isLocale(locale)) notFound();
  const demo = demos.find((d) => d.slug === slug);
  if (!demo) notFound();
  setRequestLocale(locale);
  const Site = sites[demo.slug];
  const next = demos[(demos.indexOf(demo) + 1) % demos.length];
  const t = await getTranslations();
  return (
    <>
      <DemoBar />
      <main id="demo-main">
        <Site locale={locale} />
        <Link
          href={"/studio/" + next.slug}
          className="studio-next"
          prefetch={false}
        >
          <Image
            src={next.image}
            width={176}
            height={110}
            alt=""
            sizes="(max-width:600px) 76px,176px"
          />
          <span>
            <small>
              {text(showcase.next, locale)} · {t("studio." + next.category)}
            </small>
            {next.name}
          </span>
          <ArrowUpRight />
        </Link>
        <aside className="demo-commission">
          <div>
            <p>{text(showcase.offer, locale)}</p>
            <Link className="button primary" href="/contact?service=business">
              {text(showcase.build, locale)}
              <ArrowUpRight size={18} />
            </Link>
          </div>
        </aside>
      </main>
    </>
  );
}
