"use client";

import { useMemo, useRef, useState } from "react";
import { ArrowUpRight, Flame, CalendarDays, Activity, Award } from "lucide-react";
import { useTranslations } from "next-intl";
import type { Locale } from "@/i18n/routing";
import type {
  ContributionDay,
  GitHubContributionPeriod,
} from "@/lib/github-contributions";

interface GitHubActivityProps {
  periods: GitHubContributionPeriod[];
  locale: Locale;
  username: string;
  profileUrl: string;
  compact?: boolean;
}

interface MonthMark {
  label: string;
  weekIndex: number;
}

function formatUtcDate(dateStr: string, locale: Locale): string {
  const date = new Date(`${dateStr}T00:00:00Z`);
  return new Intl.DateTimeFormat(locale, {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  }).format(date);
}

function formatShortDay(dateStr: string, locale: Locale): string {
  const date = new Date(`${dateStr}T00:00:00Z`);
  return new Intl.DateTimeFormat(locale, {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  }).format(date);
}

function buildMonthMarks(
  period: GitHubContributionPeriod,
  locale: Locale,
): MonthMark[] {
  const fmt = new Intl.DateTimeFormat(locale, {
    month: "short",
    timeZone: "UTC",
  });
  const marks: MonthMark[] = [];
  let lastMonth = -1;

  period.weeks.forEach((week, weekIndex) => {
    const firstDay = week.days.find((d): d is ContributionDay => d !== null);
    if (!firstDay) return;
    const date = new Date(`${firstDay.date}T00:00:00Z`);
    const month = date.getUTCMonth();
    if (month !== lastMonth) {
      if (marks.length === 1 && marks[0].weekIndex === 0 && weekIndex <= 2) {
        marks[0] = { label: fmt.format(date), weekIndex };
      } else if (
        marks.length === 0 ||
        weekIndex - marks[marks.length - 1].weekIndex >= 3
      ) {
        marks.push({ label: fmt.format(date), weekIndex });
      }
      lastMonth = month;
    }
  });
  return marks;
}

