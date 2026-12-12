"use client";
import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import type { Locale } from "@/i18n/routing";
import Image from "next/image";
import { Check, Plus } from "lucide-react";
import { DemoInquiry } from "../shared/demo-inquiry";
import { shillings } from "../shared/money";
import "./tasting.css";
import { l, text } from "@/lib/localize";
import { menu } from "./content";
export function RestaurantMenu() {
  const [active, setActive] = useState("starters");
  const locale = useLocale() as Locale;
  const t = useTranslations("demo");
  const selected = menu.find((m) => m.id === active)!;
  const [picks, change] = useState<Record<string, number>>({});
  const choices = menu.flatMap((group) =>
    group.dishes[picks[group.id]] ? [group.dishes[picks[group.id]]] : [],
  );
  const total = shillings(
    choices.reduce((sum, dish) => sum + dish.price, 0),
    locale,
  );
  const tasting = l(
    "Your tasting menu",
    "Ваше сет-меню",
    "Menyu yako",
    "Votre menu dégustation",
    "Tu menú degustación",
  )[locale];
  const chosen = choices.map((d) => d.name[locale]).join(" · ");
  const photo = { starters: "food", mains: "catch", desserts: "panna" }[active];
  return (
    <>
      <div className="menu-tabs" role="group" aria-label={t("menu")}>
        {menu.map((category) => (
          <button
            key={category.id}
            aria-pressed={active === category.id}
            onClick={() => setActive(category.id)}
          >
            {text(category.title, locale)}
          </button>
        ))}
      </div>
      <div className="savour-menu">
        <div className="savour-plate">
          <Image
            key={active}
            className="studio-enter"
            fill
            sizes="(max-width:880px) 90vw,40vw"
            src={"/images/demos/" + photo + ".webp"}
            alt=""
          />
        </div>
        <div className="dish-list" aria-live="polite">
          {selected.dishes.map((dish, i) => (
            <article key={dish.name.en}>
              <button
                aria-label={tasting + " · " + dish.name[locale]}
                aria-pressed={picks[active] === i}
                onClick={() =>
                  change((prev) => ({
                    ...prev,
                    [active]: prev[active] === i ? -1 : i,
                  }))
                }
              >
                {picks[active] === i ? <Check size={18} /> : <Plus size={18} />}
              </button>
              <div>
                <h3>{text(dish.name, locale)}</h3>
                <p>{text(dish.description, locale)}</p>
              </div>
              <span className="dish-price">
                {dish.price.toLocaleString(locale)}
              </span>
            </article>
          ))}
        </div>
      </div>
      <div className="savour-picks">
        <div aria-live="polite">
          <h3>
            {tasting} · {choices.length}/3
          </h3>
          <p>
            {chosen ||
              l(
                "Choose one dish per course to plan your evening.",
                "Выберите по одному блюду из каждого раздела.",
                "Chagua mlo mmoja kutoka kila sehemu.",
                "Choisissez un plat par service pour votre soirée.",
                "Elige un plato por cada tiempo.",
              )[locale]}
          </p>
        </div>
        {choices.length > 0 && (
          <>
            <b>{total}</b>
            <DemoInquiry
              kind="reserve"
              initialMessage={chosen + " · " + total}
            />
          </>
        )}
      </div>
    </>
  );
}
