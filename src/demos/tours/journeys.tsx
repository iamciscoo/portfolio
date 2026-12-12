"use client";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { Plus } from "lucide-react";
import type { Locale } from "@/i18n/routing";
import Image from "next/image";
import { l, text } from "@/lib/localize";
import { DemoInquiry } from "../shared/demo-inquiry";
import { tours as c, trips } from "./content";
export function TourJourneys({ locale }: { locale: Locale }) {
  const t = useTranslations("demo");
  const [filter, setFilter] = useState("all");
  const [party, setParty] = useState(2);
  const [included, change] = useState<string[]>([]);
  const chosen = trips.filter((trip) => included.includes(trip.id));
  const route = l(
    "My route",
    "Мой маршрут",
    "Njia yangu",
    "Mon parcours",
    "Mi ruta",
  )[locale];
  const budget = l(
    "Sample budget",
    "Примерный бюджет",
    "Makadirio",
    "Budget indicatif",
    "Presupuesto orientativo",
  )[locale];
  const days = chosen.reduce((n, trip) => n + trip.days, 0);
  const total = party * chosen.reduce((n, trip) => n + trip.rate, 0);
  const plan = [
    chosen.map((trip) => trip.title[locale]).join(" + "),
    t("guests") + " " + party,
    days + " " + c.days[locale],
    "USD " + total,
  ].join(" · ");
  const categories = [
    ...new Set(trips.map((trip) => text(trip.category, locale))),
  ];
  return (
    <section className="safiri-journeys demo-wrap" id="journeys">
      <span className="demo-label">{text(c.explore, locale)}</span>
      <h2>{text(c.journeys, locale)}</h2>
      <div className="collection-filters" role="group" aria-label={t("filter")}>
        {["all", ...categories].map((category) => (
          <button
            key={category}
            aria-pressed={filter === category}
            onClick={() => setFilter(category)}
          >
            {category === "all" ? t("all") : category}
          </button>
        ))}
      </div>
      <div className="safiri-trips">
        {trips
          .filter(
            (trip) =>
              filter === "all" || text(trip.category, locale) === filter,
          )
          .map((trip) => (
            <article className="studio-enter" key={trip.id}>
              <div className="safiri-window">
                <Image
                  src={"/images/demos/" + trip.id + ".webp"}
                  alt=""
                  width={758}
                  height={502}
                  sizes="(max-width:970px) 90vw,32vw"
                />
              </div>
              <div className="safiri-duration">
                <strong>{trip.days}</strong>
                <span>{text(c.days, locale)}</span>
              </div>
              <div>
                <span className="demo-label">
                  {text(trip.category, locale)}
                </span>
                <h3>{text(trip.title, locale)}</h3>
                <p>{text(trip.body, locale)}</p>
                <details>
                  <summary>
                    {text(c.itinerary, locale)}
                    <Plus size={18} />
                  </summary>
                  <p>{text(trip.itinerary, locale)}</p>
                </details>
              </div>
              <div className="safiri-actions">
                <DemoInquiry
                  kind="book"
                  label={text(c.plan, locale)}
                  initialMessage={text(trip.title, locale)}
                />
                <button
                  aria-pressed={included.includes(trip.id)}
                  onClick={() =>
                    change((prev) =>
                      prev.includes(trip.id)
                        ? prev.filter((id) => id !== trip.id)
                        : [...prev, trip.id],
                    )
                  }
                >
                  {included.includes(trip.id) ? "✓" : "+"} {route} · USD{" "}
                  {trip.rate}
                </button>
              </div>
            </article>
          ))}
      </div>
      <div className="safiri-plan">
        <div>
          <span className="demo-label">{route}</span>
          <h3>
            {chosen.length
              ? chosen.map((trip) => trip.category[locale]).join(" → ")
              : l(
                  "Combine two journeys",
                  "Объедините маршруты",
                  "Unganisha safari mbili",
                  "Combinez deux voyages",
                  "Combina dos viajes",
                )[locale]}
          </h3>
          <span>
            {
              l(
                "Add a route above. Prices are per person.",
                "Добавьте маршрут выше. Цены указаны за человека.",
                "Ongeza njia hapo juu. Bei ni kwa mtu mmoja.",
                "Ajoutez un parcours ci-dessus. Prix par personne.",
                "Añade una ruta arriba. Precios por persona.",
              )[locale]
            }
          </span>
        </div>
        <label>
          {t("guests")}
          <select
            value={party}
            onChange={(e) => setParty(Number(e.target.value))}
          >
            {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
              <option key={n}>{n}</option>
            ))}
          </select>
        </label>
        <div aria-live="polite">
          <span>{budget}</span>
          <b>
            {days} {c.days[locale]} · USD {total.toLocaleString(locale)}
          </b>
        </div>
        {days > 0 && (
          <DemoInquiry kind="book" initialMessage={plan} label={route} />
        )}
      </div>
    </section>
  );
}
