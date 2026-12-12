"use client";
import Image from "next/image";
import { useState } from "react";
import { l } from "@/lib/localize";
import type { Locale } from "@/i18n/routing";
import "./phases.css";
export const phases = [
  [
    l("Foundation", "Фундамент", "Msingi", "Fondations", "Cimientos"),
    l(
      "Set the building around the existing tree and mark the courtyard.",
      "Здание размещают вокруг дерева и размечают внутренний двор.",
      "Panga jengo kuzunguka mti uliopo na weka alama za ua.",
      "Implanter le bâtiment autour de l’arbre et délimiter le patio.",
      "Trazar el patio alrededor del árbol existente.",
    ),
  ],
  [
    l("Structure", "Каркас", "Fremu", "Structure", "Estructura"),
    l(
      "The frame establishes two floors and the deep shade of the terrace.",
      "Каркас задаёт два уровня и навес над террасой.",
      "Fremu inaunda ghorofa mbili na kivuli kwenye baraza.",
      "L’ossature dessine les deux niveaux et met la terrasse à l’ombre.",
      "La estructura define dos plantas y da sombra a la terraza.",
    ),
  ],
  [
    l("Enclosure", "Фасад", "Kuta", "Façade", "Fachada"),
    l(
      "Full-height glazing connects the living room to the garden.",
      "Остекление в пол соединяет гостиную с садом.",
      "Madirisha marefu yanaunganisha sebule na bustani.",
      "Les baies vitrées relient le salon au jardin.",
      "Los ventanales conectan la sala con el jardín.",
    ),
  ],
  [
    l("Handover", "Сдача", "Makabidhiano", "Livraison", "Entrega"),
    l(
      "Garden lights trace the path from the front steps to the courtyard.",
      "Подсветка ведёт от входных ступеней во двор.",
      "Taa za bustani zinaonyesha njia kutoka ngazini hadi uani.",
      "Les lumières du jardin balisent le chemin vers le patio.",
      "Las luces del jardín marcan el camino desde la entrada al patio.",
    ),
  ],
];
export function Phases({ locale }: { locale: Locale }) {
  const [phase, select] = useState(3);
  const heading = l(
    "The build sequence",
    "Этапы строительства",
    "Hatua za ujenzi",
    "Phases du chantier",
    "Etapas de la obra",
  )[locale];
  return (
    <section className="fw-sequence" id="sequence">
      <div className="demo-wrap">
        <div className="fw-stage">
          <Image
            key={phase}
            className="studio-enter"
            src={"/images/demos/build-" + phase + ".webp"}
            alt={phases[phase][0][locale]}
            width={758}
            height={502}
            sizes="(max-width:820px) 90vw,54vw"
          />
          <span>FW—02 / 0{phase + 1}</span>
        </div>
        <div>
          <span className="demo-label">
            Dar es Salaam &nbsp; / &nbsp; FW–02
          </span>
          <h2>{heading}</h2>
          {phases.map(([name], i) => (
            <button
              key={i}
              onClick={() => select(i)}
              aria-pressed={i === phase}
            >
              <span>0{i + 1}</span>
              {name[locale]}
              <span>{phase === i ? "●" : "○"}</span>
            </button>
          ))}
          <p aria-live="polite">{phases[phase][1][locale]}</p>
        </div>
      </div>
    </section>
  );
}
