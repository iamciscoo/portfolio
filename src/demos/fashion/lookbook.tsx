"use client";
import { useState } from "react";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { Bookmark, Check } from "lucide-react";
import type { Locale } from "@/i18n/routing";
import { l } from "@/lib/localize";
import { fashion as c, shoots } from "./content";
import { DemoInquiry } from "../shared/demo-inquiry";
import "./lookbook.css";

const looks = shoots.slice(0, 3);
export function Lookbook({ locale }: { locale: Locale }) {
  const t = useTranslations("demo");
  const [frame, setFrame] = useState(0);
  const [mono, tone] = useState(true);
  const [saved, save] = useState<number[]>([]);
  const look = looks[frame];
  const shortlist = l(
    "Shortlist",
    "Избранное",
    "Zilizochaguliwa",
    "Sélection",
    "Selección",
  )[locale];
  const names = saved.map((i) => looks[i].title[locale]).join(" / ");
  return (
    <section id="campaign" className="fashion-campaign demo-wrap">
      <div className="demo-image">
        <Image
          key={frame}
          className="studio-enter"
          src={look.image}
          alt={look.title[locale]}
          fill
          style={{ filter: mono ? "grayscale(1)" : "none" }}
          sizes="(max-width: 650px) 90vw, 50vw"
        />
        <button
          aria-pressed={mono}
          className="amara-tone"
          onClick={() => tone(!mono)}
        >
          {
            l(
              "Black & white",
              "Чёрно-белое",
              "Nyeusi na nyeupe",
              "Noir et blanc",
              "Blanco y negro",
            )[locale]
          }{" "}
          {mono ? "✓" : "○"}
        </button>
      </div>
      <div>
        <span className="demo-label">
          03 / {t("projects")} &nbsp; · &nbsp; 0{frame + 1} — 03
        </span>
        <div aria-live="polite">
          <h2>{frame === 0 ? c.campaign[locale] : look.title[locale]}</h2>
          <p>
            {frame === 0 ? c.campaignBody[locale] : look.description[locale]}
          </p>
        </div>
        <div className="amara-strip">
          {looks.map((item, i) => (
            <button
              key={i}
              onClick={() => setFrame(i)}
              aria-pressed={i === frame}
              aria-label={item.title[locale]}
            >
              <Image
                width={130}
                height={170}
                alt=""
                sizes="120px"
                src={item.image}
              />
              {saved.includes(i) && <Check size={18} />}
            </button>
          ))}
        </div>
        <button
          className="amara-pin"
          aria-pressed={saved.includes(frame)}
          onClick={() =>
            save((old) =>
              old.includes(frame)
                ? old.filter((i) => i !== frame)
                : [...old, frame],
            )
          }
        >
          <Bookmark
            size={18}
            fill={saved.includes(frame) ? "currentColor" : "none"}
          />
          {shortlist} ({saved.length})
        </button>
        {saved.length > 0 && <p>{names}</p>}
        <DemoInquiry kind="book" initialMessage={names || look.title[locale]} />
      </div>
    </section>
  );
}
