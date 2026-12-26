"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Pause, Play } from "lucide-react";
import type { TechCategory, Technology } from "@/content/skills";
import {
  buildConstellationEdges,
  buildFibonacciSphere,
  identityMat3,
  mulMat3,
  orthonormalizeMat3,
  rotationFromAxisAngle,
  stepRotateTowardFront,
  transformVec3,
  type Mat3,
} from "@/lib/sphere-math";
import { useMediaQuery } from "@/components/common/use-media-query";

interface TechSphereProps {
  items: readonly Technology[];
  activeCategory: TechCategory;
  selectedId: string;
  onSelect: (id: string) => void;
  labels: {
    region: string;
    dragHint: string;
    pause: string;
    play: string;
  };
}

interface ProjectedNode {
  index: number;
  tech: Technology;
  x: number;
  y: number;
  z: number;
  scale: number;
  size: number;
  matched: boolean;
}

interface LoadedIcon {
  normal: HTMLImageElement;
  lightTint: HTMLCanvasElement | null;
}

function tintToLight(img: HTMLImageElement): HTMLCanvasElement | null {
  try {
    const size = 96;
    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    ctx.drawImage(img, 0, 0, size, size);
    ctx.globalCompositeOperation = "source-in";
    ctx.fillStyle = "#efefeb";
    ctx.fillRect(0, 0, size, size);
    return canvas;
  } catch {
    return null;
  }
}

