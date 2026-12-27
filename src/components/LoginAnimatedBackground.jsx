import React from "react";

const CANDLES = [
  { x: 6, h: 11, y: 74, up: true },
  { x: 14, h: 16, y: 66, up: true },
  { x: 22, h: 9, y: 70, up: false },
  { x: 30, h: 20, y: 56, up: true },
  { x: 38, h: 14, y: 52, up: true },
  { x: 46, h: 10, y: 58, up: false },
  { x: 55, h: 22, y: 42, up: true },
  { x: 64, h: 16, y: 40, up: true },
  { x: 72, h: 12, y: 46, up: false },
  { x: 81, h: 25, y: 26, up: true },
  { x: 89, h: 22, y: 16, up: true },
  { x: 96, h: 26, y: 10, up: true }
];

export const LoginAnimatedBackground = React.memo(function LoginAnimatedBackground() {
  return (
    <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden select-none">
      <style>{`
        @keyframes fsDrawLineFast {
          0% { stroke-dashoffset: 1800; opacity: 0.45; }
          60% { stroke-dashoffset: 0; opacity: 0.95; }
          100% { stroke-dashoffset: 0; opacity: 0.7; }
        }
        @keyframes fsBeaconScale {
          0%, 100% { transform: scale(0.9); opacity: 0.85; }
          50% { transform: scale(1.35); opacity: 0.35; }
        }
        .fs-line-fast {
          stroke-dasharray: 1800;
          animation: fsDrawLineFast 5.5s ease-out infinite alternate;
        }
        .fs-beacon-fast {
          transform-box: fill-box;
          transform-origin: center;
          animation: fsBeaconScale 2.4s ease-in-out infinite;
        }
      `}</style>

      {/* Brilho suave sem blur pesado de GPU (10x mais rápido no celular) */}
      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse 80% 55% at 50% 0%, rgba(16,185,129,0.22) 0%, rgba(16,185,129,0.05) 48%, transparent 75%), radial-gradient(circle at 88% 88%, rgba(52,211,153,0.14) 0%, transparent 55%)"
        }}
      />

      {/* Grade financeira leve */}
      <svg className="absolute inset-0 w-full h-full opacity-25" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <pattern id="login-fin-grid-fast" width="48" height="48" patternUnits="userSpaceOnUse">
            <path d="M 48 0 L 0 0 0 48" fill="none" stroke="rgba(16,185,129,0.26)" strokeWidth="0.8" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#login-fin-grid-fast)" />
      </svg>

      {/* Candles e curva de projeção sem feGaussianBlur (60fps liso ao digitar!) */}
      <svg
        viewBox="0 0 1000 600"
        preserveAspectRatio="none"
        className="absolute inset-0 w-full h-full opacity-50"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <linearGradient id="login-area-fast" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#10B981" stopOpacity="0.28" />
            <stop offset="65%" stopColor="#10B981" stopOpacity="0.06" />
            <stop offset="100%" stopColor="#10B981" stopOpacity="0" />
          </linearGradient>
        </defs>

        {CANDLES.map((c, idx) => {
          const cx = c.x * 10;
          const cy = c.y * 6;
          const ch = c.h * 5;
          const fill = c.up ? "#10B981" : "#FB7185";
          return (
            <g key={idx} opacity="0.5">
              <line x1={cx} y1={cy - 18} x2={cx} y2={cy + ch + 14} stroke={fill} strokeWidth="2" />
              <rect x={cx - 8} y={cy} width="16" height={ch} rx="3" fill={fill} />
            </g>
          );
        })}

        <path
          d="M0,520 C120,500 180,445 270,415 C370,382 420,405 520,315 C610,235 690,260 770,180 C845,105 920,120 1000,52 L1000,600 L0,600 Z"
          fill="url(#login-area-fast)"
        />
        <path
          d="M0,555 C150,530 240,480 350,455 C470,428 540,365 650,315 C760,265 860,205 1000,130"
          fill="none"
          stroke="#34D399"
          strokeWidth="2"
          strokeOpacity="0.45"
        />
        <path
          d="M0,520 C120,500 180,445 270,415 C370,382 420,405 520,315 C610,235 690,260 770,180 C845,105 920,120 1000,52"
          fill="none"
          stroke="#34D399"
          strokeWidth="3.5"
          className="fs-line-fast"
        />

        <circle cx="988" cy="59" r="11" fill="#34D399" className="fs-beacon-fast" />
        <circle cx="988" cy="59" r="4.5" fill="#FFFFFF" />
      </svg>
    </div>
  );
});
