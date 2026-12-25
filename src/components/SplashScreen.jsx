import React, { useEffect, useState } from "react";

export function SplashScreen({ onDone }) {
  const [fading, setFading] = useState(false);

  useEffect(() => {
    // 3 segundos completos visíveis + fade-out suave de 0.45s
    const fadeTimer = setTimeout(() => setFading(true), 2650);
    const doneTimer = setTimeout(() => {
      onDone?.();
    }, 3100);
    return () => {
      clearTimeout(fadeTimer);
      clearTimeout(doneTimer);
    };
  }, [onDone]);

  return (
    <div
      aria-hidden="true"
      className={`fixed inset-0 z-[9999] flex flex-col items-center justify-center px-6 transition-all duration-500 ease-out select-none ${
        fading ? "opacity-0 scale-[1.02] pointer-events-none" : "opacity-100 scale-100"
      }`}
      style={{ backgroundColor: "#0F1412" }}
    >
      <style>{`
        @keyframes fsSplashLogoIn {
          0% { opacity: 1; transform: scale(0.92); }
          100% { opacity: 1; transform: scale(1); }
        }
        @keyframes fsSplashTextIn {
          0% { opacity: 0; transform: translateY(10px); }
          100% { opacity: 1; transform: translateY(0); }
        }
        @keyframes fsSplashGlow {
          0%, 100% { opacity: 0.45; transform: scale(0.96); }
          50% { opacity: 0.85; transform: scale(1.06); }
        }
        @keyframes fsSplashBar {
          0% { width: 0%; }
          100% { width: 100%; }
        }
        .fs-splash-logo {
          animation: fsSplashLogoIn 0.45s cubic-bezier(0.22, 1, 0.36, 1) forwards;
        }
        .fs-splash-title {
          opacity: 0;
          animation: fsSplashTextIn 0.55s cubic-bezier(0.22, 1, 0.36, 1) 0.1s forwards;
        }
        .fs-splash-tagline {
          opacity: 0;
          animation: fsSplashTextIn 0.55s cubic-bezier(0.22, 1, 0.36, 1) 0.25s forwards;
        }
        .fs-splash-glow {
          animation: fsSplashGlow 2.8s ease-in-out infinite;
        }
        .fs-splash-bar {
          animation: fsSplashBar 2.55s cubic-bezier(0.4, 0, 0.2, 1) forwards;
        }
      `}</style>

      {/* Brilho ambiente esmeralda */}
      <div
        className="fs-splash-glow absolute w-72 h-72 rounded-full blur-3xl pointer-events-none"
        style={{
          background:
            "radial-gradient(circle, rgba(16,185,129,0.34) 0%, rgba(16,185,129,0.08) 50%, transparent 75%)"
        }}
      />

      {/* Conteúdo central */}
      <div className="relative z-10 flex flex-col items-center text-center max-w-sm">
        <div className="fs-splash-logo relative mb-5">
          <img
            src={`${import.meta.env.BASE_URL}logo-finansync.png?v=4`}
            alt="FinanSync"
            loading="eager"
            decoding="sync"
            className="w-24 h-24 rounded-3xl object-cover border border-emerald-400/50 shadow-2xl shadow-emerald-500/30"
          />
        </div>

        <div className="fs-splash-title space-y-1">
          <h1
            className="text-3xl sm:text-4xl font-extrabold tracking-tight"
            style={{ color: "#EAE6DC" }}
          >
            FinanSync
          </h1>
          <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-emerald-400">
            Gestão Financeira Inteligente
          </p>
        </div>

        <p
          className="fs-splash-tagline mt-4 text-sm sm:text-base font-medium leading-relaxed"
          style={{ color: "#B8C4BE" }}
        >
          Clareza hoje. Liberdade financeira amanhã.
        </p>

        {/* Barrinha de carregamento sincronizada com os 3 segundos */}
        <div className="fs-splash-tagline mt-7 w-40 h-1 rounded-full bg-white/10 overflow-hidden">
          <div className="fs-splash-bar h-full rounded-full bg-gradient-to-r from-emerald-600 via-emerald-400 to-emerald-300" />
        </div>
      </div>
    </div>
  );
}
