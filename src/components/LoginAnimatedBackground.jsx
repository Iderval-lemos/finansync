import React from "react";

export function LoginAnimatedBackground() {
  const candles = [
    { x: 6, h: 11, y: 74, up: true, delay: "0s" },
    { x: 13, h: 16, y: 66, up: true, delay: "0.4s" },
    { x: 20, h: 9, y: 70, up: false, delay: "0.8s" },
    { x: 27, h: 20, y: 56, up: true, delay: "0.2s" },
    { x: 34, h: 14, y: 52, up: true, delay: "1.1s" },
    { x: 42, h: 10, y: 58, up: false, delay: "0.6s" },
    { x: 50, h: 22, y: 42, up: true, delay: "0.9s" },
    { x: 58, h: 16, y: 40, up: true, delay: "1.4s" },
    { x: 65, h: 12, y: 46, up: false, delay: "0.3s" },
    { x: 73, h: 25, y: 26, up: true, delay: "0.7s" },
    { x: 81, h: 18, y: 22, up: true, delay: "1.2s" },
    { x: 89, h: 28, y: 12, up: true, delay: "0.5s" },
    { x: 95, h: 20, y: 10, up: true, delay: "1.0s" }
  ];

  const tickers = [
    { text: "▲ +12,4%", left: "8%", top: "24%", delay: "0s" },
    { text: "R$ +", left: "18%", top: "62%", delay: "1.4s" },
    { text: "▲ +24,8%", left: "78%", top: "18%", delay: "0.7s" },
    { text: "▲ +8,6%", left: "84%", top: "58%", delay: "2.1s" },
    { text: "META 100%", left: "12%", top: "82%", delay: "2.6s" },
    { text: "▲ +31,2%", left: "74%", top: "78%", delay: "1.8s" }
  ];

  return (
    <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden select-none">
      <style>{`
        @keyframes fsDrawLine {
          0% { stroke-dashoffset: 2400; opacity: 0.4; }
          35% { opacity: 1; }
          85% { stroke-dashoffset: 0; opacity: 1; }
          100% { stroke-dashoffset: 0; opacity: 0.55; }
        }
        @keyframes fsGridDrift {
          0% { transform: translateY(0px); }
          100% { transform: translateY(48px); }
        }
        @keyframes fsCandlePulse {
          0%, 100% { transform: scaleY(0.86); opacity: 0.48; }
          50% { transform: scaleY(1.12); opacity: 0.9; }
        }
        @keyframes fsGlowPulse {
          0%, 100% { opacity: 0.55; transform: scale(1); }
          50% { opacity: 0.95; transform: scale(1.08); }
        }
        @keyframes fsFloatUp {
          0% { transform: translateY(14px); opacity: 0; }
          25% { opacity: 0.55; }
          75% { opacity: 0.45; }
          100% { transform: translateY(-28px); opacity: 0; }
        }
        @keyframes fsBeacon {
          0%, 100% { r: 6; opacity: 0.95; }
          50% { r: 12; opacity: 0.45; }
        }
        .fs-line-main {
          stroke-dasharray: 2400;
          animation: fsDrawLine 7s ease-in-out infinite;
        }
        .fs-line-sec {
          stroke-dasharray: 2400;
          animation: fsDrawLine 9s ease-in-out infinite;
          animation-delay: 1.2s;
        }
        .fs-grid-move {
          animation: fsGridDrift 6s linear infinite;
        }
        .fs-candle {
          transform-box: fill-box;
          transform-origin: bottom center;
          animation: fsCandlePulse 4.2s ease-in-out infinite;
        }
        .fs-glow-orb {
          animation: fsGlowPulse 5.5s ease-in-out infinite;
        }
        .fs-ticker {
          animation: fsFloatUp 6.5s ease-in-out infinite;
        }
        .fs-beacon {
          animation: fsBeacon 2.2s ease-in-out infinite;
        }
      `}</style>

      {/* Brilho ambiente verde esmeralda */}
      <div
        className="fs-glow-orb absolute -top-32 left-1/2 -translate-x-1/2 w-[900px] h-[520px] rounded-full blur-3xl"
        style={{ background: "radial-gradient(circle, rgba(16,185,129,0.28) 0%, rgba(16,185,129,0.08) 45%, transparent 75%)" }}
      />
      <div
        className="fs-glow-orb absolute -bottom-40 -right-24 w-[640px] h-[480px] rounded-full blur-3xl"
        style={{ background: "radial-gradient(circle, rgba(52,211,153,0.22) 0%, transparent 70%)", animationDelay: "1.8s" }}
      />

      {/* Grade financeira animada em movimento contínuo */}
      <svg className="absolute -inset-y-12 inset-x-0 w-full h-[calc(100%+96px)] opacity-35 fs-grid-move" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <pattern id="login-fin-grid" width="48" height="48" patternUnits="userSpaceOnUse">
            <path d="M 48 0 L 0 0 0 48" fill="none" stroke="rgba(16,185,129,0.28)" strokeWidth="0.9" />
            <circle cx="48" cy="0" r="1.4" fill="rgba(52,211,153,0.55)" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#login-fin-grid)" />
      </svg>

      {/* Candles e gráficos de projeção subindo (mais visíveis e animados) */}
      <svg
        viewBox="0 0 1000 600"
        preserveAspectRatio="none"
        className="absolute inset-0 w-full h-full opacity-55"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <linearGradient id="login-area-fill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#10B981" stopOpacity="0.32" />
            <stop offset="60%" stopColor="#10B981" stopOpacity="0.08" />
            <stop offset="100%" stopColor="#10B981" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="login-stroke-main" x1="0" y1="1" x2="1" y2="0">
            <stop offset="0%" stopColor="#059669" stopOpacity="0.4" />
            <stop offset="55%" stopColor="#10B981" stopOpacity="0.95" />
            <stop offset="100%" stopColor="#6EE7B7" stopOpacity="1" />
          </linearGradient>
          <filter id="login-neon" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="3.5" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* Candles pulsantes de mercado */}
        {candles.map((c, idx) => {
          const cx = c.x * 10;
          const cy = c.y * 6;
          const ch = c.h * 5.2;
          const fill = c.up ? "#10B981" : "#FB7185";
          return (
            <g key={idx} className="fs-candle" style={{ animationDelay: c.delay }}>
              <line x1={cx} y1={cy - 22} x2={cx} y2={cy + ch + 18} stroke={fill} strokeWidth="2" opacity="0.65" />
              <rect x={cx - 8} y={cy} width="16" height={ch} rx="3" fill={fill} opacity="0.65" />
            </g>
          );
        })}

        {/* Área preenchida sob a curva principal */}
        <path
          d="M0,520 C120,500 180,445 270,415 C370,382 420,405 520,315 C610,235 690,260 770,180 C845,105 920,120 1000,52 L1000,600 L0,600 Z"
          fill="url(#login-area-fill)"
        />

        {/* Curva secundária de projeção */}
        <path
          d="M0,555 C150,530 240,480 350,455 C470,428 540,365 650,315 C760,265 860,205 1000,130"
          fill="none"
          stroke="#34D399"
          strokeWidth="2"
          strokeOpacity="0.55"
          className="fs-line-sec"
        />

        {/* Curva principal brilhante subindo */}
        <path
          d="M0,520 C120,500 180,445 270,415 C370,382 420,405 520,315 C610,235 690,260 770,180 C845,105 920,120 1000,52"
          fill="none"
          stroke="url(#login-stroke-main)"
          strokeWidth="3.5"
          filter="url(#login-neon)"
          className="fs-line-main"
        />

        {/* Ponto luminoso no topo da projeção */}
        <circle cx="988" cy="59" r="8" fill="#6EE7B7" className="fs-beacon" filter="url(#login-neon)" />
        <circle cx="988" cy="59" r="4" fill="#FFFFFF" />
      </svg>

      {/* Indicadores flutuando suavemente */}
      {tickers.map((tk, i) => (
        <span
          key={i}
          className="fs-ticker hidden sm:inline-block absolute text-xs font-bold tracking-wider px-2.5 py-1 rounded-lg border border-emerald-400/30 bg-emerald-500/10 text-emerald-300"
          style={{ left: tk.left, top: tk.top, animationDelay: tk.delay }}
        >
          {tk.text}
        </span>
      ))}
    </div>
  );
}