export function TechSphere({
  items,
  activeCategory,
  selectedId,
  onSelect,
  labels,
}: TechSphereProps) {
  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const drawRef = useRef<(() => void) | null>(null);
  const reducedMotion = useMediaQuery("(prefers-reduced-motion: reduce)");
  const [paused, setPaused] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  const points = useMemo(() => buildFibonacciSphere(items.length), [items.length]);
  const edges = useMemo(() => buildConstellationEdges(points, 3), [points]);

  const stateRef = useRef({
    mat: orthonormalizeMat3(
      mulMat3(
        rotationFromAxisAngle({ x: 1, y: 0, z: 0 }, 0.28),
        mulMat3(rotationFromAxisAngle({ x: 0, y: 1, z: 0 }, -0.45), identityMat3()),
      ),
    ) as Mat3,
    velX: 0,
    velY: 0,
    focusIndex: null as number | null,
    projected: [] as ProjectedNode[],
    icons: new Map<string, LoadedIcon>(),
    inView: true,
    dark: false,
    pointerDown: false,
    pointerMoved: false,
    pointerId: -1,
    lastX: 0,
    lastY: 0,
    startX: 0,
    startY: 0,
    hoveredIndex: -1,
    width: 420,
    height: 420,
  });

  const propsRef = useRef({
    items,
    activeCategory,
    selectedId,
    paused,
    reducedMotion,
  });

  useEffect(() => {
    propsRef.current = { items, activeCategory, selectedId, paused, reducedMotion };
    drawRef.current?.();
  }, [items, activeCategory, selectedId, paused, reducedMotion]);

  // Smoothly focus newly selected item when triggered from chips or clicks.
  useEffect(() => {
    const idx = items.findIndex((item) => item.id === selectedId);
    if (idx < 0) return;
    if (reducedMotion) {
      let m = stateRef.current.mat;
      for (let i = 0; i < 6; i += 1) {
        m = stepRotateTowardFront(m, points[idx], 1).matrix;
      }
      stateRef.current.mat = m;
      stateRef.current.focusIndex = null;
      drawRef.current?.();
    } else {
      stateRef.current.focusIndex = idx;
    }
  }, [selectedId, items, points, reducedMotion]);

  useEffect(() => {
    const stage = stageRef.current;
    const canvas = canvasRef.current;
    if (!stage || !canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const readTheme = () => {
      stateRef.current.dark =
        document.documentElement.dataset.theme === "dark";
    };
    readTheme();

    const drawFrame = () => {
      const s = stateRef.current;
      const { items: list, activeCategory: cat, selectedId: selId } = propsRef.current;
      const w = s.width;
      const h = s.height;
      const hudReserve = 36;
      const cx = w / 2;
      const cy = (h - hudReserve) / 2 + 4;
      const radius = Math.min(w, h - hudReserve) * 0.375;
      const baseIcon = Math.max(24, Math.min(43, radius * 0.255));
      const fov = 3.15;

      ctx.clearRect(0, 0, w, h);

      // Subtle atmospheric center ring matching the portfolio's cobalt accent.
      const glow = ctx.createRadialGradient(cx, cy, radius * 0.1, cx, cy, radius * 1.18);
      if (s.dark) {
        glow.addColorStop(0, "rgba(66, 107, 230, 0.15)");
        glow.addColorStop(0.65, "rgba(66, 107, 230, 0.04)");
        glow.addColorStop(1, "rgba(66, 107, 230, 0)");
      } else {
        glow.addColorStop(0, "rgba(49, 88, 204, 0.1)");
        glow.addColorStop(0.65, "rgba(49, 88, 204, 0.025)");
        glow.addColorStop(1, "rgba(49, 88, 204, 0)");
      }
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(cx, cy, radius * 1.18, 0, Math.PI * 2);
      ctx.fill();

      // Subtle orbital reference ring.
      ctx.strokeStyle = s.dark
        ? "rgba(239, 239, 235, 0.06)"
        : "rgba(32, 34, 36, 0.07)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(cx, cy, radius * 1.03, 0, Math.PI * 2);
      ctx.stroke();

      const projected: ProjectedNode[] = list.map((tech, index) => {
        const p = transformVec3(s.mat, points[index]);
        const persp = fov / (fov - p.z);
        const depth = (p.z + 1) / 2;
        return {
          index,
          tech,
          x: cx + p.x * radius * persp,
          y: cy - p.y * radius * persp,
          z: p.z,
          scale: persp,
          size: baseIcon * (0.62 + depth * 0.44),
          matched: cat === "all" || tech.category === cat,
        };
      });

      const activeIndex =
        s.hoveredIndex >= 0
          ? s.hoveredIndex
          : list.findIndex((item) => item.id === selId);

      // Draw geodesic connecting lines back-to-front.
      for (const [aIdx, bIdx] of edges) {
        const a = projected[aIdx];
        const b = projected[bIdx];
        const avgDepth = ((a.z + b.z) / 2 + 1) / 2;
        const touchesActive = aIdx === activeIndex || bIdx === activeIndex;
        const bothMatched = a.matched && b.matched;

        let alpha = 0.06 + avgDepth * 0.22;
        if (!bothMatched) alpha *= 0.3;
        if (touchesActive) alpha = Math.max(alpha, 0.28 + avgDepth * 0.42);

        ctx.strokeStyle = touchesActive
          ? s.dark
            ? `rgba(125, 160, 255, ${alpha})`
            : `rgba(49, 88, 204, ${alpha})`
          : s.dark
            ? `rgba(155, 174, 224, ${alpha})`
            : `rgba(56, 78, 140, ${alpha})`;
        ctx.lineWidth = touchesActive ? 1.35 : 0.85;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      }

      // Sort icons back-to-front so nearer nodes cleanly occlude distant ones.
      const sorted = [...projected].sort((a, b) => a.z - b.z);
      s.projected = sorted;

      for (const node of sorted) {
        const depth = (node.z + 1) / 2;
        const isHovered = node.index === s.hoveredIndex;
        const isSelected = node.tech.id === selId;
        const isHighlighted = isHovered || isSelected;

        let alpha = 0.24 + depth * 0.76;
        if (!node.matched && !isHighlighted) alpha *= 0.28;
        if (isHighlighted) alpha = Math.max(alpha, 0.88);

        const size = node.size * (isHovered ? 1.16 : isSelected ? 1.09 : 1);
        const discRadius = size * 0.64;

        ctx.save();
        ctx.globalAlpha = alpha;

        // Crisp backdrop disc keeps logos sharp over constellation lines.
        ctx.beginPath();
        ctx.arc(node.x, node.y, discRadius, 0, Math.PI * 2);
        ctx.fillStyle = s.dark
          ? isHighlighted
            ? "rgba(39, 43, 52, 0.96)"
            : "rgba(28, 30, 34, 0.86)"
          : isHighlighted
            ? "rgba(255, 255, 255, 0.98)"
            : "rgba(248, 247, 244, 0.88)";
        ctx.fill();

        ctx.lineWidth = isHighlighted ? 1.6 : 0.85;
        ctx.strokeStyle = isHighlighted
          ? s.dark
            ? "#6e93ff"
            : "#3158cc"
          : s.dark
            ? "rgba(255, 255, 255, 0.1)"
            : "rgba(32, 34, 36, 0.1)";
        ctx.stroke();

        const loaded = s.icons.get(node.tech.id);
        if (loaded) {
          const iconSource =
            s.dark && node.tech.invertDark && loaded.lightTint
              ? loaded.lightTint
              : loaded.normal;
          const pad = size * 0.84;
          ctx.drawImage(iconSource, node.x - pad / 2, node.y - pad / 2, pad, pad);
        } else {
          ctx.fillStyle = s.dark ? "#efefeb" : "#202224";
          ctx.font = `600 ${Math.round(size * 0.34)}px Manrope, sans-serif`;
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText(node.tech.name.slice(0, 2), node.x, node.y);
        }

        ctx.restore();
      }

      // Render hovered node pill on top of all nodes so it never clips under neighbors.
      if (s.hoveredIndex >= 0) {
        const hoveredNode = sorted.find((n) => n.index === s.hoveredIndex);
        if (hoveredNode) {
          const discRadius = hoveredNode.size * 1.16 * 0.64;
          ctx.save();
          ctx.font = "600 11px Manrope, sans-serif";
          const label = hoveredNode.tech.name;
          const textW = ctx.measureText(label).width;
          const pillW = textW + 16;
          const pillH = 22;
          const px = Math.max(
            8,
            Math.min(w - pillW - 8, hoveredNode.x - pillW / 2),
          );
          const py = Math.min(
            h - hudReserve - pillH - 4,
            hoveredNode.y + discRadius + 7,
          );
          ctx.fillStyle = s.dark ? "#f4f3ef" : "#202224";
          ctx.beginPath();
          ctx.roundRect(px, py, pillW, pillH, 999);
          ctx.fill();
          ctx.fillStyle = s.dark ? "#171819" : "#f4f3ef";
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText(label, px + pillW / 2, py + pillH / 2 + 0.5);
          ctx.restore();
        }
      }
    };

    const resize = () => {
      const rect = stage.getBoundingClientRect();
      const width = Math.max(240, Math.round(rect.width));
      const height = Math.max(240, Math.round(rect.height));
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      stateRef.current.width = width;
      stateRef.current.height = height;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      drawFrame();
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(stage);

    const io = new IntersectionObserver(
      ([entry]) => {
        stateRef.current.inView = entry?.isIntersecting ?? true;
      },
      { threshold: 0.05 },
    );
    io.observe(stage);

    const mo = new MutationObserver(() => {
      readTheme();
      drawFrame();
    });
    mo.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme"],
    });

    // Preload all local SVG brand icons once.
    let cancelled = false;
    for (const tech of items) {
      if (stateRef.current.icons.has(tech.id)) continue;
      const img = new Image();
      img.decoding = "async";
      img.onload = () => {
        if (cancelled) return;
        stateRef.current.icons.set(tech.id, {
          normal: img,
          lightTint: tech.invertDark ? tintToLight(img) : null,
        });
        drawFrame();
      };
      img.src = tech.icon;
    }

    let rafId = 0;
    let lastTime = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(48, now - lastTime) / 16.667;
      lastTime = now;
      const s = stateRef.current;
      const { paused: isPaused, reducedMotion: isReduced } = propsRef.current;

      if (s.inView) {
        if (!isReduced) {
          if (s.focusIndex !== null && !s.pointerDown) {
            const { matrix, remaining } = stepRotateTowardFront(
              s.mat,
              points[s.focusIndex],
              Math.min(0.22, 0.11 * dt),
            );
            s.mat = matrix;
            if (remaining < 0.03) s.focusIndex = null;
          } else if (!s.pointerDown) {
            const hasMomentum = Math.hypot(s.velX, s.velY) > 0.0004;
            if (hasMomentum) {
              const rotY = rotationFromAxisAngle({ x: 0, y: 1, z: 0 }, s.velX * dt);
              const rotX = rotationFromAxisAngle({ x: 1, y: 0, z: 0 }, s.velY * dt);
              s.mat = orthonormalizeMat3(mulMat3(rotX, mulMat3(rotY, s.mat)));
              const decay = Math.pow(0.93, dt);
              s.velX *= decay;
              s.velY *= decay;
            } else if (!isPaused) {
              const calm = s.hoveredIndex >= 0 ? 0.16 : 1;
              const rotY = rotationFromAxisAngle(
                { x: 0, y: 1, z: 0 },
                0.0031 * dt * calm,
              );
              const rotX = rotationFromAxisAngle(
                { x: 1, y: 0, z: 0 },
                0.0011 * dt * calm,
              );
              s.mat = orthonormalizeMat3(mulMat3(rotX, mulMat3(rotY, s.mat)));
            }
          }
        }
        drawFrame();
      }

      if (!isReduced) {
        rafId = requestAnimationFrame(tick);
      }
    };

    drawRef.current = drawFrame;

    if (!reducedMotion) {
      rafId = requestAnimationFrame(tick);
    } else {
      drawFrame();
    }

    return () => {
      cancelled = true;
      drawRef.current = null;
      cancelAnimationFrame(rafId);
      ro.disconnect();
      io.disconnect();
      mo.disconnect();
    };
  }, [items, points, edges, reducedMotion]);

  const hitTest = (clientX: number, clientY: number): ProjectedNode | null => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = clientY - rect.top;
    const nodes = stateRef.current.projected;
    // Iterate front-to-back (highest z first).
    for (let i = nodes.length - 1; i >= 0; i -= 1) {
      const n = nodes[i];
      const hitRadius = Math.max(22, n.size * 0.72);
      if (Math.hypot(x - n.x, y - n.y) <= hitRadius) {
        return n;
      }
    }
    return null;
  };

  const handlePointerDown = (event: React.PointerEvent<HTMLCanvasElement>) => {
    const s = stateRef.current;
    if (s.pointerDown) return;
    s.pointerDown = true;
    s.pointerMoved = false;
    s.pointerId = event.pointerId;
    s.focusIndex = null;
    s.velX = 0;
    s.velY = 0;
    s.startX = event.clientX;
    s.startY = event.clientY;
    s.lastX = event.clientX;
    s.lastY = event.clientY;
    setDragging(true);
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const handlePointerMove = (event: React.PointerEvent<HTMLCanvasElement>) => {
    const s = stateRef.current;
    if (s.pointerDown && s.pointerId === event.pointerId) {
      const dx = event.clientX - s.lastX;
      const dy = event.clientY - s.lastY;
      if (Math.hypot(event.clientX - s.startX, event.clientY - s.startY) > 6) {
        s.pointerMoved = true;
      }
      s.lastX = event.clientX;
      s.lastY = event.clientY;
      const speed = 0.0072;
      const vy = dx * speed;
      const vx = event.pointerType === "touch" ? 0 : dy * speed;
      const rotY = rotationFromAxisAngle({ x: 0, y: 1, z: 0 }, vy);
      const rotX = rotationFromAxisAngle({ x: 1, y: 0, z: 0 }, vx);
      s.mat = orthonormalizeMat3(mulMat3(rotX, mulMat3(rotY, s.mat)));
      s.velX = vy;
      s.velY = vx;
      return;
    }

    if (event.pointerType === "mouse") {
      const hit = hitTest(event.clientX, event.clientY);
      const nextIdx = hit ? hit.index : -1;
      if (nextIdx !== s.hoveredIndex) {
        s.hoveredIndex = nextIdx;
        setHoveredId(hit ? hit.tech.id : null);
      }
    }
  };

  const finishPointer = (event: React.PointerEvent<HTMLCanvasElement>) => {
    const s = stateRef.current;
    if (!s.pointerDown || s.pointerId !== event.pointerId) return;
    const wasTap = !s.pointerMoved;
    s.pointerDown = false;
    s.pointerId = -1;
    setDragging(false);
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    if (wasTap) {
      const hit = hitTest(event.clientX, event.clientY);
      if (hit) onSelect(hit.tech.id);
    }
  };

  const handlePointerLeave = () => {
    if (!stateRef.current.pointerDown && stateRef.current.hoveredIndex !== -1) {
      stateRef.current.hoveredIndex = -1;
      setHoveredId(null);
    }
  };

  return (
    <div
      ref={stageRef}
      className="tech-sphere-stage"
      data-dragging={dragging ? "true" : undefined}
      data-hovering={hoveredId ? "true" : undefined}
      role="region"
      aria-label={labels.region}
    >
      <canvas
        ref={canvasRef}
        className="tech-sphere-canvas"
        aria-hidden="true"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={finishPointer}
        onPointerCancel={finishPointer}
        onPointerLeave={handlePointerLeave}
      />
      <div className="tech-sphere-hud">
        <span className="tech-sphere-hint">{labels.dragHint}</span>
        {!reducedMotion && (
          <button
            type="button"
            className="tech-sphere-toggle"
            onClick={() => setPaused((value) => !value)}
            aria-pressed={paused}
            aria-label={paused ? labels.play : labels.pause}
          >
            {paused ? <Play size={14} aria-hidden="true" /> : <Pause size={14} aria-hidden="true" />}
          </button>
        )}
      </div>
    </div>
  );
}
