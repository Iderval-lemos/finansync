import React, { useEffect, useRef } from "react";

const COLORS = [
  "#FBBF24",
  "#FDE047",
  "#10B981",
  "#34D399",
  "#22D3EE",
  "#FB7185",
  "#F472B6",
  "#A78BFA",
  "#FB923C",
  "#FFFFFF"
];

function findCardContainer(el) {
  let cur = el?.parentElement;
  while (cur && cur !== document.body) {
    const cs = getComputedStyle(cur);
    const r = cur.getBoundingClientRect();
    const isRounded =
      cur.classList.contains("rounded-2xl") ||
      cur.classList.contains("rounded-3xl") ||
      cur.classList.contains("rounded-xl");
    if (isRounded && r.width >= 180 && r.height >= 120 && !cs.display.includes("grid")) {
      return cur;
    }
    cur = cur.parentElement;
  }
  return el?.parentElement || null;
}

export function CardFireworks() {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const card = findCardContainer(canvas);
    if (!card) return;

    // Garante que os fogos fiquem contidos exatamente dentro da caixinha arredondada
    const prevPos = getComputedStyle(card).position;
    if (prevPos === "static") {
      card.style.position = "relative";
    }
    card.style.overflow = "hidden";

    let w = 0;
    let h = 0;
    let rafId = null;
    let nextTimer = null;
    let burstTimer = null;
    let stopped = false;
    const particles = [];

    function syncBounds() {
      const cr = card.getBoundingClientRect();
      const op = canvas.offsetParent;
      if (!op || cr.width < 10 || cr.height < 10) return;
      const pr = op.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = cr.width;
      h = cr.height;
      canvas.style.left = `${cr.left - pr.left}px`;
      canvas.style.top = `${cr.top - pr.top}px`;
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      canvas.style.borderRadius = getComputedStyle(card).borderRadius || "16px";
      const tw = Math.round(w * dpr);
      const th = Math.round(h * dpr);
      if (canvas.width !== tw || canvas.height !== th) {
        canvas.width = tw;
        canvas.height = th;
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function launchBurst(cx, cy) {
      if (w < 20 || h < 20) return;
      const c1 = COLORS[Math.floor(Math.random() * COLORS.length)];
      const c2 = COLORS[Math.floor(Math.random() * COLORS.length)];
      const multicolor = Math.random() > 0.45;
      const count = 26 + Math.floor(Math.random() * 12);

      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.25;
        const speed = 1.6 + Math.random() * 2.8;
        const color = multicolor
          ? COLORS[Math.floor(Math.random() * COLORS.length)]
          : i % 2 === 0 ? c1 : c2;
        particles.push({
          x: cx,
          y: cy,
          px: cx,
          py: cy,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 0.4,
          alpha: 1,
          decay: 0.015 + Math.random() * 0.014,
          color,
          size: 1.6 + Math.random() * 1.4
        });
      }

      // Miolo brilhante interno
      for (let i = 0; i < 10; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = 0.5 + Math.random() * 1.3;
        particles.push({
          x: cx,
          y: cy,
          px: cx,
          py: cy,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          alpha: 1,
          decay: 0.024 + Math.random() * 0.015,
          color: "#FFFFFF",
          size: 1.2 + Math.random() * 0.9
        });
      }
    }

    function scheduleNextBurst() {
      if (stopped) return;
      const delay = 1200 + Math.random() * 1200;
      nextTimer = setTimeout(() => {
        if (stopped) return;
        if (!document.hidden) {
          const cx = w * (0.16 + Math.random() * 0.68);
          const cy = h * (0.18 + Math.random() * 0.52);
          launchBurst(cx, cy);
          if (Math.random() > 0.55) {
            setTimeout(() => {
              if (!stopped && !document.hidden) {
                launchBurst(w * (0.18 + Math.random() * 0.64), h * (0.2 + Math.random() * 0.5));
              }
            }, 220 + Math.random() * 180);
          }
        }
        scheduleNextBurst();
      }, delay);
    }

    function render() {
      if (stopped) return;
      if (!document.hidden) {
        ctx.clearRect(0, 0, w, h);
        const isLight = document.documentElement.dataset.theme === "light";
        ctx.globalCompositeOperation = isLight ? "source-over" : "lighter";

        for (let i = particles.length - 1; i >= 0; i--) {
          const p = particles[i];
          p.px = p.x;
          p.py = p.y;
          p.x += p.vx;
          p.y += p.vy;
          p.vx *= 0.96;
          p.vy = p.vy * 0.96 + 0.048;
          p.alpha -= p.decay;

          if (p.alpha <= 0.02) {
            particles.splice(i, 1);
            continue;
          }

          ctx.globalAlpha = Math.max(0, p.alpha);
          ctx.strokeStyle = p.color;
          ctx.lineWidth = p.size;
          ctx.lineCap = "round";
          ctx.beginPath();
          ctx.moveTo(p.px, p.py);
          ctx.lineTo(p.x, p.y);
          ctx.stroke();

          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size * 0.85, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;
        ctx.globalCompositeOperation = "source-over";
      }
      rafId = requestAnimationFrame(render);
    }

    syncBounds();
    const ro = new ResizeObserver(syncBounds);
    ro.observe(card);

    // Estouro imediato de comemoração ao concluir 100% ou abrir o card já concluído
    const initialDelay = 80 + Math.random() * 450;
    burstTimer = setTimeout(() => {
      if (stopped || document.hidden) return;
      launchBurst(w * (0.28 + Math.random() * 0.16), h * (0.34 + Math.random() * 0.18));
      setTimeout(() => {
        if (!stopped && !document.hidden) {
          launchBurst(w * (0.58 + Math.random() * 0.18), h * (0.28 + Math.random() * 0.22));
        }
      }, 280);
    }, initialDelay);

    scheduleNextBurst();
    render();

    return () => {
      stopped = true;
      ro.disconnect();
      if (rafId) cancelAnimationFrame(rafId);
      if (nextTimer) clearTimeout(nextTimer);
      if (burstTimer) clearTimeout(burstTimer);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none select-none"
      style={{ position: "absolute", zIndex: 20, pointerEvents: "none" }}
    />
  );
}
