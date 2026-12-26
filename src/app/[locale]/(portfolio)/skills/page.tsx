import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { isLocale } from "@/i18n/routing";
import { skillGroups, technologies } from "@/content/skills";
import { getGitHubContributions } from "@/lib/github-contributions";
import { pageMetadata } from "@/lib/metadata";
import { text } from "@/lib/localize";
import { PageHeading } from "@/components/common/page-heading";
import { ContactBand } from "@/components/common/contact-band";
import { Reveal } from "@/components/common/reveal";
import { SkillsShowcase } from "@/components/portfolio/skills-showcase";

const DISCIPLINE_MAP = [
  "frontend",
  "backend",
  "infra",
  "tooling",
] as const;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  return pageMetadata(isLocale(locale) ? locale : "en", "skills", "/skills");
}

export default async function SkillsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  setRequestLocale(locale);
  const [t, githubPeriods] = await Promise.all([
    getTranslations(),
    getGitHubContributions("iamciscoo", 2025),
  ]);

  return (
    <div className="skills-page">
      <PageHeading
        label={t("nav.skills")}
        title={t("pages.skills")}
        description={t("pages.skillsIntro")}
      />

      <SkillsShowcase
        locale={locale}
        githubPeriods={githubPeriods}
        variant="page"
      />

      <section className="skills-disciplines wrap">
        <Reveal className="skills-subhead">
          <h2>{t("skills.page.disciplinesTitle")}</h2>
          <p>{t("skills.page.disciplinesBody")}</p>
        </Reveal>
        <div className="skills-discipline-grid">
          {skillGroups.map((group, index) => {
            const category = DISCIPLINE_MAP[index];
            const stackItems = technologies.filter(
              (item) => item.category === category,
            );
            return (
              <article key={category} className="skills-discipline-card">
                <span className="small-number">0{index + 1}</span>
                <h3>{text(group.title, locale)}</h3>
                <ul className="skills-capability-list">
                  {group.skills.map((skill, idx) => (
                    <li key={idx}>{text(skill, locale)}</li>
                  ))}
                </ul>
                <div className="skills-discipline-tools">
                  {stackItems.map((item) => (
                    <span key={item.id} className="skills-tool-tag">
                      <span
                        className="skill-chip-icon"
                        data-invert-dark={item.invertDark ? "true" : undefined}
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={item.icon}
                          alt=""
                          width={14}
                          height={14}
                          aria-hidden="true"
                        />
                      </span>
                      {item.name}
                    </span>
                  ))}
                </div>
              </article>
            );
          })}
        </div>
      </section>

      <ContactBand />
    </div>
  );
}
