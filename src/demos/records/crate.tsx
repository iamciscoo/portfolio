import Image from "next/image";
import { ShoppingBag, X } from "lucide-react";
import { useTranslations } from "next-intl";
import * as Dialog from "@radix-ui/react-dialog";
import type { Locale } from "@/i18n/routing";
import { l } from "@/lib/localize";
import { tracks } from "./player";
import { shillings } from "../shared/money";
import { shop } from "../shop/content";
export function Crate({
  locale,
  crate,
  toggle,
  summary = false,
}: {
  locale: Locale;
  crate: number[];
  toggle: (i: number) => void;
  summary?: boolean;
}) {
  const t = useTranslations("demo");
  const crateName = l("Crate", "Корзина", "Kikapu", "Bac", "Caja")[locale];
  const total = shillings(
    crate.reduce((a, i) => a + tracks[i].price, 0),
    locale,
  );
  return (
    <Dialog.Root>
      <Dialog.Trigger className={summary ? "bs-crate bs-review" : "bs-crate"}>
        <ShoppingBag size={18} />
        {crateName} ({crate.length}) {summary && <b>{total}</b>}
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="dialog-overlay" />
        <Dialog.Content className="dialog-content bs-dialog">
          <Dialog.Close
            className="icon-button dialog-close"
            aria-label={t("close")}
          >
            <X />
          </Dialog.Close>
          <Dialog.Title>
            {crateName} ({crate.length})
          </Dialog.Title>
          <Dialog.Description>{shop.note[locale]}</Dialog.Description>
          {crate.length === 0 ? (
            <>
              <p>
                {
                  l(
                    "Your crate is empty.",
                    "Корзина пуста.",
                    "Kikapu chako ni tupu.",
                    "Votre bac est vide.",
                    "Tu caja está vacía.",
                  )[locale]
                }
              </p>
              <Dialog.Close asChild>
                <a className="bs-crate" href="#pressings">
                  {
                    l(
                      "Browse records",
                      "Выбрать пластинки",
                      "Angalia rekodi",
                      "Parcourir les vinyles",
                      "Explorar vinilos",
                    )[locale]
                  }{" "}
                  ↓
                </a>
              </Dialog.Close>
            </>
          ) : (
            <>
              {crate.map((i) => (
                <div key={i}>
                  <Image
                    src={"/images/demos/vinyl-" + i + ".webp"}
                    alt=""
                    width={56}
                    height={56}
                  />
                  <div>
                    {tracks[i].title}
                    <br />
                    <small>{shillings(tracks[i].price, locale)}</small>
                  </div>
                  <button
                    aria-label={shop.remove[locale] + " " + tracks[i].title}
                    onClick={() => toggle(i)}
                  >
                    <X size={18} />
                  </button>
                </div>
              ))}
              <div>
                {shop.total[locale]}
                <b>{total}</b>
              </div>
            </>
          )}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
