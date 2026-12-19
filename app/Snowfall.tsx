"use client";

import { useEffect, useRef } from "react";

type Flake = {
  x: number;
  y: number;
  r: number;
  vy: number;
  vx: number;
  phase: number;
  sway: number;
  angle: number;
  spin: number;
  alpha: number;
  kind: "dot" | "crystal" | "star";
  life?: number;
  maxLife?: number;
};

function makeFlake(w: number, h: number, yStart: number, isBurst: boolean): Flake {
  const roll = Math.random();
  const kind: Flake["kind"] = isBurst
    ? roll < 0.22
      ? "star"
      : roll < 0.58
        ? "crystal"
        : "dot"
    : roll < 0.3
      ? "crystal"
      : "dot";
  const r =
    kind === "star"
      ? 4.5 + Math.random() * 5.5
      : kind === "crystal"
        ? 4 + Math.random() * 5.5
        : 2 + Math.random() * 3.8;
  return {
    x: Math.random() * w,
    y: yStart,
    r,
    vy: isBurst ? 130 + Math.random() * 210 : 38 + Math.random() * 64,
    vx: isBurst ? (Math.random() - 0.5) * 95 : (Math.random() - 0.5) * 18,
    phase: Math.random() * Math.PI * 2,
    sway: isBurst ? 18 + Math.random() * 28 : 14 + Math.random() * 26,
    angle: Math.random() * Math.PI * 2,
    spin: (Math.random() - 0.5) * (isBurst ? 3.2 : 1.1),
    alpha: isBurst ? 0.85 + Math.random() * 0.15 : 0.62 + Math.random() * 0.35,
    kind,
    life: isBurst ? 0 : undefined,
    maxLife: isBurst ? 1.8 + Math.random() * 1.6 : undefined,
  };
}

function drawCrystal(ctx: CanvasRenderingContext2D, r: number) {
  ctx.beginPath();
  for (let i = 0; i < 3; i++) {
    const a = (i * Math.PI) / 3;
    const dx = Math.cos(a) * r;
    const dy = Math.sin(a) * r;
    ctx.moveTo(-dx, -dy);
    ctx.lineTo(dx, dy);
  }
  ctx.stroke();
  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3;
    const bx = Math.cos(a) * r * 0.6;
    const by = Math.sin(a) * r * 0.6;
    const a1 = a + 0.55;
    const a2 = a - 0.55;
    const arm = r * 0.34;
    ctx.moveTo(bx, by);
    ctx.lineTo(bx + Math.cos(a1) * arm, by + Math.sin(a1) * arm);
    ctx.moveTo(bx, by);
    ctx.lineTo(bx + Math.cos(a2) * arm, by + Math.sin(a2) * arm);
  }
  ctx.stroke();
}

function drawStar(ctx: CanvasRenderingContext2D, r: number) {
  ctx.beginPath();
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2;
    const ox = Math.cos(a) * r;
    const oy = Math.sin(a) * r;
    const ia = a + Math.PI / 4;
    const ix = Math.cos(ia) * r * 0.28;
    const iy = Math.sin(ia) * r * 0.28;
    if (i === 0) ctx.moveTo(ox, oy);
    else ctx.lineTo(ox, oy);
    ctx.lineTo(ix, iy);
  }
  ctx.closePath();
  ctx.fill();
}

