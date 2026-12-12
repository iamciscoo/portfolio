"use client";
import { useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { Check, Copy, Share2, X } from "lucide-react";
import { useTranslations } from "next-intl";

export function Share({ path, title }: { path: string; title: string }) {
  const t = useTranslations("blog");
  const [url, setUrl] = useState("");
  const [copied, setCopied] = useState(false);
  const enc = encodeURIComponent;
  const targets: [string, string][] = [
    ["X", `https://twitter.com/intent/tweet?text=${enc(title)}&url=${enc(url)}`],
    ["WhatsApp", `https://wa.me/?text=${enc(`${title} ${url}`)}`],
    ["LinkedIn", `https://www.linkedin.com/sharing/share-offsite/?url=${enc(url)}`],
    ["Facebook", `https://www.facebook.com/sharer/sharer.php?u=${enc(url)}`],
    ["Telegram", `https://t.me/share/url?url=${enc(url)}&text=${enc(title)}`],
    ["Email", `mailto:?subject=${enc(title)}&body=${enc(url)}`],
  ];
  async function copy() {
    await navigator.clipboard.writeText(url);
    setCopied(true);
  }
  return (
    <Dialog.Root
      onOpenChange={(open) => {
        if (open) setUrl(new URL(path, location.href).href);
        else setCopied(false);
      }}
    >
      <Dialog.Trigger asChild>
        <button>
          <Share2 size={18} />
          {t("share")}
        </button>
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="share-overlay" />
        <Dialog.Content className="share-modal">
          <div className="share-head">
            <Dialog.Title>{t("shareTitle")}</Dialog.Title>
            <Dialog.Close aria-label={t("close")}>
              <X size={18} />
            </Dialog.Close>
          </div>
          <div className="share-link">
            <input
              readOnly
              value={url}
              aria-label={t("shareLink")}
              onFocus={(event) => event.currentTarget.select()}
            />
            <button className="button small" onClick={copy}>
              {copied ? <Check size={15} /> : <Copy size={15} />}
              {copied ? t("copied") : t("copy")}
            </button>
          </div>
          <div className="share-grid">
            {targets.map(([name, href]) => (
              <a key={name} href={href} target="_blank" rel="noreferrer">
                {name}
              </a>
            ))}
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
