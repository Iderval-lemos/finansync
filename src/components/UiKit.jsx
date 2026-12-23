import React, { useState } from "react";
import { Check, ChevronDown, X } from "lucide-react";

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
  { name: "Outro Cartão", color: "#64748B" }
];

export function BankLogo({ name = "", size = "sm" }) {
  const clean = String(name).replace("Cartão: ", "").trim();
  const box = size === "md" ? "w-8 h-6 text-[10px]" : "w-7 h-5 text-[9px]";

  switch (clean) {
    case "Nubank":
      return (
        <span className={`${box} rounded-md bg-[#8A05BE] text-white font-black inline-flex items-center justify-center shrink-0 tracking-tighter shadow-sm`}>
          Nu
        </span>
      );
    case "Caixa":
      return (
        <span className={`${box} rounded-md bg-[#005CA9] inline-flex items-center justify-center shrink-0 shadow-sm`}>
          <svg viewBox="0 0 24 24" className="w-4 h-4">
            <path d="M5 6l7 6-7 6h4l5-4.3L19 18h-4l-3-2.6L9 18" fill="#F39200" />
            <path d="M19 6l-7 6-3-2.6L13 6z" fill="#FFFFFF" />
          </svg>
        </span>
      );
    case "Santander Way":
      return (
        <span className={`${box} rounded-md bg-[#EC0000] inline-flex items-center justify-center shrink-0 shadow-sm`}>
          <svg viewBox="0 0 24 24" className="w-4 h-4" fill="white">
            <path d="M12 4c1 3 3.5 4.2 3.5 7 0 1.4-.8 2.4-1.5 3 .8-.2 2-1.1 2-2.8 2 1.2 3 3 3 5 0 2.8-3 4.8-7 4.8s-7-2-7-4.8c0-2 1-3.8 3-5 0 1.7 1.2 2.6 2 2.8-.7-.6-1.5-1.6-1.5-3C8.5 8.2 11 7 12 4z" />
          </svg>
        </span>
      );
    case "Itaú":
      return (
        <span className={`${box} rounded-md bg-[#EC7000] text-[#003399] font-extrabold inline-flex items-center justify-center shrink-0 shadow-sm`}>
          <span className="bg-[#003399] text-[#FFDE00] px-1 rounded-[3px] leading-tight">Itaú</span>
        </span>
      );
    case "Bradesco":
      return (
        <span className={`${box} rounded-md bg-[#CC092F] inline-flex items-center justify-center shrink-0 shadow-sm`}>
          <svg viewBox="0 0 24 24" className="w-4 h-4" fill="none" stroke="white" strokeWidth="2.2" strokeLinecap="round">
            <path d="M5 17c2-5 12-5 14 0" />
            <path d="M8 14c1.5-3 6.5-3 8 0" />
            <line x1="12" y1="8" x2="12" y2="17" />
          </svg>
        </span>
      );
    case "Banco do Brasil":
      return (
        <span className={`${box} rounded-md bg-[#F9DD16] text-[#0038A8] font-black inline-flex items-center justify-center shrink-0 shadow-sm`}>
          BB
        </span>
      );
    case "Inter":
      return (
        <span className={`${box} rounded-md bg-[#FF7A00] text-white font-bold inline-flex items-center justify-center shrink-0 shadow-sm`}>
          inter
        </span>
      );
    case "C6 Bank":
      return (
        <span className={`${box} rounded-md bg-[#18181B] border border-zinc-600 text-white font-bold inline-flex items-center justify-center shrink-0 shadow-sm`}>
          C6
        </span>
      );
    case "Mercado Pago":
      return (
        <span className={`${box} rounded-md bg-[#009EE3] text-white font-extrabold inline-flex items-center justify-center shrink-0 shadow-sm`}>
          MP
        </span>
      );
    case "PicPay":
      return (
        <span className={`${box} rounded-md bg-[#11C76F] text-white font-black inline-flex items-center justify-center shrink-0 shadow-sm`}>
          P
        </span>
      );
    case "XP":
      return (
        <span className={`${box} rounded-md bg-[#18181B] border border-[#D4AF37] text-[#D4AF37] font-black inline-flex items-center justify-center shrink-0 shadow-sm`}>
          XP
        </span>
      );
    default:
      return (
        <span className={`${box} rounded-md bg-slate-600 text-white font-bold inline-flex items-center justify-center shrink-0 shadow-sm`}>
          💳
        </span>
      );
  }
}

export function NiceSelect({
  label,
  value,
  onChange,
  options = [],
  placeholder = "Selecione...",
  isDark = true,
  t,
  compact = false
}) {
  const [open, setOpen] = useState(false);

  const normalized = options.map((opt) =>
    typeof opt === "object" ? opt : { value: opt, label: String(opt) }
  );
  const selected = normalized.find((o) => String(o.value) === String(value));

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={`w-full border flex items-center justify-between gap-2 text-left transition ${
          compact ? "rounded-lg px-2.5 py-1 text-xs font-semibold" : "rounded-xl px-3 py-2 text-xs"
        } ${t.input} hover:border-emerald-500/50`}
      >
        <span className="flex items-center gap-2 min-w-0 truncate">
          {selected?.card && <BankLogo name={selected.card} />}
          <span className="truncate">{selected ? selected.label : placeholder}</span>
        </span>
        <ChevronDown className={`w-3.5 h-3.5 shrink-0 transition-transform ${open ? "rotate-180" : ""} ${t.muted}`} />
      </button>

      {open && (
        <div
          onClick={() => setOpen(false)}
          className="no-print fixed inset-0 z-[80] bg-black/55 backdrop-blur-[2px] flex items-end sm:items-center justify-center p-0 sm:p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className={`w-full sm:max-w-sm border rounded-t-3xl sm:rounded-2xl p-3 shadow-2xl space-y-2 max-h-[75vh] flex flex-col ${t.card}`}
          >
            <div className={`flex items-center justify-between px-2 py-1.5 border-b ${t.divider}`}>
              <span className={`text-xs font-semibold ${t.muted}`}>{label || "Escolha uma opção"}</span>
              <button type="button" onClick={() => setOpen(false)} className={`p-1 rounded-lg ${t.muted}`}>
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="overflow-y-auto space-y-1 pr-1">
              {normalized.map((opt) => {
                const isSelected = String(opt.value) === String(value);
                return (
                  <button
                    key={String(opt.value)}
                    type="button"
                    onClick={() => {
                      onChange(opt.value);
                      setOpen(false);
                    }}
                    className={`w-full px-3 py-2.5 rounded-xl text-xs flex items-center justify-between gap-2 transition ${
                      isSelected
                        ? `bg-emerald-500/15 font-semibold ${t.emeraldText}`
                        : isDark
                          ? "hover:bg-white/5 text-[#EFE3CF]"
                          : "hover:bg-slate-100 text-slate-800"
                    }`}
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      {opt.card && <BankLogo name={opt.card} size="md" />}
                      <span className="truncate">{opt.label}</span>
                    </span>
                    {isSelected && <Check className={`w-4 h-4 shrink-0 ${t.emeraldText}`} />}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
