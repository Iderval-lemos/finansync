import React, { useEffect, useRef, useState } from "react";
import { Check, ChevronDown, ChevronLeft, ChevronRight, Home, ShoppingCart, Bus, Utensils, HeartPulse, Gamepad2, ShoppingBag, GraduationCap, Banknote, Tag, PawPrint, Tv, Dumbbell, FileText, Shield, Shirt, Gift, Wrench, Plane, Sparkles } from "lucide-react";

export const CREDIT_CARDS = [
  { name: "Nubank", color: "#8A05BE" },
  { name: "Caixa", color: "#005CA9" },
  { name: "Santander Way", color: "#EC0000" },
  { name: "Itaú", color: "#EC7000" },
  { name: "Bradesco", color: "#CC092F" },
  { name: "Banco do Brasil", color: "#EAB308" },
  { name: "Inter", color: "#FF7A00" },
  { name: "C6 Bank", color: "#27272A" },
  { name: "Mercado Pago", color: "#009EE3" },
  { name: "PicPay", color: "#11C76F" },
  { name: "XP", color: "#D4AF37" },
  { name: "BTG Pactual", color: "#1E3A5F" },
  { name: "Safra", color: "#C9A227" },
  { name: "Banco Original", color: "#00A859" },
  { name: "Porto Seguro", color: "#0096D6" },
  { name: "Neon", color: "#00C2CB" },
  { name: "Will Bank", color: "#7C3AED" },
  { name: "Ame Digital", color: "#FF6B00" },
  { name: "PagBank", color: "#0057FF" },
  { name: "Banrisul", color: "#003C8F" },
  { name: "Sicoob", color: "#00A650" },
  { name: "Outro Cartão", color: "#64748B" }
];

export function GlobalStyles({ isDark }) {
  return (
    <style>{`
      @keyframes dropDown { from { opacity: 0; transform: translateY(-8px) scale(0.97); } to { opacity: 1; transform: translateY(0) scale(1); } }
      @keyframes dropUp { from { opacity: 0; transform: translateY(8px) scale(0.97); } to { opacity: 1; transform: translateY(0) scale(1); } }
      @keyframes slideFromRight { 0% { opacity: 0; transform: translateX(46px) scale(0.985); } 65% { opacity: 1; transform: translateX(-6px) scale(1.002); } 100% { opacity: 1; transform: translateX(0) scale(1); } }
      @keyframes slideFromLeft { 0% { opacity: 0; transform: translateX(-46px) scale(0.985); } 65% { opacity: 1; transform: translateX(6px) scale(1.002); } 100% { opacity: 1; transform: translateX(0) scale(1); } }
      @keyframes stampPop { 0% { opacity: 0; transform: scale(2.1) rotate(-16deg); } 70% { opacity: 1; transform: scale(0.95) rotate(-6deg); } 100% { opacity: 1; transform: scale(1) rotate(-7deg); } }
.animate-dropDown { animation: dropDown 0.2s cubic-bezier(0.34, 1.4, 0.64, 1) forwards; }
.animate-dropUp { animation: dropUp 0.2s cubic-bezier(0.34, 1.4, 0.64, 1) forwards; }
.animate-slideRight { animation: slideFromRight 0.38s cubic-bezier(0.22, 1, 0.36, 1) forwards; }
.animate-slideLeft { animation: slideFromLeft 0.38s cubic-bezier(0.22, 1, 0.36, 1) forwards; }
.animate-stampPop { animation: stampPop 0.45s cubic-bezier(0.22, 1, 0.36, 1) forwards; }
      * { scrollbar-width: thin; scrollbar-color: ${isDark ? "rgba(16,185,129,0.28) transparent" : "rgba(100,116,139,0.3) transparent"}; }
      ::-webkit-scrollbar { width: 5px; height: 5px; }
      ::-webkit-scrollbar-track { background: transparent; }
      ::-webkit-scrollbar-thumb { background: ${isDark ? "rgba(16,185,129,0.28)" : "rgba(100,116,139,0.3)"}; border-radius: 999px; }
      ::-webkit-scrollbar-thumb:hover { background: rgba(16,185,129,0.55); }
    `}</style>
  );
}

