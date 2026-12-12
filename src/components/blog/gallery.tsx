"use client";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useRef, useState } from "react";
import type { Photo } from "@/lib/blog/model";

export function Gallery({
  images,
  priority = false,
}: {
  images: Photo[];
  priority?: boolean;
}) {
  const rail = useRef<HTMLDivElement>(null),
    [index, setIndex] = useState(0);
  const t = useTranslations("blog");
  function slide(delta: number) {
    const el = rail.current;
    if (el) el.scrollTo({ left: el.clientWidth * (index + delta) });
  }
  if (!images.length) return null;
  return (
    <div className="journal-gallery">
      <div
        ref={rail}
        onScroll={(e) => {
          const el = e.currentTarget;
          setIndex(
            Math.max(
              0,
              Math.min(
                images.length - 1,
                Math.round(el.scrollLeft / el.clientWidth),
              ),
            ),
          );
        }}
      >
        {images.map((image, i) => (
          <Image
            key={image.path}
            loading={priority && i === 0 ? "eager" : "lazy"}
            fetchPriority={priority && i === 0 ? "high" : "auto"}
            alt={image.alt}
            src={`/media/${image.path}`}
            width={image.width}
            height={image.height}
            sizes="(max-width:760px) 96vw, 880px"
          />
        ))}
      </div>
      {images.length > 1 && (
        <div className="journal-row">
          <button
            aria-label={t("prev")}
            onClick={() => slide(-1)}
            disabled={index === 0}
          >
            <ChevronLeft />
          </button>
          <span aria-live="polite">
            {index + 1} / {images.length}
          </span>
          <button
            aria-label={t("next")}
            onClick={() => slide(1)}
            disabled={index === images.length - 1}
          >
            <ChevronRight />
          </button>
        </div>
      )}
    </div>
  );
}
