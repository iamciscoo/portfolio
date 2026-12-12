"use client";
import { useState } from "react";
import Image from "next/image";
import { ArrowUpRight } from "lucide-react";
import type { Locale } from "@/i18n/routing";
import { l } from "@/lib/localize";
import {
  advisors,
  advisoryServices,
  challenges,
  consulting as c,
} from "./content";
import { DemoInquiry } from "../shared/demo-inquiry";
import "./match.css";
const outputs = [
  l(
    "A one-page map of the markets worth testing.",
    "Карта перспективных рынков на одной странице.",
    "Ramani ya ukurasa mmoja ya masoko ya kujaribu.",
    "Une carte des marchés à tester sur une page.",
    "Un mapa de una página con mercados por explorar.",
  ),
  l(
    "A handoff map showing owners and bottlenecks.",
    "Схема передачи задач с ответственными и узкими местами.",
    "Ramani ya majukumu na vikwazo vya kazi.",
    "Une carte des responsabilités et des points de blocage.",
    "Un esquema de responsables y cuellos de botella.",
  ),
  l(
    "A shortlist of tools ranked by business need.",
    "Список инструментов по приоритетам бизнеса.",
    "Orodha ya zana kwa mpangilio wa mahitaji ya biashara.",
    "Une sélection d’outils classés par priorité métier.",
    "Herramientas ordenadas según las necesidades del negocio.",
  ),
];
export function Match({ locale }: { locale: Locale }) {
  const [index, pick] = useState(0);
  const person = advisors[index];
  return (
    <section id="match" className="consulting-challenges">
      <div className="demo-wrap">
        <div>
          <h2>{c.challenges[locale]}</h2>
          {challenges.map((challenge, i) => (
            <button
              key={i}
              aria-pressed={i === index}
              className="north-choice"
              onClick={() => pick(i)}
            >
              <span>0{i + 1}</span>
              {challenge.title[locale]}
              <ArrowUpRight size={20} />
            </button>
          ))}
        </div>
        <div className="north-result">
          <div key={index} className="studio-enter" aria-live="polite">
            <span className="demo-label">
              {advisoryServices[index].name[locale]}
            </span>
            <h3>{outputs[index][locale]}</h3>
            <p>{challenges[index].body[locale]}</p>
            <div className="north-person">
              <Image
                alt=""
                width={66}
                height={66}
                src={"/images/demos/advisor-" + index + ".webp"}
              />
              <span>
                <b>{person.name}</b>
                {person.role[locale]}
              </span>
            </div>
          </div>
          <DemoInquiry
            kind="consult"
            initialMessage={
              challenges[index].title[locale] +
              " · " +
              person.name +
              " · " +
              outputs[index][locale]
            }
          />
        </div>
      </div>
    </section>
  );
}
