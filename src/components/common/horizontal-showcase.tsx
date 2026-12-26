"use client";
import {
  Children,
  useEffect,
  useId,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { ArrowLeft, ArrowRight, Pause, Play } from "lucide-react";
import { motion, useScroll, useTransform } from "motion/react";
import { useMediaQuery } from "@/components/common/use-media-query";

export function HorizontalShowcase({
  children,
  label,
  previous,
  next,
  className = "",
  autoGlide = false,
  pauseLabel = "Pause auto scroll",
  playLabel = "Resume auto scroll",
}: {
  children: ReactNode;
  label: string;
  previous: string;
  next: string;
  className?: string;
  autoGlide?: boolean;
  pauseLabel?: string;
  playLabel?: string;
}) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const ref = useRef<HTMLDivElement>(null);
  const id = useId();
  const count = Children.count(children);
  const reducedMotion = useMediaQuery("(prefers-reduced-motion: reduce)");
  const { scrollXProgress } = useScroll({ container: ref });
  const progress = useTransform(
    scrollXProgress,
    [0, 1],
    [1 / Math.max(1, count), 1],
  );
  const [edges, setEdges] = useState({ start: true, end: false });
  const [userPaused, setUserPaused] = useState(false);

  const interactRef = useRef({
    hovered: false,
    focused: false,
    inView: false,
    pauseUntil: 0,
  });

  useEffect(() => {
    const rail = ref.current;
    if (!rail) return;
    const slides = [...rail.children];
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.target === slides[0])
            setEdges((v) => ({ ...v, start: entry.intersectionRatio >= 0.98 }));
          if (entry.target === slides.at(-1))
            setEdges((v) => ({ ...v, end: entry.intersectionRatio >= 0.98 }));
        }
      },
      { root: rail, threshold: [0.98] },
    );
    slides.forEach((slide) => observer.observe(slide));
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const wrap = wrapRef.current;
    const rail = ref.current;
    if (!rail) return;
    if (!autoGlide || reducedMotion || userPaused || !wrap) {
      delete rail.dataset.gliding;
      return;
    }

    const viewObserver = new IntersectionObserver(
      ([entry]) => {
        const visible = entry?.isIntersecting ?? false;
        interactRef.current.inView = visible;
        // Clear stale hover state when scrolling past and returning later.
        if (!visible) interactRef.current.hovered = false;
      },
      { threshold: 0.15 },
    );
    viewObserver.observe(wrap);

    let rafId = 0;
    let lastTime = performance.now();
    let floatScroll = rail.scrollLeft;
    let phase: "forward" | "end-hold" | "return" | "start-hold" = "forward";
    let phaseStart = 0;
    let returnFrom = 0;
    let currentlyGliding = false;

    const setGlideAttr = (active: boolean) => {
      if (currentlyGliding !== active) {
        currentlyGliding = active;
        if (active) rail.dataset.gliding = "true";
        else delete rail.dataset.gliding;
      }
    };

    const tick = (now: number) => {
      const dt = Math.min(48, now - lastTime) / 1000;
      lastTime = now;
      const state = interactRef.current;
      const maxScroll = rail.scrollWidth - rail.clientWidth;

      const blocked =
        !state.inView ||
        state.hovered ||
        state.focused ||
        now < state.pauseUntil ||
        maxScroll <= 4;

      if (blocked) {
        setGlideAttr(false);
        floatScroll = rail.scrollLeft;
        phase = "forward";
      } else if (phase === "forward") {
        if (!currentlyGliding) {
          floatScroll = rail.scrollLeft;
          setGlideAttr(true);
        }
        floatScroll = Math.min(maxScroll, floatScroll + 26 * dt);
        rail.scrollLeft = floatScroll;
        if (floatScroll >= maxScroll - 1) {
          phase = "end-hold";
          phaseStart = now;
        }
      } else if (phase === "end-hold") {
        setGlideAttr(true);
        if (now - phaseStart >= 2000) {
          phase = "return";
          phaseStart = now;
          returnFrom = rail.scrollLeft;
        }
      } else if (phase === "return") {
        setGlideAttr(true);
        const t = Math.min(1, (now - phaseStart) / 1100);
        // Smooth ease-in-out return back to slide 1 inside rAF so scroll-snap never fights it.
        const eased = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
        floatScroll = returnFrom * (1 - eased);
        rail.scrollLeft = floatScroll;
        if (t >= 1) {
          rail.scrollLeft = 0;
          floatScroll = 0;
          phase = "start-hold";
          phaseStart = now;
        }
      } else if (phase === "start-hold") {
        setGlideAttr(true);
        if (now - phaseStart >= 1200) {
          phase = "forward";
        }
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafId);
      viewObserver.disconnect();
      delete rail.dataset.gliding;
    };
  }, [autoGlide, reducedMotion, userPaused]);

  function stopGlide(pauseMs = 5000) {
    interactRef.current.pauseUntil = performance.now() + pauseMs;
    if (ref.current) delete ref.current.dataset.gliding;
  }

  function move(direction: number, instant = false) {
    const rail = ref.current;
    if (!rail) return;
    stopGlide(5000);
    const slides = [...rail.children] as HTMLElement[];
    const current = slides.reduce(
      (best, slide, i) =>
        Math.abs(slide.offsetLeft - rail.offsetLeft - rail.scrollLeft) <
        Math.abs(slides[best].offsetLeft - rail.offsetLeft - rail.scrollLeft)
          ? i
          : best,
      0,
    );
    const target =
      slides[Math.max(0, Math.min(slides.length - 1, current + direction))];
    if (!target) return;
    rail.scrollTo({
      left: target.offsetLeft - rail.offsetLeft,
      behavior:
        instant || matchMedia("(prefers-reduced-motion: reduce)").matches
          ? "instant"
          : "smooth",
    });
  }

  return (
    <div
      ref={wrapRef}
      className={`horizontal-showcase ${className}`}
      onPointerEnter={(event) => {
        if (event.pointerType === "mouse") interactRef.current.hovered = true;
      }}
      onPointerLeave={() => {
        interactRef.current.hovered = false;
      }}
      onFocusCapture={() => {
        interactRef.current.focused = true;
        if (ref.current) delete ref.current.dataset.gliding;
      }}
      onBlurCapture={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
          interactRef.current.focused = false;
        }
      }}
    >
      <div className="showcase-controls">
        <span>{label}</span>
        <div>
          {autoGlide && !reducedMotion && (
            <button
              type="button"
              className="icon-button"
              aria-label={userPaused ? playLabel : pauseLabel}
              aria-pressed={userPaused}
              onClick={() => setUserPaused((value) => !value)}
            >
              {userPaused ? (
                <Play size={16} aria-hidden="true" />
              ) : (
                <Pause size={16} aria-hidden="true" />
              )}
            </button>
          )}
          <button
            type="button"
            className="icon-button"
            aria-label={previous}
            aria-controls={id}
            disabled={edges.start}
            onClick={() => move(-1)}
          >
            <ArrowLeft size={20} />
          </button>
          <button
            type="button"
            className="icon-button"
            aria-label={next}
            aria-controls={id}
            disabled={edges.end}
            onClick={() => move(1)}
          >
            <ArrowRight size={20} />
          </button>
        </div>
      </div>
      <div className="showcase-progress" aria-hidden="true">
        <motion.span style={{ scaleX: progress }} />
      </div>
      <div
        ref={ref}
        id={id}
        className="showcase-rail"
        role="region"
        aria-label={label}
        tabIndex={0}
        onPointerDown={() => stopGlide(6000)}
        onTouchStart={() => stopGlide(6000)}
        onWheel={(event) => {
          // Only pause when the user intentionally scrolls horizontally.
          if (Math.abs(event.deltaX) > Math.abs(event.deltaY)) {
            stopGlide(5000);
          }
        }}
        onKeyDown={(event) => {
          if (event.target !== event.currentTarget) return;
          const direction = {
            ArrowLeft: -1,
            ArrowRight: 1,
            Home: -Infinity,
            End: Infinity,
          }[event.key];
          if (direction !== undefined) {
            event.preventDefault();
            move(direction, true);
          }
        }}
      >
        {children}
      </div>
    </div>
  );
}
