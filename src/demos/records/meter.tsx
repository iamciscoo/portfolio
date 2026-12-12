import { useEffect, useRef, type RefObject } from "react";

export function Meter({
  active,
  analyser,
}: {
  active: boolean;
  analyser: RefObject<AnalyserNode | null>;
}) {
  const meter = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const node = analyser.current;
    if (
      !active ||
      !node ||
      !meter.current ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      return;
    const bars = Array.from(meter.current.children) as HTMLElement[];
    const bins = new Uint8Array(node.frequencyBinCount);
    let frame: number;
    const draw = () => {
      node.getByteFrequencyData(bins);
      bars.forEach((bar, i) => {
        bar.style.transform =
          "scaleY(" + Math.max(0.09, bins[i + 2] / 255) + ")";
      });
      frame = requestAnimationFrame(draw);
    };
    draw();
    return () => {
      cancelAnimationFrame(frame);
      bars.forEach((bar) => bar.style.removeProperty("transform"));
    };
  }, [active, analyser]);
  return (
    <div
      ref={meter}
      className="bs-meter"
      aria-hidden="true"
      data-playing={active}
    >
      {Array.from({ length: 42 }, (_, i) => (
        <i
          key={i}
          style={{
            height: active
              ? "100%"
              : 20 +
                Math.round(68 * Math.abs(Math.sin(i) * Math.cos(0.38 * i))) +
                "%",
          }}
        />
      ))}
    </div>
  );
}
