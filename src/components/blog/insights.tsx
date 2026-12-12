import { Link } from "@/i18n/navigation";
import "./insights.css";

type Stats = { views: number; reads: number; shares: number };
export type Report = Stats & {
  posts: Record<string, Stats>;
  daily: Record<string, number>;
  top: string | null;
};

export function Insights({
  report,
  now,
  days,
}: {
  report: Report | null;
  days: number;
  now: number;
}) {
  if (!report)
    return (
      <p className="insights-offline">
        Reading stats are unavailable. Your posts are still editable.
      </p>
    );
  const { views, reads, shares, daily, top } = report;
  const values = Array.from({ length: days }, (_, i) => {
    const date = new Date(now - (days - 1 - i) * 86400000)
      .toISOString()
      .slice(0, 10);
    return { date, n: daily[date] ?? 0 };
  });
  const peak = Math.max(1, ...values.map((v) => v.n));
  return (
    <section className="insights" aria-label="Blog readership">
      <div className="insight-title">
        <h2>Readership</h2>
        <div>
          {[7, 30].map((d) => (
            <Link
              key={d}
              aria-current={days === d ? "true" : undefined}
              href={"/admin?days=" + d}
            >
              {d} days
            </Link>
          ))}
        </div>
      </div>
      <dl>
        {[
          ["Article views", views],
          ["Reads", reads],
          ["Read rate", views ? Math.round((reads / views) * 100) + "%" : "—"],
          ["Share actions", shares],
        ].map(([label, n]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{n}</dd>
          </div>
        ))}
      </dl>
      <div
        className="reader-bars"
        role="img"
        aria-label={values
          .map((v) => v.date + " · " + v.n + " views")
          .join(", ")}
      >
        {values.map(({ date, n }) => (
          <span
            key={date}
            title={date + " · " + n + " views"}
            style={{ height: Math.max(3, (100 * n) / peak) + "%" }}
            data-empty={!n}
          />
        ))}
      </div>
      <div className="reader-range">
        <span>{values[0].date}</span>
        <span>Daily views · UTC</span>
        <span>Today</span>
      </div>
      {top && (
        <p>
          Most viewed · <strong>{top}</strong>
        </p>
      )}
      <details>
        <summary>How these numbers work</summary>
        <p>
          Each visible article visit counts once. An estimated read means the
          article was in view for 10 seconds and the reader reached 75% of it.
          Share actions count link copies and social link clicks. Repeat visits
          count. Signed-in editors are excluded. Comments and reactions below
          are lifetime totals.
        </p>
      </details>
    </section>
  );
}
