"use client";
import Image from "next/image";
import { useState } from "react";
import {
  Play,
  Square,
  Disc3,
  SkipBack,
  SkipForward,
  Check,
  Plus,
} from "lucide-react";
import type { Locale } from "@/i18n/routing";
import { l, text } from "@/lib/localize";
import { usePlayer, tracks } from "./player";
import { shillings } from "../shared/money";
import { Signoff } from "../shared/signoff";
import { useTranslations } from "next-intl";
import { Crate } from "./crate";
import { Meter } from "./meter";
import { shop } from "../shop/content";
import "./style.css";
import "./shelf.css";
export function RecordsSite({ locale }: { locale: Locale }) {
  const { active, current, play, analyser } = usePlayer();
  const [crate, setCrate] = useState<number[]>([]);
  const toggle = (i: number) =>
    setCrate((list) =>
      list.includes(i) ? list.filter((n) => n !== i) : [...list, i],
    );
  const t = useTranslations("demo");
  const shelf = l(
    "New pressings",
    "Новые издания",
    "Rekodi mpya",
    "Nouveaux vinyles",
    "Nuevos vinilos",
  )[locale];
  const room = l(
    "Listening room",
    "Зал прослушивания",
    "Chumba cha muziki",
    "Salon d’écoute",
    "Sala de escucha",
  )[locale];

  const currentTrack = tracks[current];
  const button = (i: number) => (
    <button
      key={i}
      aria-pressed={i === active}
      aria-label={(active === i ? stop : listen) + " " + tracks[i].title}
      onClick={() => play(i)}
    >
      <span>
        {active === i ? (
          <Square size={14} fill="currentColor" />
        ) : (
          <Play size={16} fill="currentColor" />
        )}
      </span>
      {tracks[i].title}
      <small>{tracks[i].tempo} BPM</small>
    </button>
  );
  const listen = text(
    l("Play", "Слушать", "Cheza", "Écouter", "Escuchar"),
    locale,
  );
  const stop = text(
    l("Stop", "Стоп", "Simamisha", "Arrêter", "Detener"),
    locale,
  );
  return (
    <div className="demo-site bs-records">
      <div className="demo-wrap">
        <header>
          <strong>
            <Disc3 /> B-SIDE
          </strong>

          <nav className="studio-links">
            <a href="#listen">{room}</a>
            <a href="#pressings">{shelf}</a>
            <a href="#store">{t("hours")}</a>
          </nav>
          <Crate {...{ locale, crate, toggle }} />
        </header>
        <section className="bs-stage" id="listen">
          <div className="bs-sleeve">
            <Image
              src="/images/demos/records.webp"
              alt=""
              fill
              sizes="(max-width:780px) 94vw, 52vw"
              loading="eager"
              fetchPriority="high"
            />
            <span>BS — 00{current + 1} &nbsp; / &nbsp; 33 ⅓ RPM</span>
          </div>
          <div className="bs-list">
            <div className="demo-label">
              {room} &nbsp; / &nbsp; 0{current + 1}
            </div>
            <h1 key={current} className="studio-enter">
              {currentTrack.title}
            </h1>
            <p>
              {currentTrack.artist} &nbsp; / &nbsp; {currentTrack.genre}
            </p>
            {tracks.map((_, i) => button(i))}
            <div className="bs-deck">
              <button
                onClick={() =>
                  play((current + tracks.length - 1) % tracks.length)
                }
                aria-label={
                  listen +
                  " · " +
                  tracks[(current + tracks.length - 1) % tracks.length].title
                }
              >
                <SkipBack size={18} />
              </button>
              <Meter key={current} active={active !== -1} analyser={analyser} />
              <button
                onClick={() => play((current + 1) % tracks.length)}
                aria-label={
                  listen + " · " + tracks[(current + 1) % tracks.length].title
                }
              >
                <SkipForward size={18} />
              </button>
            </div>
          </div>
        </section>
      </div>
      <section className="bs-stock" id="pressings">
        <div className="demo-wrap">
          <span className="demo-label">B-SIDE / Dar es Salaam</span>
          <h2>{shelf}</h2>
          <div className="bs-rack">
            {tracks.map((track, i) => (
              <article key={i}>
                <button
                  className="bs-cover"
                  aria-label={
                    track.artist + " · " + (i === active ? stop : listen)
                  }
                  aria-pressed={i === active}
                  onClick={() => play(i)}
                >
                  <Image
                    width={500}
                    height={500}
                    sizes="(max-width:700px) 75vw, 30vw"
                    alt=""
                    src={"/images/demos/vinyl-" + i + ".webp"}
                  />
                  <span>
                    {i === active ? <Square size={18} /> : <Play size={18} />}
                  </span>
                </button>
                <small>
                  BS–00{i + 1} / {track.genre}
                </small>
                <h3>{track.title}</h3>
                <div>
                  {track.artist} · {shillings(track.price, locale)}
                </div>
                <button
                  className="bs-add"
                  aria-pressed={crate.includes(i)}
                  onClick={() => toggle(i)}
                >
                  {crate.includes(i) ? <Check size={18} /> : <Plus size={18} />}{" "}
                  {crate.includes(i)
                    ? shop.remove[locale]
                    : l(
                        "Add to crate",
                        "В корзину",
                        "Weka kikapuni",
                        "Ajouter au bac",
                        "Añadir a la caja",
                      )[locale]}
                </button>
              </article>
            ))}
          </div>
          <Crate summary {...{ locale, crate, toggle }} />
        </div>
      </section>
      <section className="bs-shop demo-wrap" id="store">
        <Image
          src="/images/demos/vinyl-store.webp"
          width={500}
          height={500}
          sizes="(max-width:700px) 95vw, 45vw"
          alt=""
        />
        <div>
          <span className="demo-label">Masaki · Dar es Salaam</span>
          <h2>{t("hours")}</h2>
          {[
            [2, 5, "11:00 – 19:00"],
            [6, 0, "10:00 – 17:00"],
          ].map(([a, b, time]) => (
            <div key={a} className="bs-hours">
              {[a, b]
                .map((n) =>
                  new Date(Date.UTC(2026, 1, 1 + Number(n))).toLocaleDateString(
                    locale,
                    { weekday: "short", timeZone: "UTC" },
                  ),
                )
                .join(" – ")}
              <b>{time}</b>
            </div>
          ))}
        </div>
      </section>
      <Signoff brand="B-SIDE" />
    </div>
  );
}
