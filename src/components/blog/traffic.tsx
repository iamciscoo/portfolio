"use client";
import { useEffect, useRef } from "react";

export function track(
  target: string,
  event: "view" | "read" | "share",
  token = crypto.randomUUID(),
) {
  return fetch("/api/blog/traffic", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ target, event, token }),
    keepalive: true,
  })
    .then((r) => r.status === 204)
    .catch(() => false);
}

export function ReadingMeter({ id }: { id: string }) {
  const end = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const marker = end.current,
      article = marker?.closest("article");
    if (!marker || !article) return;
    const visit = crypto.randomUUID();
    let elapsed = 0,
      started = false,
      accepted = false,
      reached = false;
    const tick = () => {
      if (document.hidden) return;
      if (!started) {
        started = true;
        void track(id, "view", visit).then((ok) => {
          accepted = ok;
        });
        return;
      }
      if (!accepted) return;
      const top = article.getBoundingClientRect().top;
      const height = marker.getBoundingClientRect().top - top;
      if (top >= innerHeight || height <= 0) return;
      reached ||= innerHeight - top >= height * 0.75;
      if (top + height > 0) elapsed++;
      if (elapsed >= 10 && reached) {
        clearInterval(timer);
        void track(id, "read", visit);
      }
    };
    const timer = setInterval(tick, 1000);
    const frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
      clearInterval(timer);
    };
  }, [id]);
  return <span aria-hidden ref={end} style={{ display: "block" }} />;
}