export function CategoryIcon({ name = "" }) {
  const raw = String(name).trim();
  // Remove emojis do início (e espaços) e normaliza acentos/case para comparar com o mapa
  const semEmoji = raw.replace(/^[\p{Emoji_Presentation}\p{Extended_Pictographic}\uFE0F\u200D\s]+/u, "").trim();
  const norm = (s) => String(s).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const cat = semEmoji;
  const catNorm = norm(semEmoji);
  const map = {
    "Moradia": { Icon: Home, cls: "bg-amber-500/15 text-amber-400" },
    "Mercado": { Icon: ShoppingCart, cls: "bg-emerald-500/15 text-emerald-400" },
    "Transporte": { Icon: Bus, cls: "bg-sky-500/15 text-sky-400" },
    "Restaurante": { Icon: Utensils, cls: "bg-orange-500/15 text-orange-400" },
    "Saúde": { Icon: HeartPulse, cls: "bg-rose-500/15 text-rose-400" },
    "Lazer": { Icon: Gamepad2, cls: "bg-violet-500/15 text-violet-400" },
    "Compras": { Icon: ShoppingBag, cls: "bg-cyan-500/15 text-cyan-400" },
    "Educação": { Icon: GraduationCap, cls: "bg-indigo-500/15 text-indigo-400" },
    "Renda": { Icon: Banknote, cls: "bg-emerald-500/15 text-emerald-400" },
    "Renda Extra": { Icon: Banknote, cls: "bg-emerald-500/15 text-emerald-400" },
    "Pets": { Icon: PawPrint, cls: "bg-pink-500/15 text-pink-400" },
    "Assinaturas": { Icon: Tv, cls: "bg-red-500/15 text-red-400" },
    "Academia / Esportes": { Icon: Dumbbell, cls: "bg-lime-500/15 text-lime-400" },
    "Impostos e Taxas": { Icon: FileText, cls: "bg-slate-500/15 text-slate-400" },
    "Seguros": { Icon: Shield, cls: "bg-blue-500/15 text-blue-400" },
    "Vestuário": { Icon: Shirt, cls: "bg-rose-500/15 text-rose-400" },
    "Presentes e Doações": { Icon: Gift, cls: "bg-purple-500/15 text-purple-400" },
    "Manutenção e Reparos": { Icon: Wrench, cls: "bg-orange-500/15 text-orange-400" },
    "Viagens": { Icon: Plane, cls: "bg-cyan-500/15 text-cyan-400" },
    "Beleza e Cuidados": { Icon: Sparkles, cls: "bg-fuchsia-500/15 text-fuchsia-400" },
    "Outros": { Icon: Tag, cls: "bg-slate-500/15 text-slate-400" }
  };
  let cfg = map[cat];
  if (!cfg) {
    const key = Object.keys(map).find((k) => norm(k) === catNorm);
    cfg = key ? map[key] : { Icon: Tag, cls: "bg-slate-500/15 text-slate-400" };
  }
  const Ico = cfg.Icon;
  return (
    <span className={`w-6 h-6 rounded-lg inline-flex items-center justify-center shrink-0 ${cfg.cls}`}>
      <Ico className="w-3.5 h-3.5" />
    </span>
  );
}

export function BankLogo({ name = "", size = "sm" }) {
  const clean = String(name).replace("Cartão: ", "").trim();
  const box = size === "md" ? "w-8 h-6 text-[10px]" : "w-7 h-5 text-[9px]";
  if (clean === "Nubank") return <span className={`${box} rounded-md bg-[#8A05BE] text-white font-black inline-flex items-center justify-center shrink-0 tracking-tighter`}>Nu</span>;
  if (clean === "Caixa") return <span className={`${box} rounded-md bg-[#005CA9] inline-flex items-center justify-center shrink-0`}><svg viewBox="0 0 24 24" className="w-4 h-4"><path d="M5 6l7 6-7 6h4l5-4.3L19 18h-4l-3-2.6L9 18" fill="#F39200" /><path d="M19 6l-7 6-3-2.6L13 6z" fill="#FFF" /></svg></span>;
  if (clean === "Santander Way") return <span className={`${box} rounded-md bg-[#EC0000] inline-flex items-center justify-center shrink-0`}><svg viewBox="0 0 24 24" className="w-4 h-4" fill="white"><path d="M12 4c1 3 3.5 4.2 3.5 7 0 1.4-.8 2.4-1.5 3 .8-.2 2-1.1 2-2.8 2 1.2 3 3 3 5 0 2.8-3 4.8-7 4.8s-7-2-7-4.8c0-2 1-3.8 3-5 0 1.7 1.2 2.6 2 2.8-.7-.6-1.5-1.6-1.5-3C8.5 8.2 11 7 12 4z" /></svg></span>;
  if (clean === "Itaú") return <span className={`${box} rounded-md bg-[#EC7000] font-extrabold inline-flex items-center justify-center shrink-0`}><span className="bg-[#003399] text-[#FFDE00] px-1 rounded-[3px] leading-tight">Itaú</span></span>;
  if (clean === "Bradesco") return <span className={`${box} rounded-md bg-[#CC092F] inline-flex items-center justify-center shrink-0`}><svg viewBox="0 0 24 24" className="w-4 h-4" fill="none" stroke="white" strokeWidth="2.2" strokeLinecap="round"><path d="M5 17c2-5 12-5 14 0" /><path d="M8 14c1.5-3 6.5-3 8 0" /><line x1="12" y1="8" x2="12" y2="17" /></svg></span>;
  if (clean === "Banco do Brasil") return <span className={`${box} rounded-md bg-[#F9DD16] text-[#0038A8] font-black inline-flex items-center justify-center shrink-0`}>BB</span>;
  if (clean === "Inter") return <span className={`${box} rounded-md bg-[#FF7A00] text-white font-bold inline-flex items-center justify-center shrink-0`}>inter</span>;
  if (clean === "C6 Bank") return <span className={`${box} rounded-md bg-[#18181B] border border-zinc-600 text-white font-bold inline-flex items-center justify-center shrink-0`}>C6</span>;
  if (clean === "Mercado Pago") return <span className={`${box} rounded-md bg-[#009EE3] text-white font-extrabold inline-flex items-center justify-center shrink-0`}>MP</span>;
  if (clean === "PicPay") return <span className={`${box} rounded-md bg-[#11C76F] text-white font-black inline-flex items-center justify-center shrink-0`}>P</span>;
  if (clean === "XP") return <span className={`${box} rounded-md bg-[#18181B] border border-[#D4AF37] text-[#D4AF37] font-black inline-flex items-center justify-center shrink-0`}>XP</span>;
  return <span className={`${box} rounded-md bg-slate-600 text-white font-bold inline-flex items-center justify-center shrink-0`}>💳</span>;
}

