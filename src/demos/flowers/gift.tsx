import * as Dialog from "@radix-ui/react-dialog";
import { useTranslations } from "next-intl";

import Image from "next/image";
import { useState } from "react";
import { X, Flower2 } from "lucide-react";
import type { Locale } from "@/i18n/routing";
import { l } from "@/lib/localize";
import { shillings } from "../shared/money";
export function Gift({
  locale,
  gift,
  stems,
  contents,
  total,
}: {
  locale: Locale;
  gift: string;
  contents: string;
  stems: number;
  total: number;
}) {
  const t = useTranslations("demo");
  const review = l(
    "Review bouquet",
    "Посмотреть букет",
    "Kagua shada",
    "Vérifier le bouquet",
    "Revisar el ramo",
  )[locale];
  const [note, setNote] = useState("");
  const [delivery, deliver] = useState(false);
  const fee = delivery && stems ? 7000 : 0;
  const due = shillings(total + fee, locale);
  const options = [
    l(
      "Studio pickup",
      "Самовывоз",
      "Chukua dukani",
      "Retrait à l’atelier",
      "Recogida en tienda",
    ),
    l(
      "Local delivery",
      "Доставка по городу",
      "Usafirishaji mjini",
      "Livraison locale",
      "Entrega local",
    ),
  ];
  return (
    <section className="fiora-gift" id="note">
      <div className="demo-wrap">
        <div className="fiora-desk">
          <Image
            alt=""
            fill
            sizes="(max-width:760px) 94vw, 48vw"
            src="/images/demos/florist.webp"
          />
          <div>
            <Flower2 size={26} strokeWidth={1.2} />
            {note.trim() ||
              l(
                "With love,",
                "С любовью,",
                "Kwa upendo,",
                "Avec amour,",
                "Con cariño,",
              )[locale]}
            <small>Fiora</small>
          </div>
        </div>
        <div>
          <span className="demo-label">Fiora · Dar es Salaam</span>
          <h2>
            <label htmlFor="fiora-message">{gift}</label>
          </h2>
          <textarea
            id="fiora-message"
            rows={3}
            value={note}
            maxLength={120}
            onChange={(e) => setNote(e.target.value)}
          />
          <small>{note.length} / 120</small>
          <div className="fiora-choice">
            {options.map((option, i) => (
              <button
                key={i}
                aria-pressed={delivery === !!i}
                onClick={() => deliver(!!i)}
              >
                {option[locale]}
                <small>+ {shillings(i ? 7000 : 0, locale)}</small>
              </button>
            ))}
          </div>
          <div className="fiora-summary" aria-live="polite">
            <a href="#arrange">✳ × {stems} ↑</a>
            <strong>{due}</strong>
          </div>
          <Dialog.Root>
            <Dialog.Trigger className="fiora-review" disabled={!stems}>
              {review} ↗
            </Dialog.Trigger>
            <Dialog.Portal>
              <Dialog.Overlay className="dialog-overlay" />
              <Dialog.Content className="dialog-content fiora-receipt">
                <Dialog.Close
                  className="icon-button dialog-close"
                  aria-label={t("close")}
                >
                  <X />
                </Dialog.Close>
                <Dialog.Title>Fiora</Dialog.Title>
                <Dialog.Description>{t("label")}</Dialog.Description>
                <p>{contents}</p>
                {note.trim() && <blockquote>{note}</blockquote>}
                <div>
                  <span>{options[Number(delivery)][locale]}</span>
                  <span>{shillings(fee, locale)}</span>
                </div>
                <div>
                  <span>✳ × {stems}</span>
                  <strong>{due}</strong>
                </div>
                <Dialog.Close className="fiora-review">
                  {t("close")}
                </Dialog.Close>
              </Dialog.Content>
            </Dialog.Portal>
          </Dialog.Root>
          <details>
            <summary>
              {
                l(
                  "Caring for your bouquet",
                  "Уход за букетом",
                  "Kutunza maua",
                  "Entretenir son bouquet",
                  "Cuida tu ramo",
                )[locale]
              }
            </summary>
            <p>
              {
                l(
                  "Trim the stems at an angle and change the water daily. Keep your vase out of direct sun.",
                  "Подрежьте стебли под углом и меняйте воду каждый день. Держите вазу вдали от прямых солнечных лучей.",
                  "Kata mashina kwa mwinamo na ubadilishe maji kila siku. Weka maua mbali na jua kali.",
                  "Recoupez les tiges en biais et changez l’eau chaque jour. Évitez le soleil direct.",
                  "Corta los tallos en diagonal y cambia el agua a diario. Evita el sol directo.",
                )[locale]
              }
            </p>
          </details>
        </div>
      </div>
    </section>
  );
}