export function GitHubActivity({
  periods,
  locale,
  username,
  profileUrl,
  compact = false,
}: GitHubActivityProps) {
  const t = useTranslations("skills.gitMap");
  const [periodId, setPeriodId] = useState<string>(periods[0]?.id ?? "last");
  const [focusedDate, setFocusedDate] = useState<string | null>(null);
  const cellRefs = useRef<Map<string, HTMLButtonElement>>(new Map());

  const activePeriod = useMemo(
    () => periods.find((p) => p.id === periodId) ?? periods[0] ?? null,
    [periods, periodId],
  );

  const flatDays = useMemo(() => {
    if (!activePeriod) return [];
    const list: ContributionDay[] = [];
    for (const week of activePeriod.weeks) {
      for (const day of week.days) {
        if (day) list.push(day);
      }
    }
    return list;
  }, [activePeriod]);

  const monthMarks = useMemo(
    () => (activePeriod ? buildMonthMarks(activePeriod, locale) : []),
    [activePeriod, locale],
  );

  const weekdayLabels = useMemo(() => {
    const fmt = new Intl.DateTimeFormat(locale, {
      weekday: "short",
      timeZone: "UTC",
    });
    return {
      mon: fmt.format(new Date("2024-01-01T00:00:00Z")),
      wed: fmt.format(new Date("2024-01-03T00:00:00Z")),
      fri: fmt.format(new Date("2024-01-05T00:00:00Z")),
    };
  }, [locale]);

  const activeDay = useMemo(() => {
    if (!focusedDate) return null;
    return flatDays.find((d) => d.date === focusedDate) ?? null;
  }, [focusedDate, flatDays]);

  const defaultTabDate = useMemo(() => {
    if (focusedDate && flatDays.some((d) => d.date === focusedDate)) {
      return focusedDate;
    }
    if (activePeriod?.busiestDay) return activePeriod.busiestDay.date;
    return flatDays[flatDays.length - 1]?.date ?? null;
  }, [focusedDate, flatDays, activePeriod]);

  const formatDayLabel = (day: ContributionDay) => {
    const formattedDate = formatUtcDate(day.date, locale);
    if (day.count === 0) return t("dayNone", { date: formattedDate });
    if (day.count === 1) return t("dayOne", { date: formattedDate });
    return t("dayMany", { count: day.count, date: formattedDate });
  };

  const handleCellKeyDown = (
    event: React.KeyboardEvent<HTMLButtonElement>,
    dayDate: string,
  ) => {
    const idx = flatDays.findIndex((d) => d.date === dayDate);
    if (idx < 0) return;
    let delta = 0;
    if (event.key === "ArrowRight") delta = 7;
    else if (event.key === "ArrowLeft") delta = -7;
    else if (event.key === "ArrowDown") delta = 1;
    else if (event.key === "ArrowUp") delta = -1;
    else return;

    event.preventDefault();
    const target = flatDays[Math.max(0, Math.min(flatDays.length - 1, idx + delta))];
    if (!target) return;
    setFocusedDate(target.date);
    cellRefs.current.get(target.date)?.focus();
  };

  if (!activePeriod) {
    return (
      <div className={`git-map-section${compact ? " is-compact" : ""}`}>
        <div className="git-map-head">
          <div>
            <h3>{t("title")}</h3>
          </div>
          <a
            href={profileUrl}
            target="_blank"
            rel="noreferrer"
            className="text-link"
          >
            @{username}
            <ArrowUpRight size={16} aria-hidden="true" />
          </a>
        </div>
        <p className="git-map-empty">{t("unavailable")}</p>
      </div>
    );
  }

  const periodLabel =
    activePeriod.id === "last"
      ? t("lastYear")
      : t("inYear", { year: activePeriod.id });

  return (
    <div className={`git-map-section${compact ? " is-compact" : ""}`}>
      <div className="git-map-head">
        <div className="git-map-headline">
          {!compact && <span className="eyebrow">{t("eyebrow")}</span>}
          <h3>
            <span className="git-map-count">
              {new Intl.NumberFormat(locale).format(activePeriod.total)}
            </span>{" "}
            <span>{t("contributionsLabel")}</span>{" "}
            <span className="git-map-period">{periodLabel}</span>
          </h3>
        </div>
        <div className="git-map-actions">
          <div
            className="git-map-years"
            role="group"
            aria-label={t("yearFilter")}
          >
            {periods.map((period) => {
              const active = period.id === activePeriod.id;
              return (
                <button
                  key={period.id}
                  type="button"
                  className="git-year-btn"
                  aria-pressed={active}
                  onClick={() => {
                    setPeriodId(period.id);
                    setFocusedDate(null);
                  }}
                >
                  {period.id === "last" ? t("lastYearShort") : period.id}
                </button>
              );
            })}
          </div>
          <a
            href={profileUrl}
            target="_blank"
            rel="noreferrer"
            className="text-link git-profile-link"
          >
            @{username}
            <ArrowUpRight size={15} aria-hidden="true" />
          </a>
        </div>
      </div>

      <div className="git-map-frame">
        <div className="git-map-board">
          <div className="git-map-weekdays" aria-hidden="true">
            <span className="git-weekday-head" />
            <span style={{ gridRow: 3 }}>{weekdayLabels.mon}</span>
            <span style={{ gridRow: 5 }}>{weekdayLabels.wed}</span>
            <span style={{ gridRow: 7 }}>{weekdayLabels.fri}</span>
          </div>
          <div className="git-map-track">
            <div
              className="git-map-months"
              aria-hidden="true"
              style={{
                gridTemplateColumns: `repeat(${activePeriod.weeks.length}, minmax(0, 1fr))`,
              }}
            >
              {monthMarks.map((mark) => (
                <span
                  key={`${mark.weekIndex}-${mark.label}`}
                  style={{ gridColumnStart: mark.weekIndex + 1 }}
                >
                  {mark.label}
                </span>
              ))}
            </div>
            <div
              className="git-map-weeks"
              role="group"
              aria-label={t("gridLabel", { username, period: periodLabel })}
              style={{
                gridTemplateColumns: `repeat(${activePeriod.weeks.length}, minmax(0, 1fr))`,
              }}
            >
              {activePeriod.weeks.map((week, weekIdx) => (
                <div className="git-map-week" key={weekIdx}>
                  {week.days.map((day, dayIdx) =>
                    day ? (
                      <button
                        key={day.date}
                        ref={(node) => {
                          if (node) cellRefs.current.set(day.date, node);
                          else cellRefs.current.delete(day.date);
                        }}
                        type="button"
                        className="git-cell"
                        data-level={day.level}
                        data-active={focusedDate === day.date ? "true" : undefined}
                        tabIndex={day.date === defaultTabDate ? 0 : -1}
                        aria-label={formatDayLabel(day)}
                        onMouseEnter={() => setFocusedDate(day.date)}
                        onFocus={() => setFocusedDate(day.date)}
                        onClick={() => setFocusedDate(day.date)}
                        onKeyDown={(e) => handleCellKeyDown(e, day.date)}
                      />
                    ) : (
                      <span
                        key={`pad-${weekIdx}-${dayIdx}`}
                        className="git-cell-pad"
                        aria-hidden="true"
                      />
                    ),
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="git-map-footer">
          <p className="git-map-readout" aria-live="polite">
            {activeDay ? formatDayLabel(activeDay) : t("inspectHint")}
          </p>
          <div className="git-map-legend" aria-hidden="true">
            <span>{t("less")}</span>
            <span className="git-legend-swatch" data-level="0" />
            <span className="git-legend-swatch" data-level="1" />
            <span className="git-legend-swatch" data-level="2" />
            <span className="git-legend-swatch" data-level="3" />
            <span className="git-legend-swatch" data-level="4" />
            <span>{t("more")}</span>
          </div>
        </div>
      </div>

      {!compact && (
        <dl className="git-map-stats">
          <div>
            <dt>
              <Activity size={14} aria-hidden="true" />
              {t("statTotal")}
            </dt>
            <dd>{new Intl.NumberFormat(locale).format(activePeriod.total)}</dd>
          </div>
          <div>
            <dt>
              <CalendarDays size={14} aria-hidden="true" />
              {t("statActiveDays")}
            </dt>
            <dd>
              {new Intl.NumberFormat(locale).format(activePeriod.activeDays)}
            </dd>
          </div>
          <div>
            <dt>
              <Flame size={14} aria-hidden="true" />
              {t("statStreak")}
            </dt>
            <dd>{t("daysCount", { count: activePeriod.longestStreak })}</dd>
          </div>
          <div>
            <dt>
              <Award size={14} aria-hidden="true" />
              {t("statPeak")}
            </dt>
            <dd>
              {activePeriod.busiestDay
                ? `${activePeriod.busiestDay.count} (${formatShortDay(activePeriod.busiestDay.date, locale)})`
                : "0"}
            </dd>
          </div>
        </dl>
      )}
    </div>
  );
}