export function NiceSelect({ value, onChange, options = [], placeholder = "Selecione...", isDark = true, t, compact = false, dropUp = false }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const normalized = options.map((opt) => (typeof opt === "object" ? opt : { value: opt, label: String(opt) }));
  const selected = normalized.find((o) => String(o.value) === String(value));

  useEffect(() => {
    if (!open) return;
    const onDoc = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, [open]);

  return (
    <div ref={ref} className="relative w-full">
      <button style={{ height: "38px", minHeight: "38px", maxHeight: "38px", paddingTop: 0, paddingBottom: 0, boxSizing: "border-box" }}
        type="button"
        onClick={() => setOpen((o) => !o)}
        className={`w-full border flex items-center justify-between gap-2 text-left transition ${
          compact ? "rounded-lg px-2.5 py-1 text-xs font-semibold" : "rounded-xl px-3 py-2 text-xs"
        } ${open ? "border-emerald-500 ring-1 ring-emerald-500/30" : "hover:border-emerald-500/50"} ${t.input}`}
      >
        <span className="flex items-center gap-2 min-w-0 truncate">
          {selected?.card && <BankLogo name={selected.card} />}
          {selected?.category && <span className="inline-flex items-center justify-center shrink-0 scale-[0.82] -my-1 -ml-0.5"><CategoryIcon name={selected.category} /></span>}
          <span className="truncate">{selected ? selected.label : placeholder}</span>
        </span>
        <ChevronDown className={`w-3.5 h-3.5 shrink-0 transition-transform duration-200 ${open ? "rotate-180 text-emerald-400" : t.muted}`} />
      </button>

      {open && (
        <div
          className={`absolute left-0 right-0 min-w-[175px] z-[90] border rounded-xl p-1.5 shadow-2xl max-h-56 overflow-y-auto space-y-0.5 backdrop-blur-md ${
            dropUp ? "bottom-full mb-1.5 animate-dropUp" : "top-full mt-1.5 animate-dropDown"
          } ${isDark ? "bg-[#151C19]/95 border-[#EFE3CF]/15" : "bg-white/95 border-slate-200"}`}
        >
          {normalized.map((opt) => {
            const isSel = String(opt.value) === String(value);
            return (
              <button
                key={String(opt.value)}
                type="button"
                onClick={() => { onChange(opt.value); setOpen(false); }}
                className={`w-full px-2.5 py-2 rounded-lg text-xs flex items-center justify-between gap-2 transition-colors ${
                  isSel
                    ? `bg-emerald-500/15 font-semibold ${t.emeraldText}`
                    : isDark ? "hover:bg-white/5 text-[#EFE3CF]" : "hover:bg-slate-100 text-slate-800"
                }`}
              >
                <span className="flex items-center gap-2 min-w-0">
                  {opt.card && <BankLogo name={opt.card} />}
                  {opt.category && <span className="inline-flex items-center justify-center shrink-0 scale-[0.82] -my-1 -ml-0.5"><CategoryIcon name={opt.category} /></span>}
                  <span className="truncate">{opt.label}</span>
                </span>
                {isSel && <Check className={`w-3.5 h-3.5 shrink-0 ${t.emeraldText}`} />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function YearPicker({ value, onChange, isDark = true, t, compact = false, dropUp = false }) {
  const [open, setOpen] = useState(false);
  const [baseYear, setBaseYear] = useState(() => Math.floor(Number(value || new Date().getFullYear()) / 12) * 12);
  const ref = useRef(null);

  useEffect(() => {
    if (!open) return;
    const onDoc = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, [open]);

  const years = Array.from({ length: 12 }, (_, i) => baseYear + i).filter((y) => y >= 1950 && y <= 2100);

  return (
    <div ref={ref} className="relative w-full">
      <button
        type="button"
        onClick={() => { setBaseYear(Math.floor(Number(value || new Date().getFullYear()) / 12) * 12); setOpen((o) => !o); }}
        className={`w-full border flex items-center justify-between gap-1.5 transition tabular-nums ${
          compact ? "rounded-lg px-2.5 py-1 text-xs font-semibold" : "rounded-xl px-3 py-2 text-xs"
        } ${open ? "border-emerald-500 ring-1 ring-emerald-500/30" : "hover:border-emerald-500/50"} ${t.input}`}
      >
        <span>{value}</span>
        <ChevronDown className={`w-3.5 h-3.5 shrink-0 transition-transform duration-200 ${open ? "rotate-180 text-emerald-400" : t.muted}`} />
      </button>

      {open && (
        <div
          className={`absolute left-0 w-56 z-[95] border rounded-2xl p-3 shadow-2xl space-y-2.5 backdrop-blur-md ${
            dropUp ? "bottom-full mb-1.5 animate-dropUp" : "top-full mt-1.5 animate-dropDown"
          } ${isDark ? "bg-[#151C19]/95 border-[#EFE3CF]/15" : "bg-white/95 border-slate-200"}`}
        >
          <div className="flex items-center justify-between">
            <button type="button" disabled={baseYear <= 1950} onClick={() => setBaseYear((y) => Math.max(1950, y - 12))} className={`p-1 rounded-lg disabled:opacity-30 ${t.surface}`}><ChevronLeft className="w-3.5 h-3.5" /></button>
            <span className="text-xs font-bold tabular-nums">{years[0]} – {years[years.length - 1]}</span>
            <button type="button" disabled={baseYear + 12 > 2100} onClick={() => setBaseYear((y) => y + 12)} className={`p-1 rounded-lg disabled:opacity-30 ${t.surface}`}><ChevronRight className="w-3.5 h-3.5" /></button>
          </div>
          <div className="grid grid-cols-3 gap-1.5">
            {years.map((y) => {
              const sel = Number(value) === y;
              return (
                <button
                  key={y}
                  type="button"
                  onClick={() => { onChange(y); setOpen(false); }}
                  className={`py-1.5 rounded-lg text-xs font-semibold tabular-nums transition ${
                    sel ? "bg-emerald-500 text-[#0F1412]" : isDark ? "hover:bg-white/10 text-[#EFE3CF]" : "hover:bg-slate-100 text-slate-800"
                  }`}
                >
                  {y}
                </button>
              );
            })}
          </div>
          <button
            type="button"
            onClick={() => { const cur = new Date().getFullYear(); onChange(cur); setOpen(false); }}
            className={`w-full py-1 rounded-lg text-[11px] font-medium border ${t.surface} ${t.emeraldText}`}
          >
            Ano atual ({new Date().getFullYear()})
          </button>
        </div>
      )}
    </div>
  );
}

export function FireworksOverlay({ trigger }) {
  const canvasRef = useRef(null);
  useEffect(() => {
    if (!trigger) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    const colors = ["#10B981", "#F59E0B", "#38BDF8", "#FB7185", "#A78BFA", "#FDE047"];
    const particles = [];
    const burst = (cx, cy) => {
      for (let i = 0; i < 42; i++) {
        const ang = (Math.PI * 2 * i) / 42 + Math.random() * 0.2;
        const spd = 2 + Math.random() * 5.5;
        particles.push({ x: cx, y: cy, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd, alpha: 1, color: colors[i % colors.length], size: 2 + Math.random() * 2.5 });
      }
    };
    burst(canvas.width * 0.3, canvas.height * 0.35);
    setTimeout(() => burst(canvas.width * 0.7, canvas.height * 0.3), 250);
    setTimeout(() => burst(canvas.width * 0.5, canvas.height * 0.25), 550);

    let raf;
    let frames = 0;
    const loop = () => {
      frames++;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      particles.forEach((p) => {
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.08;
        p.alpha -= 0.013;
        if (p.alpha > 0) {
          ctx.globalAlpha = p.alpha;
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.fill();
        }
      });
      if (frames < 140) raf = requestAnimationFrame(loop);
      else ctx.clearRect(0, 0, canvas.width, canvas.height);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [trigger]);

  if (!trigger) return null;
  return <canvas ref={canvasRef} className="no-print fixed inset-0 z-[100] pointer-events-none" />;
}
