"use client";
import { useState } from "react";
import Image from "next/image";
import { Flower2, Minus, Plus, RotateCcw } from "lucide-react";
import type { Locale } from "@/i18n/routing";
import { l, text } from "@/lib/localize";
import "./style.css";
import "./atelier.css";
import { Signoff } from "../shared/signoff";
import { shillings } from "../shared/money";
import { Gift } from "./gift";
const arrangements = [
  { name: "Sole", counts: [9, 0, 0] },
  { name: "Bianca", counts: [0, 0, 16] },
  { name: "Amore", counts: [0, 10, 5] },
];

const flowers = [
  {
    name: l(
      "Iceland poppy",
      "Исландский мак",
      "Poppy",
      "Pavot d’Islande",
      "Amapola islandesa",
    ),
    tone: "#e65f36",
    price: 4500,
  },
  {
    name: l("Cosmos", "Космея", "Kosmosi", "Cosmos", "Cosmos"),
    tone: "#762037",
    price: 3000,
  },
  {
    name: l(
      "Sweet pea",
      "Душистый горошек",
      "Mbaazi tamu",
      "Pois de senteur",
      "Guisante de olor",
    ),
    tone: "#fff7dd",
    price: 2500,
  },
];
const initial = [5, 3, 4];
export function FlowersSite({ locale }: { locale: Locale }) {
  const [counts, set] = useState(initial);
  const stems = counts.reduce((sum, n) => sum + n, 0);
  const amount = (list: number[]) =>
    list.reduce((sum, n, i) => sum + n * flowers[i].price, 0);
  const listStems = (list: number[]) =>
    list
      .map((n, j) => (n ? n + " × " + flowers[j].name[locale] : ""))
      .filter(Boolean)
      .join(" · ");
  const total = amount(counts);
  const price = (n: number) => shillings(n, locale);
  const [chosen, select] = useState(-1);

  const collection = l("Bouquets", "Букеты", "Mashada", "Bouquets", "Ramos")[
    locale
  ];
  const gift = l("Gift note", "Открытка", "Kadi", "Carte cadeau", "Tarjeta")[
    locale
  ];
  const customize = l(
    "Arrange",
    "Собрать",
    "Panga",
    "Composer",
    "Personalizar",
  )[locale];
  const choose = (i: number) => {
    select(i);
    set(arrangements[i]?.counts ?? initial);
  };

  const change = (index: number, delta: number) =>
    set((old) => old.map((n, i) => (i === index ? n + delta : n)));
  return (
    <div className="demo-site fiora">
      <div className="demo-wrap">
        <header>
          <nav className="studio-links">
            <a href="#bouquets">{collection}</a>
            <a href="#note">{gift}</a>
          </nav>
          <strong>Fiora</strong>
          <span className="fiora-city">
            Dar es Salaam <Flower2 size={28} strokeWidth={1.2} />
          </span>
        </header>
        <section className="fiora-builder" id="arrange">
          <div className="fiora-picture">
            <Image
              key={chosen}
              className="studio-enter"
              src={
                chosen < 0
                  ? "/images/demos/flowers.webp"
                  : "/images/demos/fiora-" + chosen + ".webp"
              }
              fill
              alt=""
              sizes="(max-width:780px) 94vw, 52vw"
              loading="eager"
              fetchPriority="high"
            />
          </div>
          <div className="fiora-copy">
            <span className="demo-label">
              {text(
                l(
                  "The flower counter",
                  "Цветочная лавка",
                  "Duka la maua",
                  "Le comptoir floral",
                  "La floristería",
                ),
                locale,
              )}
            </span>
            <h1>
              {arrangements[chosen]?.name ??
                text(
                  l(
                    "Make it yours.",
                    "Ваш букет.",
                    "Shada lako.",
                    "Votre bouquet.",
                    "Tu ramo.",
                  ),
                  locale,
                )}
            </h1>
            <p>
              {text(
                l(
                  "Choose up to 30 stems for a hand-tied bouquet. A ribbon and a note are included.",
                  "Выберите до 30 цветов. Лента и открытка входят в стоимость.",
                  "Chagua hadi maua 30 kwa shada lako. Utepe na kadi vimejumuishwa.",
                  "Choisissez jusqu’à 30 tiges. Ruban et petit mot inclus.",
                  "Elige hasta 30 flores. Incluimos una cinta y una tarjeta.",
                ),
                locale,
              )}
            </p>
            {flowers.map((flower, i) => {
              const name = text(flower.name, locale);
              return (
                <div className="fiora-line" key={name}>
                  <span style={{ background: flower.tone }} />
                  <div>
                    {name}
                    <small>{price(flower.price)}</small>
                  </div>
                  <button
                    aria-label={"− " + name}
                    disabled={!counts[i]}
                    onClick={() => change(i, -1)}
                  >
                    <Minus size={16} />
                  </button>
                  <b>{counts[i]}</b>
                  <button
                    aria-label={"+ " + name}
                    disabled={stems >= 30}
                    onClick={() => change(i, 1)}
                  >
                    <Plus size={16} />
                  </button>
                </div>
              );
            })}
            <div className="fiora-total" role="status">
              <span>✳ × {stems}</span>
              <strong>{price(total)}</strong>
            </div>
            <div className="fiora-options">
              <button className="fiora-reset" onClick={() => choose(-1)}>
                <RotateCcw size={15} />
                {text(
                  l(
                    "Reset bouquet",
                    "Начать заново",
                    "Anza upya",
                    "Réinitialiser",
                    "Restablecer",
                  ),
                  locale,
                )}
              </button>
              <a href="#note">{gift} ↓</a>
            </div>
          </div>
        </section>
        <section className="fiora-collection" id="bouquets">
          <span className="demo-label">Fiora · 01 — 03</span>
          <h2>{collection}</h2>
          <div>
            {arrangements.map(({ name, counts: list }, i) => (
              <a key={name} href="#arrange" onClick={() => choose(i)}>
                <div>
                  <Image
                    src={"/images/demos/fiora-" + i + ".webp"}
                    width={600}
                    height={600}
                    sizes="(max-width:680px) 90vw, 30vw"
                    alt=""
                  />
                </div>
                <h3>{name}</h3>
                <span>{listStems(list)}</span>
                <b>
                  {customize} ↗ <span>{price(amount(list))}</span>
                </b>
              </a>
            ))}
          </div>
        </section>
      </div>
      <Gift {...{ locale, gift, stems, total }} contents={listStems(counts)} />
      <Signoff brand="Fiora" />
    </div>
  );
}
