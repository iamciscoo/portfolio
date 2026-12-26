"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

interface PillSliderProps {
  children: ReactNode;
  ariaLabel: string;
  className?: string;
  prevLabel: string;
  nextLabel: string;
  activeSelector?: string;
  activeKey?: string;
}

export function PillSlider({
  children,
  ariaLabel,
  className = "",
  prevLabel,
  nextLabel,
  activeSelector,
  activeKey,
}: PillSliderProps) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState({ left: false, right: false });

  const syncEdges = useCallback(() => {
    const el = trackRef.current;
    if (!el) return;
    const left = el.scrollLeft > 2;
    const right = el.scrollLeft + el.clientWidth < el.scrollWidth - 2;
    setEdges((prev) =>
      prev.left === left && prev.right === right ? prev : { left, right },
    );
  }, []);

  useEffect(() => {
    const el = trackRef.current;
    if (!el) return;
    syncEdges();
    const ro = new ResizeObserver(syncEdges);
    ro.observe(el);
    return () => ro.disconnect();
  }, [syncEdges, children]);

  // Gently center the selected pill inside the slider only when horizontally overflowing (mobile).
  useEffect(() => {
    const el = trackRef.current;
    if (!el || !activeSelector || el.scrollWidth <= el.clientWidth + 2) return;
    const active = el.querySelector<HTMLElement>(activeSelector);
    if (!active) return;
    const targetLeft =
      active.offsetLeft - el.clientWidth / 2 + active.offsetWidth / 2;
    const clamped = Math.max(
      0,
      Math.min(el.scrollWidth - el.clientWidth, targetLeft),
    );
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollTo({ left: clamped, behavior: reduced ? "instant" : "smooth" });
  }, [activeSelector, activeKey]);

  const slide = (dir: -1 | 1) => {
    const el = trackRef.current;
    if (!el) return;
    const step = Math.max(160, Math.round(el.clientWidth * 0.65));
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollBy({ left: dir * step, behavior: reduced ? "instant" : "smooth" });
  };

  const overflowing = edges.left || edges.right;

  return (
    <div
      className={`pill-slider ${className}`.trim()}
      data-fade-left={edges.left ? "true" : undefined}
      data-fade-right={edges.right ? "true" : undefined}
    >
      {overflowing && (
        <button
          type="button"
          className="pill-slider-btn"
          aria-label={prevLabel}
          disabled={!edges.left}
          onClick={() => slide(-1)}
        >
          <ChevronLeft size={15} aria-hidden="true" />
        </button>
      )}
      <div
        ref={trackRef}
        className="pill-slider-track"
        role="group"
        aria-label={ariaLabel}
        onScroll={syncEdges}
      >
        {children}
      </div>
      {overflowing && (
        <button
          type="button"
          className="pill-slider-btn"
          aria-label={nextLabel}
          disabled={!edges.right}
          onClick={() => slide(1)}
        >
          <ChevronRight size={15} aria-hidden="true" />
        </button>
      )}
    </div>
  );
}
