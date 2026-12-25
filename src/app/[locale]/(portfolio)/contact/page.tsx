import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { isLocale } from "@/i18n/routing";
import { profile } from "@/content/profile";
import { PageHeading } from "@/components/common/page-heading";
import { InquiryForm } from "@/components/contact/inquiry-form";
import { pageMetadata } from "@/lib/metadata";
import "./contact.css";
import Image from "next/image";
import { Link } from "@/i18n/navigation";
export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  return pageMetadata(isLocale(locale) ? locale : "en", "contact", "/contact");
}
export default async function Contact({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ service?: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  setRequestLocale(locale);
  const t = await getTranslations();
  const { service } = await searchParams;
  return (
    <div className="contact-page">
      <PageHeading
        label={t("nav.contact")}
        title={t("pages.contact")}
        description={t("pages.contactIntro")}
      />
      <section className="wrap contact-layout page-content">
        <aside>
          <div className="contact-portrait">
            <Image
              src={profile.photos.headshot.src}
              alt={profile.shortName}
              fill
              sizes="(max-width: 600px) 64px, 96px"
            />
          </div>
          <div className="contact-direct">
            <p>{t("form.direct")}</p>
            <div className="contact-emails">
              {profile.emails.map((address) => (
                <a
                  key={address}
                  className="contact-email"
                  href={`mailto:${address}`}
                >
                  {address} ↗
                </a>
              ))}
            </div>
            <p>{t("footer.based")}</p>
            <Link className="text-link" href="/pricing">
              {t("pricing.view")} ↗
            </Link>
            <a
              className="contact-whatsapp text-link"
              href={`https://wa.me/${profile.whatsapp}`}
              target="_blank"
              rel="noopener noreferrer"
            >
              {t("whatsapp.direct")}
            </a>
          </div>
        </aside>
        <InquiryForm initialService={service} />
      </section>
    </div>
  );
}