export default function Snowfall({
  enabled = true,
  burstKey = 0,
  mode = "adaptive",
}: {
  enabled?: boolean;
  burstKey?: number;
  mode?: "night" | "adaptive";
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const burstFlakesRef = useRef<Flake[]>([]);
  const sizeRef = useRef({ w: 0, h: 0 });
  const lastBurstRef = useRef(0);

  useEffect(() => {
    if (burstKey === 0 || burstKey === lastBurstRef.current) return;
    lastBurstRef.current = burstKey;
    const w = sizeRef.current.w || window.innerWidth;
    const h = sizeRef.current.h || window.innerHeight;
    const count = w < 640 ? 68 : 96;
    for (let i = 0; i < count; i++) {
      burstFlakesRef.current.push(makeFlake(w, h, -Math.random() * h * 0.45 - 12, true));
    }
  }, [burstKey]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const darkQuery = window.matchMedia?.("(prefers-color-scheme: dark)");
    let isDark = mode === "night" || Boolean(darkQuery?.matches);
    const onScheme = () => {
      isDark = mode === "night" || Boolean(darkQuery?.matches);
    };
    darkQuery?.addEventListener?.("change", onScheme);

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = window.innerWidth;
      const h = window.innerHeight;
      sizeRef.current = { w, h };
      canvas.width = Math.max(1, Math.floor(w * dpr));
      canvas.height = Math.max(1, Math.floor(h * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener("resize", resize);

    const ambientCount = sizeRef.current.w < 640 ? 52 : 76;
    const ambient: Flake[] = Array.from({ length: ambientCount }, () =>
      makeFlake(sizeRef.current.w, sizeRef.current.h, Math.random() * sizeRef.current.h, false),
    );

    let raf = 0;
    let last = performance.now();

    const frame = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      const { w, h } = sizeRef.current;
      ctx.clearRect(0, 0, w, h);

      const dotFill = isDark ? "#ffffff" : "#5da6d4";
      const dotRim = isDark ? "rgba(180,232,255,0.65)" : "rgba(255,255,255,0.95)";
      const crystalStroke = isDark ? "#eef8ff" : "#3a8fc4";

      const renderFlake = (f: Flake) => {
        const fade =
          f.life !== undefined && f.maxLife !== undefined
            ? Math.max(0, 1 - f.life / f.maxLife)
            : 1;
        ctx.save();
        ctx.translate(f.x, f.y);
        ctx.rotate(f.angle);
        ctx.globalAlpha = f.alpha * fade;

        if (f.kind === "star") {
          ctx.fillStyle = "#f2b83f";
          ctx.shadowColor = "rgba(243, 188, 79, 0.9)";
          ctx.shadowBlur = 10;
          drawStar(ctx, f.r);
        } else if (f.kind === "crystal") {
          ctx.strokeStyle = crystalStroke;
          ctx.lineWidth = isDark ? 1.4 : 1.7;
          ctx.lineCap = "round";
          ctx.shadowColor = isDark ? "rgba(185, 232, 255, 0.8)" : "rgba(255, 255, 255, 0.95)";
          ctx.shadowBlur = 6;
          drawCrystal(ctx, f.r);
        } else {
          ctx.fillStyle = dotFill;
          ctx.shadowColor = dotRim;
          ctx.shadowBlur = isDark ? 8 : 5;
          ctx.beginPath();
          ctx.arc(0, 0, f.r, 0, Math.PI * 2);
          ctx.fill();
          if (!isDark) {
            ctx.fillStyle = "rgba(255,255,255,0.9)";
            ctx.beginPath();
            ctx.arc(-f.r * 0.22, -f.r * 0.22, f.r * 0.45, 0, Math.PI * 2);
            ctx.fill();
          }
        }
        ctx.restore();
      };

      if (enabled) {
        for (const f of ambient) {
          f.phase += dt * 1.1;
          f.x += (f.vx + Math.sin(f.phase) * f.sway) * dt;
          f.y += f.vy * dt;
          f.angle += f.spin * dt;
          if (f.y > h + 18) {
            f.y = -18;
            f.x = Math.random() * w;
          }
          if (f.x < -20) f.x = w + 20;
          if (f.x > w + 20) f.x = -20;
          renderFlake(f);
        }
      }

      if (burstFlakesRef.current.length) {
        const next: Flake[] = [];
        for (const f of burstFlakesRef.current) {
          f.life = (f.life ?? 0) + dt;
          f.phase += dt * 2.4;
          f.x += (f.vx + Math.sin(f.phase) * f.sway) * dt;
          f.y += f.vy * dt;
          f.angle += f.spin * dt;
          if (f.y < h + 28 && f.life < (f.maxLife ?? 2.6)) {
            renderFlake(f);
            next.push(f);
          }
        }
        burstFlakesRef.current = next;
      }

      raf = window.requestAnimationFrame(frame);
    };

    raf = window.requestAnimationFrame(frame);

    return () => {
      window.cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
      darkQuery?.removeEventListener?.("change", onScheme);
    };
  }, [enabled, mode]);

  return (
    <canvas
      ref={canvasRef}
      className="snow-canvas"
      aria-hidden="true"
    />
  );
}
