export type ContributionLevel = 0 | 1 | 2 | 3 | 4;

export interface ContributionDay {
  date: string;
  count: number;
  level: ContributionLevel;
}

export interface ContributionWeek {
  days: (ContributionDay | null)[];
}

export interface GitHubContributionPeriod {
  id: string;
  total: number;
  activeDays: number;
  longestStreak: number;
  busiestDay: { date: string; count: number } | null;
  startDate: string;
  endDate: string;
  weeks: ContributionWeek[];
}

const GITHUB_HEADERS = {
  "User-Agent": "cisco-portfolio",
  "X-Requested-With": "XMLHttpRequest",
  Accept: "text/html",
};

function clampLevel(raw: string | undefined): ContributionLevel {
  const n = Number(raw);
  if (n === 1 || n === 2 || n === 3 || n === 4) return n;
  return 0;
}

function parseTooltipCount(tip: string | undefined, level: ContributionLevel): number {
  if (!tip) return level > 0 ? level : 0;
  const trimmed = tip.trim();
  if (/^no\s+contributions/i.test(trimmed)) return 0;
  const match = trimmed.match(/^(\d[\d,]*)\s+contribution/i);
  if (match) return Number(match[1].replaceAll(",", ""));
  return level > 0 ? level : 0;
}

function extractAttr(tag: string, name: string): string | undefined {
  const match = tag.match(new RegExp(`\\b${name}="([^"]*)"`));
  return match?.[1];
}

function buildWeeks(days: ContributionDay[]): ContributionWeek[] {
  if (days.length === 0) return [];
  const weeks: ContributionWeek[] = [];
  let current: (ContributionDay | null)[] = new Array(7).fill(null);

  for (const day of days) {
    const weekday = new Date(`${day.date}T00:00:00Z`).getUTCDay();
    if (weekday === 0 && current.some((slot) => slot !== null)) {
      weeks.push({ days: current });
      current = new Array(7).fill(null);
    }
    current[weekday] = day;
  }

  if (current.some((slot) => slot !== null)) {
    weeks.push({ days: current });
  }
  return weeks;
}

export function parseContributionCalendarHtml(
  html: string,
  id: string,
): GitHubContributionPeriod | null {
  const tooltips = new Map<string, string>();
  const tipRegex = /<tool-tip[^>]*\bfor="([^"]+)"[^>]*>([^<]+)<\/tool-tip>/g;
  for (const match of html.matchAll(tipRegex)) {
    tooltips.set(match[1], match[2]);
  }

  const dayMap = new Map<string, ContributionDay>();
  const tdRegex = /<td\b[^>]*\bContributionCalendar-day\b[^>]*>/g;
  for (const match of html.matchAll(tdRegex)) {
    const tag = match[0];
    const date = extractAttr(tag, "data-date");
    if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) continue;
    const level = clampLevel(extractAttr(tag, "data-level"));
    const cellId = extractAttr(tag, "id");
    const count = parseTooltipCount(cellId ? tooltips.get(cellId) : undefined, level);
    dayMap.set(date, { date, count, level });
  }

  if (dayMap.size === 0) return null;

  const days = [...dayMap.values()].sort((a, b) => a.date.localeCompare(b.date));
  const dailySum = days.reduce((sum, day) => sum + day.count, 0);
  const headerMatch = html.match(/([\d,]+)\s+contributions?\s+in/i);
  const headerTotal = headerMatch
    ? Number(headerMatch[1].replaceAll(",", ""))
    : null;
  const total = headerTotal !== null && Number.isFinite(headerTotal)
    ? Math.max(headerTotal, dailySum)
    : dailySum;

  let activeDays = 0;
  let longestStreak = 0;
  let currentStreak = 0;
  let busiestDay: { date: string; count: number } | null = null;

  for (const day of days) {
    const active = day.count > 0 || day.level > 0;
    if (active) {
      activeDays += 1;
      currentStreak += 1;
      if (currentStreak > longestStreak) longestStreak = currentStreak;
    } else {
      currentStreak = 0;
    }
    if (day.count > 0 && (!busiestDay || day.count > busiestDay.count)) {
      busiestDay = { date: day.date, count: day.count };
    }
  }

  return {
    id,
    total,
    activeDays,
    longestStreak,
    busiestDay,
    startDate: days[0].date,
    endDate: days[days.length - 1].date,
    weeks: buildWeeks(days),
  };
}

async function fetchPeriod(
  username: string,
  id: string,
  query = "",
): Promise<GitHubContributionPeriod | null> {
  const url = `https://github.com/users/${encodeURIComponent(username)}/contributions${query}`;
  try {
    const response = await fetch(url, {
      headers: GITHUB_HEADERS,
      next: { revalidate: 3600 },
      signal: AbortSignal.timeout(4500),
    });
    if (!response.ok) return null;
    const html = await response.text();
    return parseContributionCalendarHtml(html, id);
  } catch {
    return null;
  }
}

export async function getGitHubContributions(
  username = "iamciscoo",
  firstYear = 2025,
): Promise<GitHubContributionPeriod[]> {
  const currentYear = new Date().getUTCFullYear();
  const years: number[] = [];
  for (let year = currentYear; year >= firstYear; year -= 1) {
    years.push(year);
  }

  const jobs: Array<Promise<GitHubContributionPeriod | null>> = [
    fetchPeriod(username, "last"),
    ...years.map((year) =>
      fetchPeriod(
        username,
        String(year),
        `?from=${year}-01-01&to=${year}-12-31`,
      ),
    ),
  ];

  const settled = await Promise.all(jobs);
  return settled.filter(
    (period): period is GitHubContributionPeriod => period !== null,
  );
}
