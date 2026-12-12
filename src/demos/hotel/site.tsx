"use client";
import Image from "next/image";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { Sun, ArrowDownRight, Check, Users, Maximize2 } from "lucide-react";
import { l } from "@/lib/localize";
import type { Locale } from "@/i18n/routing";
import { DemoInquiry } from "../shared/demo-inquiry";
import { Signoff } from "../shared/signoff";
import "./style.css";

const rooms = [
  {
    name: "Bustani",
    area: 36,
    rate: 165,
    max: 2,
    description: l(
      "A quiet garden courtyard and a hand-carved four-poster bed.",
      "Тихий сад и резная кровать с балдахином.",
      "Ua wa bustani tulivu na kitanda kilichochongwa kwa mkono.",
      "Un jardin paisible et un lit à baldaquin sculpté à la main.",
      "Un patio tranquilo y una cama con dosel tallada a mano.",
    ),
  },
  {
    name: "Bahari",
    area: 68,
    rate: 245,
    max: 3,
    description: l(
      "An open lounge above the palms, with a terrace facing the ocean.",
      "Гостиная над пальмами с террасой у океана.",
      "Sebule juu ya minazi na roshani inayoelekea baharini.",
      "Un salon au-dessus des palmiers et une terrasse face à l’océan.",
      "Un salón sobre las palmeras y una terraza frente al océano.",
    ),
  },
  {
    name: "Kisiwa",
    area: 120,
    rate: 420,
    max: 4,
    description: l(
      "Two bedrooms, a private pool and a path straight to the sand.",
      "Две спальни, собственный бассейн и дорожка к пляжу.",
      "Vyumba viwili, bwawa binafsi na njia ya kwenda ufukweni.",
      "Deux chambres, une piscine privée et un accès direct à la plage.",
      "Dos dormitorios, piscina privada y acceso directo a la playa.",
    ),
  },
];
export function HotelSite({ locale }: { locale: Locale }) {
  const t = useTranslations("demo");
  const [index, select] = useState(0);
  const [guests, setGuests] = useState(2);
  const [nights, setNights] = useState(3);
  const [sail, setSail] = useState(false);
  function changeRoom(i: number) {
    select(i);
    setGuests((current) => Math.min(current, rooms[i].max));
  }
  const room = rooms[index];
  const title = l(
    "Rooms & villas",
    "Номера и виллы",
    "Vyumba na vila",
    "Chambres et villas",
    "Habitaciones y villas",
  )[locale];
  const sea = l(
    "Sunset sail",
    "Под парусом на закате",
    "Safari ya jioni",
    "Voile au couchant",
    "Paseo al atardecer",
  )[locale];
  const stay = l(
    "Plan your stay",
    "Спланировать отдых",
    "Panga likizo",
    "Planifier le séjour",
    "Planifica tu estancia",
  )[locale];
  const night = l("night", "ночь", "usiku", "nuit", "noche")[locale];
  const duration = l("Nights", "Ночей", "Usiku", "Nuits", "Noches")[locale];
  const estimate = l(
    "Estimated stay",
    "Стоимость отдыха",
    "Makadirio",
    "Estimation",
    "Estimación",
  )[locale];
  const cost = room.rate * nights + (sail ? 55 * guests : 0);
  return (
    <div className="demo-site nuru">
      <div className="nuru-hero">
        <Image
          src="/images/demos/hotel.webp"
          alt=""
          fill
          sizes="100vw"
          loading="eager"
          fetchPriority="high"
        />
        <header className="demo-wrap">
          <strong>
            <Sun size={32} strokeWidth={1.2} /> Nuru
          </strong>
          <nav className="studio-links">
            <a href="#rooms">{title}</a>
            <a href="#sail">{sea}</a>
          </nav>
          <a href="#stay" className="demo-button">
            {stay}
          </a>
        </header>
        <div className="demo-wrap">
          <span className="demo-label">Jambiani · Zanzibar</span>
          <h1>
            {
              l(
                "At the water’s edge.",
                "У кромки воды.",
                "Kando ya bahari.",
                "Au bord de l’eau.",
                "A orillas del mar.",
              )[locale]
            }
          </h1>
          <a href="#rooms">
            {title}
            <ArrowDownRight />
          </a>
        </div>
      </div>
      <section className="nuru-rooms demo-wrap" id="rooms">
        <span className="demo-label">Nuru / Zanzibar</span>
        <h2>{title}</h2>
        <div>
          {rooms.map((r, i) => (
            <button
              key={i}
              aria-pressed={i === index}
              onClick={() => {
                changeRoom(i);
              }}
            >
              <div>
                <Image
                  src={"/images/demos/room-" + i + ".webp"}
                  alt=""
                  width={758}
                  height={502}
                  sizes="(max-width:760px) 94vw, 32vw"
                />
                <span>{index === i ? <Check /> : "0" + (i + 1)}</span>
              </div>
              <b>{r.name}</b>
              <small>
                <Maximize2 size={15} />
                {r.area} m² <Users size={15} />
                {r.max}
                <em>
                  ${r.rate} / {night}
                </em>
              </small>
              <span>{r.description[locale]}</span>
            </button>
          ))}
        </div>
      </section>
      <section className="nuru-sea" id="sail">
        <div className="demo-wrap">
          <Image
            src="/images/demos/dhow.webp"
            width={758}
            height={502}
            sizes="(max-width:760px) 94vw, 50vw"
            alt=""
          />
          <div>
            <span className="demo-label">17:00 — 19:00</span>
            <h2>{sea}</h2>
            <p>
              {
                l(
                  "Join the crew for two hours on a wooden dhow. Spiced tea and fresh fruit are served on deck.",
                  "Два часа на деревянной лодке дау. На палубе подают чай со специями и свежие фрукты.",
                  "Safiri kwa saa mbili kwenye jahazi la mbao. Furahia chai ya viungo na matunda safi.",
                  "Deux heures à bord d’un boutre en bois. Thé épicé et fruits frais sur le pont.",
                  "Dos horas en un velero de madera con té especiado y fruta fresca a bordo.",
                )[locale]
              }
            </p>
            <label>
              <input
                type="checkbox"
                checked={sail}
                onChange={(e) => setSail(e.target.checked)}
              />
              {sea} · $55 × {guests}
            </label>
          </div>
        </div>
      </section>
      <section className="demo-wrap nuru-plan" id="stay">
        <h2>{stay}</h2>
        <div className="nuru-fields">
          <label>
            {title}
            <select
              value={index}
              onChange={(e) => {
                const i = Number(e.target.value);
                changeRoom(i);
              }}
            >
              {rooms.map((r, i) => (
                <option key={i} value={i}>
                  {r.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            {t("guests")}
            <select
              value={guests}
              onChange={(e) => setGuests(Number(e.target.value))}
            >
              {Array.from({ length: room.max }, (_, i) => (
                <option key={i}>{i + 1}</option>
              ))}
            </select>
          </label>
          <label>
            {duration}
            <select
              value={nights}
              onChange={(e) => setNights(Number(e.target.value))}
            >
              {Array.from({ length: 30 }, (_, i) => (
                <option key={i}>{i + 1}</option>
              ))}
            </select>
          </label>
        </div>
        <div className="nuru-bill">
          <div aria-live="polite">
            <span>
              {room.name} · ${room.rate} × {nights}{" "}
              {sail && " + " + sea + " $55 × " + guests}
            </span>
            <b>
              {estimate} · USD {cost.toLocaleString(locale)}
            </b>
          </div>
          <DemoInquiry
            kind="book"
            nights={nights}
            initialMessage={[
              room.name,
              t("guests") + " " + guests,
              duration + " " + nights,
              sail ? sea : "",
              "USD " + cost,
            ]
              .filter(Boolean)
              .join(" · ")}
          />
        </div>
      </section>
      <Signoff brand="Nuru · Zanzibar" />
    </div>
  );
}
