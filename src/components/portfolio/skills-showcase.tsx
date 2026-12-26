"use client";

import { useMemo, useState } from "react";
import { ArrowUpRight } from "lucide-react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";
import { technologies, type TechCategory } from "@/content/skills";
import { profile } from "@/content/profile";
import { text } from "@/lib/localize";
import type { GitHubContributionPeriod } from "@/lib/github-contributions";
import { Reveal } from "@/components/common/reveal";
import { TechSphere } from "./tech-sphere";
import { GitHubActivity } from "./github-activity";
import { PillSlider } from "./pill-slider";

interface SkillsShowcaseProps {
  locale: Locale;
  githubPeriods: GitHubContributionPeriod[];
  variant?: "home" | "page";
}

const CATEGORIES: readonly TechCategory[] = [
  "all",
  "frontend",
  "backend",
  "infra",
  "tooling",
];

export function SkillsShowcase({
  locale,
  githubPeriods,
  variant = "home",
}: SkillsShowcaseProps) {
  const t = useTranslations();
  const [activeCategory, setActiveCategory] = useState<TechCategory>("all");
  const [selectedId, setSelectedId] = useState<string>("typescript");
  const isHome = variant === "home";

  const visibleTech = useMemo(
    () =>
      activeCategory === "all"
        ? technologies
        : technologies.filter((item) => item.category === activeCategory),
    [activeCategory],
  );

  const selectedTech = useMemo(
    () => technologies.find((item) => item.id === selectedId) ?? technologies[0],
    [selectedId],
  );

  const handleCategoryChange = (category: TechCategory) => {
    setActiveCategory(category);
    if (category !== "all" && selectedTech.category !== category) {
      const firstInCategory = technologies.find(
        (item) => item.category === category,
      );
      if (firstInCategory) setSelectedId(firstInCategory.id);
    }
  };

  const handleSelectTech = (id: string) => {
    setSelectedId(id);
    const chosen = technologies.find((item) => item.id === id);
    if (chosen && activeCategory !== "all" && chosen.category !== activeCategory) {
      setActiveCategory("all");
    }
  };

  return (
    <section
      id="skills"
      className={`expertise-section skills-showcase${isHome ? " is-home" : " is-page"} wrap`}
    >
      {isHome && (
        <Reveal className="skills-home-head">
          <h2>{t("skills.homeTitle")}</h2>
          <Link href="/skills" className="text-link">
            {t("skills.viewPage")}
            <ArrowUpRight size={17} aria-hidden="true" />
          </Link>
        </Reveal>
      )}

      <div className="skills-constellation-grid">
        <div className="skills-explorer">
          <PillSlider
            className="skills-filters-slider"
            ariaLabel={t("skills.filterLabel")}
            prevLabel={t("skills.slidePrev")}
            nextLabel={t("skills.slideNext")}
            activeSelector='[aria-pressed="true"]'
            activeKey={activeCategory}
          >
            {CATEGORIES.map((category) => {
              const count =
                category === "all"
                  ? technologies.length
                  : technologies.filter((item) => item.category === category).length;
              return (
                <button
                  key={category}
                  type="button"
                  className="skills-filter-btn"
                  aria-pressed={activeCategory === category}
                  onClick={() => handleCategoryChange(category)}
                >
                  <span>{t(`skills.categories.${category}`)}</span>
                  <span className="skills-filter-count">{count}</span>
                </button>
              );
            })}
          </PillSlider>

          <div
            className="skills-inspector"
            aria-live="polite"
            aria-atomic="true"
          >
            <div className="skills-inspector-head">
              <span
                className="skills-inspector-icon"
                data-invert-dark={selectedTech.invertDark ? "true" : undefined}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={selectedTech.icon}
                  alt=""
                  width={26}
                  height={26}
                  aria-hidden="true"
                />
              </span>
              <div>
                <span className="skills-inspector-cat">
                  {t(`skills.categories.${selectedTech.category}`)}
                </span>
                <h3>{selectedTech.name}</h3>
              </div>
            </div>
            <p className="skills-inspector-copy">
              {text(selectedTech.summary, locale)}
            </p>
          </div>

          <PillSlider
            className="skills-chips-slider"
            ariaLabel={t("skills.stackListLabel")}
            prevLabel={t("skills.slidePrev")}
            nextLabel={t("skills.slideNext")}
            activeSelector='[aria-pressed="true"]'
            activeKey={`${activeCategory}:${selectedTech.id}`}
          >
            {visibleTech.map((tech) => {
              const active = tech.id === selectedTech.id;
              return (
                <button
                  key={tech.id}
                  type="button"
                  className="skill-chip"
                  aria-pressed={active}
                  onClick={() => handleSelectTech(tech.id)}
                >
                  <span
                    className="skill-chip-icon"
                    data-invert-dark={tech.invertDark ? "true" : undefined}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={tech.icon}
                      alt=""
                      width={16}
                      height={16}
                      aria-hidden="true"
                    />
                  </span>
                  <span>{tech.name}</span>
                </button>
              );
            })}
          </PillSlider>
        </div>

        <TechSphere
          items={technologies}
          activeCategory={activeCategory}
          selectedId={selectedTech.id}
          onSelect={handleSelectTech}
          labels={{
            region: t("skills.sphere.region"),
            dragHint: t("skills.sphere.dragHint"),
            pause: t("skills.sphere.pause"),
            play: t("skills.sphere.play"),
          }}
        />
      </div>

      <GitHubActivity
        periods={githubPeriods}
        locale={locale}
        username="iamciscoo"
        profileUrl={profile.github}
        compact={isHome}
      />
    </section>
  );
}
