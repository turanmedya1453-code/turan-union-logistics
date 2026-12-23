"use client";

import React, { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";

interface Snowflake {
  x: number;
  y: number;
  size: number;
  vy: number;
  vxBase: number;
  swayAmp: number;
  swayFreq: number;
  phase: number;
  angle: number;
  spin: number;
  alpha: number;
  spriteIdx: number;
}

/**
 * Pre-renders a crisp 6-pointed branched crystal snowflake sprite matching the
 * blue watercolor/crystal palette so drawing 50+ rotating flakes stays locked at 60fps.
 */
function buildCrystalSprite(primaryHex: string, midHex: string, tipHex: string): HTMLCanvasElement {
  const dim = 96;
  const half = dim / 2;
  const off = document.createElement("canvas");
  off.width = dim;
  off.height = dim;
  const c = off.getContext("2d");
  if (!c) return off;

  c.translate(half, half);
  c.lineCap = "round";
  c.lineJoin = "round";

  // Soft outer frosty aura
  const glow = c.createRadialGradient(0, 0, 2, 0, 0, half - 4);
  glow.addColorStop(0, "rgba(69, 165, 255, 0.16)");
  glow.addColorStop(0.7, "rgba(69, 165, 255, 0.04)");
  glow.addColorStop(1, "rgba(255, 255, 255, 0)");
  c.fillStyle = glow;
  c.beginPath();
  c.arc(0, 0, half - 4, 0, Math.PI * 2);
  c.fill();

  const armLen = half - 9;

  for (let arm = 0; arm < 6; arm++) {
    c.save();
    c.rotate((arm * Math.PI) / 3);

    // Main central crystal stem gradient
    const stemGrad = c.createLinearGradient(0, 0, 0, -armLen);
    stemGrad.addColorStop(0, primaryHex);
    stemGrad.addColorStop(0.6, midHex);
    stemGrad.addColorStop(1, tipHex);

    c.strokeStyle = stemGrad;
    c.lineWidth = 3.1;
    c.beginPath();
    c.moveTo(0, 0);
    c.lineTo(0, -armLen);
    c.stroke();

    // Inner light highlight vein
    c.strokeStyle = "rgba(255, 255, 255, 0.55)";
    c.lineWidth = 1.0;
    c.beginPath();
    c.moveTo(0, -3);
    c.lineTo(0, -armLen + 2);
    c.stroke();

    // Branched side V-ribs (inner, middle, outer crystal tips)
    const branches = [
      { y: -armLen * 0.34, len: armLen * 0.25, w: 2.3 },
      { y: -armLen * 0.58, len: armLen * 0.34, w: 2.5 },
      { y: -armLen * 0.80, len: armLen * 0.22, w: 2.1 },
    ];

    for (const br of branches) {
      for (const dir of [-1, 1]) {
        c.strokeStyle = midHex;
        c.lineWidth = br.w;
        c.beginPath();
        c.moveTo(0, br.y);
        c.lineTo(dir * br.len * 0.72, br.y - br.len * 0.68);
        c.stroke();

        // Secondary frost feather on middle ribs
        if (br.len > armLen * 0.3) {
          c.strokeStyle = tipHex;
          c.lineWidth = 1.5;
          c.beginPath();
          c.moveTo(dir * br.len * 0.36, br.y - br.len * 0.34);
          c.lineTo(dir * br.len * 0.55, br.y - br.len * 0.22);
          c.stroke();
        }
      }
    }

    // Fine frost speckle droplets near outer tips
    c.fillStyle = tipHex;
    c.beginPath();
    c.arc(5.5, -armLen * 0.72, 1.1, 0, Math.PI * 2);
    c.arc(-6.0, -armLen * 0.86, 1.0, 0, Math.PI * 2);
    c.fill();

    c.restore();
  }

  // Center crystal core star
  c.fillStyle = primaryHex;
  c.beginPath();
  c.arc(0, 0, 2.6, 0, Math.PI * 2);
  c.fill();

  return off;
}

/**
 * Continuous, calm-speed New Year crystal snowfall overlay (<canvas>).
 * Draws rotating 6-arm branched blue crystal snowflakes matching the corporate brand art.
 */
export default function SnowfallEffect() {
  const pathname = usePathname();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const isOps = Boolean(pathname?.startsWith("/ops/"));

  useEffect(() => {
    if (isOps) return;
    if (typeof window === "undefined") return;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const sprites = [
      buildCrystalSprite("#0E4A99", "#1769D2", "#45A5FF"),
      buildCrystalSprite("#1558B0", "#2986EB", "#7CC8FF"),
      buildCrystalSprite("#103B78", "#1E78E0", "#5EB8FF"),
    ];

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener("resize", resize, { passive: true });

    const count = width < 640 ? 28 : width < 1024 ? 42 : 56;
    const flakes: Snowflake[] = Array.from({ length: count }, (_, idx) => {
      const size = 12 + Math.random() * 14; // 12px..26px visible crystal geometry
      // Normal natural winter pace (~40-72 px/sec)
      const speedPxPerSec = 40 + ((size - 12) / 14) * 28 + Math.random() * 6;
      return {
        x: Math.random() * width,
        y: Math.random() * height,
        size,
        vy: speedPxPerSec,
        vxBase: (Math.random() - 0.5) * 9,
        swayAmp: 10 + Math.random() * 14,
        swayFreq: 0.55 + Math.random() * 0.65,
        phase: Math.random() * Math.PI * 2,
        angle: Math.random() * Math.PI * 2,
        spin: (Math.random() - 0.5) * 0.65,
        alpha: 0.52 + Math.random() * 0.36,
        spriteIdx: idx % sprites.length,
      };
    });

    let rafId = 0;
    let lastTs = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
      lastTs = now;

      if (document.visibilityState === "visible") {
        ctx.clearRect(0, 0, width, height);
        const t = now / 1000;

        for (let i = 0; i < flakes.length; i++) {
          const f = flakes[i];
          f.y += f.vy * dt;
          f.x += (f.vxBase + Math.sin(t * f.swayFreq + f.phase) * f.swayAmp) * dt;
          f.angle += f.spin * dt;

          if (f.y - f.size > height) {
            f.y = -f.size - 4;
            f.x = Math.random() * width;
          }
          if (f.x - f.size > width) {
            f.x = -f.size;
          } else if (f.x + f.size < 0) {
            f.x = width + f.size;
          }

          ctx.save();
          ctx.globalAlpha = f.alpha;
          ctx.translate(f.x, f.y);
          ctx.rotate(f.angle);
          ctx.drawImage(sprites[f.spriteIdx], -f.size / 2, -f.size / 2, f.size, f.size);
          ctx.restore();
        }
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
    };
  }, [isOps]);

  if (isOps) return null;

  return (
    <canvas
      id="turan-snowfall"
      ref={canvasRef}
      aria-hidden="true"
      className="fixed inset-0 z-[65] pointer-events-none select-none"
    />
  );
}
