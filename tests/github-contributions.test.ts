import { describe, it, expect } from "vitest";
import { parseContributionCalendarHtml } from "@/lib/github-contributions";

const sampleHtml = `
<div>
  <h2>42 contributions in the last year</h2>
  <table>
    <tbody>
      <tr>
        <td id="day-0" data-date="2026-11-22" data-level="0" class="ContributionCalendar-day"></td>
        <td id="day-1" data-date="2026-11-23" data-level="2" class="ContributionCalendar-day"></td>
        <td id="day-2" data-date="2026-11-24" data-level="4" class="ContributionCalendar-day"></td>
        <td id="day-3" data-date="2026-11-25" data-level="1" class="ContributionCalendar-day"></td>
        <td id="day-4" data-date="2026-11-26" data-level="0" class="ContributionCalendar-day"></td>
        <td id="day-5" data-date="2026-11-27" data-level="3" class="ContributionCalendar-day"></td>
      </tr>
    </tbody>
  </table>
  <tool-tip for="day-0">No contributions on November 22nd.</tool-tip>
  <tool-tip for="day-1">7 contributions on November 23rd.</tool-tip>
  <tool-tip for="day-2">23 contributions on November 24th.</tool-tip>
  <tool-tip for="day-3">1 contribution on November 25th.</tool-tip>
  <tool-tip for="day-4">No contributions on November 26th.</tool-tip>
  <tool-tip for="day-5">11 contributions on November 27th.</tool-tip>
</div>
`;

describe("parseContributionCalendarHtml", () => {
  it("parses daily counts, streaks, busiest day, and Sunday-first weeks", () => {
    const parsed = parseContributionCalendarHtml(sampleHtml, "last");
    expect(parsed).not.toBeNull();
    expect(parsed?.id).toBe("last");
    expect(parsed?.total).toBe(42);
    expect(parsed?.activeDays).toBe(4);
    expect(parsed?.longestStreak).toBe(3);
    expect(parsed?.busiestDay).toEqual({ date: "2026-11-24", count: 23 });
    expect(parsed?.startDate).toBe("2026-11-22");
    expect(parsed?.endDate).toBe("2026-11-27");
    expect(parsed?.weeks).toHaveLength(1);
    expect(parsed?.weeks[0].days[0]?.date).toBe("2026-11-22"); // Sunday
    expect(parsed?.weeks[0].days[2]?.count).toBe(23); // Tuesday
    expect(parsed?.weeks[0].days[6]).toBeNull(); // Saturday
  });

  it("handles attributes in arbitrary order and comma totals", () => {
    const html = `
      <h2>1,240 contributions in 2026</h2>
      <td class="ContributionCalendar-day" data-level="4" id="c-1" data-date="2026-01-01"></td>
      <tool-tip for="c-1">1,005 contributions on January 1st.</tool-tip>
    `;
    const parsed = parseContributionCalendarHtml(html, "2026");
    expect(parsed?.total).toBe(1240);
    expect(parsed?.busiestDay).toEqual({ date: "2026-01-01", count: 1005 });
    expect(parsed?.weeks[0].days[4]?.date).toBe("2026-01-01"); // Thursday
  });

  it("returns null when no calendar days exist", () => {
    expect(parseContributionCalendarHtml("<div>empty</div>", "last")).toBeNull();
  });
});
