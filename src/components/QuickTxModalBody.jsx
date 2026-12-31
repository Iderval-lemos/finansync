import React, { useEffect, useMemo, useRef, useState } from "react";
import { Calendar, Car, Check, ChevronDown, Gamepad2, Globe, GraduationCap, Heart, Home, Lock, Repeat, ShoppingBag, ShoppingCart, Tag, Utensils, PawPrint, Tv, Dumbbell, FileText, Shield, Shirt, Gift, Wrench, Plane, Sparkles, Bus, HeartPulse, Banknote } from "lucide-react";

const SHORT_MONTHS = ["JAN", "FEV", "MAR", "ABR", "MAI", "JUN", "JUL", "AGO", "SET", "OUT", "NOV", "DEZ"];
const FULL_MONTHS = [
  "Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho",
  "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"
];

const QUICK_SUGGESTIONS = {
  income: [
    { label: "Salário", category: "Outros" },
    { label: "Freela", category: "Outros" },
    { label: "Bônus", category: "Outros" },
    { label: "Renda Extra", category: "Outros" }
  ],
  fixed: [
    { label: "Aluguel", category: "Moradia" },
    { label: "Energia", category: "Moradia" },
    { label: "Internet", category: "Moradia" },
    { label: "Água", category: "Moradia" },
    { label: "Academia", category: "Saúde" }
  ],
  variable: [
    { label: "Mercado", category: "Mercado" },
    { label: "Restaurante", category: "Restaurante" },
    { label: "Uber / Combustível", category: "Transporte" },
    { label: "Farmácia", category: "Saúde" },
    { label: "Lazer", category: "Lazer" }
  ]
};

const PAYMENT_OPTIONS = ["Pix", "Débito", "Dinheiro", "Boleto", "Cartão"];

const CATEGORY_STYLES = {
  "moradia": { icon: Home, color: "#FBBF24", bg: "rgba(245,158,11,0.16)" },
  "mercado": { icon: ShoppingCart, color: "#34D399", bg: "rgba(16,185,129,0.16)" },
  "transporte": { icon: Bus, color: "#38BDF8", bg: "rgba(56,189,248,0.16)" },
  "restaurante": { icon: Utensils, color: "#FB923C", bg: "rgba(249,115,22,0.16)" },
  "saúde": { icon: HeartPulse, color: "#FB7185", bg: "rgba(244,63,94,0.16)" },
  "saude": { icon: HeartPulse, color: "#FB7185", bg: "rgba(244,63,94,0.16)" },
  "lazer": { icon: Gamepad2, color: "#A78BFA", bg: "rgba(167,139,250,0.16)" },
  "compras": { icon: ShoppingBag, color: "#22D3EE", bg: "rgba(34,211,238,0.16)" },
  "educação": { icon: GraduationCap, color: "#818CF8", bg: "rgba(129,140,248,0.16)" },
  "educacao": { icon: GraduationCap, color: "#818CF8", bg: "rgba(129,140,248,0.16)" },
  "renda": { icon: Banknote, color: "#34D399", bg: "rgba(16,185,129,0.16)" },
  "renda extra": { icon: Banknote, color: "#34D399", bg: "rgba(16,185,129,0.16)" },
  "pets": { icon: PawPrint, color: "#F472B6", bg: "rgba(244,114,182,0.16)" },
  "assinaturas": { icon: Tv, color: "#F87171", bg: "rgba(248,113,113,0.16)" },
  "academia / esportes": { icon: Dumbbell, color: "#A3E635", bg: "rgba(163,230,53,0.16)" },
  "academia": { icon: Dumbbell, color: "#A3E635", bg: "rgba(163,230,53,0.16)" },
  "esportes": { icon: Dumbbell, color: "#A3E635", bg: "rgba(163,230,53,0.16)" },
  "impostos e taxas": { icon: FileText, color: "#94A3B8", bg: "rgba(148,163,184,0.16)" },
  "impostos": { icon: FileText, color: "#94A3B8", bg: "rgba(148,163,184,0.16)" },
  "seguros": { icon: Shield, color: "#60A5FA", bg: "rgba(96,165,250,0.16)" },
  "vestuário": { icon: Shirt, color: "#FB7185", bg: "rgba(251,113,133,0.16)" },
  "vestuario": { icon: Shirt, color: "#FB7185", bg: "rgba(251,113,133,0.16)" },
  "presentes e doações": { icon: Gift, color: "#C084FC", bg: "rgba(192,132,252,0.16)" },
  "presentes": { icon: Gift, color: "#C084FC", bg: "rgba(192,132,252,0.16)" },
  "doações": { icon: Gift, color: "#C084FC", bg: "rgba(192,132,252,0.16)" },
  "manutenção e reparos": { icon: Wrench, color: "#FB923C", bg: "rgba(251,146,60,0.16)" },
  "manutenção": { icon: Wrench, color: "#FB923C", bg: "rgba(251,146,60,0.16)" },
  "reparos": { icon: Wrench, color: "#FB923C", bg: "rgba(251,146,60,0.16)" },
  "viagens": { icon: Plane, color: "#22D3EE", bg: "rgba(34,211,238,0.16)" },
  "beleza e cuidados": { icon: Sparkles, color: "#E879F9", bg: "rgba(232,121,249,0.16)" },
  "beleza": { icon: Sparkles, color: "#E879F9", bg: "rgba(232,121,249,0.16)" },
  "outros": { icon: Tag, color: "#94A3B8", bg: "rgba(148,163,184,0.16)" }
};

function safeStr(val, fallback = "") {
  if (val === null || val === undefined) return fallback;
  if (typeof val === "string") return val;
  if (typeof val === "number") return String(val);
  if (typeof val === "object") return String(val.name || val.label || val.title || fallback);
  return fallback;
}

function CatBadge({ name }) {
  const raw = safeStr(name, "Outros");
  // Remove emojis do início para comparar com o mapa
  const clean = raw.replace(/^[\p{Emoji_Presentation}\p{Extended_Pictographic}\uFE0F\u200D\s]+/u, "").trim();
  const st = CATEGORY_STYLES[clean.toLowerCase()] || CATEGORY_STYLES.outros;
  const Icon = st.icon || Tag;
  return (
    <span
      className="w-5 h-5 rounded-md flex items-center justify-center shrink-0"
      style={{ backgroundColor: st.bg, color: st.color }}
    >
      <Icon size={12} />
    </span>
  );
}

function SoftSelect({ value, onChange, options = [], renderOption, isDark = true, direction = "down" }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    if (!open) return;
    function onOut(e) {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    }
    document.addEventListener("mousedown", onOut);
    document.addEventListener("touchstart", onOut);
    return () => {
      document.removeEventListener("mousedown", onOut);
      document.removeEventListener("touchstart", onOut);
    };
  }, [open]);

  const current = options.find((o) => String(o.value) === String(value));

  return (
    <div ref={ref} className="relative w-full">
      <button
        type="button"
        onClick={() => setOpen((p) => !p)}
        className={`fs-soft-field w-full h-9 px-2.5 rounded-xl border text-xs font-semibold flex items-center justify-between gap-1.5 cursor-pointer transition ${
          open ? "border-emerald-500/80 ring-1 ring-emerald-500/30" : ""
        }`}
      >
        <span className="flex items-center gap-2 min-w-0 truncate">
          {current ? (renderOption ? renderOption(current) : current.label) : "Selecione..."}
        </span>
        <ChevronDown
          size={13}
          className={`shrink-0 opacity-70 transition-transform ${open ? "rotate-180 text-emerald-400" : ""}`}
        />
      </button>

      {open && (
        <div
          className={`absolute left-0 right-0 z-[95] rounded-2xl border p-1.5 shadow-2xl max-h-52 overflow-y-auto space-y-0.5 min-w-[110px] ${
            direction === "up" ? "bottom-full mb-1.5" : "top-full mt-1.5"
          } ${isDark ? "bg-[#121916] border-[#2A3832] text-[#EAE6DC]" : "bg-white border-zinc-200 text-zinc-900"}`}
        >
          {options.map((opt) => {
            const active = String(opt.value) === String(value);
            return (
              <button
                key={String(opt.value)}
                type="button"
                onClick={() => {
                  onChange(opt.value);
                  setOpen(false);
                }}
                className={`w-full px-2.5 py-2 rounded-xl text-xs font-semibold flex items-center justify-between gap-2 text-left border-0 cursor-pointer transition ${
                  active
                    ? "bg-emerald-500/15 text-emerald-400"
                    : isDark
                    ? "bg-transparent text-[#EAE6DC] hover:bg-white/5"
                    : "bg-transparent text-zinc-800 hover:bg-zinc-100"
                }`}
              >
                <span className="flex items-center gap-2 min-w-0 truncate">
                  {renderOption ? renderOption(opt) : opt.label}
                </span>
                {active && <Check size={13} className="text-emerald-400 shrink-0" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function QuickTxModalBody({
  form,
  setForm,
  editingTx,
  applyEditToSeries,
  setApplyEditToSeries,
  seriesCount = 0,
  categories = [],
  availableYears = [],
  isSharedMode = false,
  isDark = true,
  formatMoney
}) {
  const kind = form?.kind || "variable";
  const isIncome = kind === "income";
  const isFixed = kind === "fixed";

  const accentHex = isIncome ? "#34D399" : isFixed ? "#FBBF24" : "#FB7185";
  const accentLabel = isIncome ? "GANHO" : isFixed ? "DESPESA FIXA" : "DESPESA VARIÁVEL";

  const startMonth = Math.max(0, Math.min(11, Number(form?.startMonth ?? new Date().getMonth())));
  const startYear = Number(form?.startYear || new Date().getFullYear());
  const repeatMonths = Math.max(1, Math.min(360, Number(form?.repeatMonths) || 1));
  const numAmount = Math.abs(parseFloat(String(form?.amount || "0").replace(",", ".")) || 0);

  function fmt(v) {
    try {
      if (typeof formatMoney === "function") return String(formatMoney(v));
    } catch {}
    return Number(v || 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
  }

  const endPeriod = useMemo(() => {
    const totalMonths = startYear * 12 + startMonth + (repeatMonths - 1);
    const y = Math.floor(totalMonths / 12);
    const m = totalMonths % 12;
    return `${SHORT_MONTHS[m]}/${String(y).slice(2)}`;
  }, [startYear, startMonth, repeatMonths]);

  const safeCategories = useMemo(() => {
    const base = Array.isArray(categories) && categories.length > 0
      ? categories.map((c) => safeStr(c, "Outros"))
      : ["Moradia", "Mercado", "Transporte", "Restaurante", "Saúde", "Lazer", "Compras", "Educação", "Outros"];
    return base;
  }, [categories]);

  const safeYears = useMemo(() => {
    return Array.isArray(availableYears) && availableYears.length > 0
      ? availableYears
      : [startYear - 1, startYear, startYear + 1, startYear + 2];
  }, [availableYears, startYear]);

  // Status choices para cada tipo
  const statusChoices = isIncome
    ? ["Recebido", "Pendente"]
    : ["Pago", "Pendente", "Atrasado"];

  // Se o formulário não tiver status ou for vazio, define um padrão
  const currentStatusClean = String(form?.status || "").trim().toLowerCase();
  
  function isStatusSelected(st) {
    const target = st.toLowerCase();
    if (currentStatusClean === target) return true;
    if (target === "pendente" && (currentStatusClean === "pending" || currentStatusClean === "pendente")) return true;
    if ((target === "pago" || target === "recebido") && (currentStatusClean === "paid" || currentStatusClean === "pago" || currentStatusClean === "recebido")) return true;
    if (target === "atrasado" && (currentStatusClean === "late" || currentStatusClean === "atrasado")) return true;
    return false;
  }

  const currentPay = String(form?.paymentMethod || "Pix");
  const paymentList = PAYMENT_OPTIONS.includes(currentPay)
    ? PAYMENT_OPTIONS
    : [...PAYMENT_OPTIONS, currentPay];

  const suggestions = QUICK_SUGGESTIONS[kind] || [];

  const submitLabel = editingTx
    ? numAmount > 0
      ? `Salvar alterações • ${fmt(numAmount)}`
      : "Salvar alterações"
    : repeatMonths > 1 && numAmount > 0
    ? `Salvar ${repeatMonths}x de ${fmt(numAmount)}`
    : numAmount > 0
    ? `Salvar ${isIncome ? "Ganho" : isFixed ? "Despesa Fixa" : "Despesa Variável"} • ${fmt(numAmount)}`
    : isIncome
    ? "Adicionar Ganho"
    : isFixed
    ? "Adicionar Despesa Fixa"
    : "Adicionar Despesa Variável";

  return (
    <div className="space-y-4">
      {/* 1. HERO VALOR */}
      <div
        className={`rounded-2xl border px-4 py-3.5 text-center space-y-1 transition ${
          isDark ? "bg-white/[0.025] border-white/10" : "bg-zinc-50 border-zinc-200"
        }`}
      >
        <p
          className="text-[10px] font-extrabold uppercase tracking-[0.18em]"
          style={{ color: accentHex }}
        >
          {accentLabel} • {SHORT_MONTHS[startMonth]} / {startYear}
        </p>

        <div className="flex items-center justify-center gap-1.5 border-b pb-1.5 mx-auto max-w-[260px]" style={{ borderColor: `${accentHex}55` }}>
          <span className="text-lg font-bold opacity-60">R$</span>
          <input
            type="number"
            step="0.01"
            inputMode="decimal"
            placeholder="0,00"
            value={form?.amount ?? ""}
            onChange={(e) => setForm((p) => ({ ...p, amount: e.target.value }))}
            className="fs-hero-input w-full text-center text-3xl font-extrabold tracking-tight focus:outline-none"
            style={{ color: accentHex }}
            required
          />
        </div>
      </div>

      {/* 2. DESCRIÇÃO + SUGESTÕES */}
      <div className="space-y-2">
        <div>
          <label className="text-[11px] font-semibold opacity-75 block mb-1">Descrição</label>
          <input
            type="text"
            placeholder={isIncome ? "Ex.: Salário, Freela, Bônus..." : "Ex.: Aluguel, Mercado, Internet..."}
            value={form?.description || ""}
            onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
            className="fs-soft-field w-full h-10 px-3.5 rounded-xl border text-xs sm:text-sm font-medium focus:outline-none"
            required
          />
        </div>

        {!editingTx && suggestions.length > 0 && (
          <div className="flex items-center gap-1.5 overflow-x-auto fs-no-scrollbar pb-0.5">
            {suggestions.map((sg) => {
              const active = String(form?.description || "").toLowerCase() === sg.label.toLowerCase();
              return (
                <button
                  key={sg.label}
                  type="button"
                  onClick={() => {
                    const matchedCat = safeCategories.find(
                      (c) => c.toLowerCase() === sg.category.toLowerCase()
                    );
                    setForm((p) => ({
                      ...p,
                      description: sg.label,
                      ...(matchedCat ? { category: matchedCat } : {})
                    }));
                  }}
                  className={`fs-chip shrink-0 px-2.5 py-1 rounded-full text-[11px] font-semibold border transition cursor-pointer ${
                    active ? "fs-chip-active" : ""
                  }`}
                >
                  {sg.label}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* 3. STATUS (com cores garantidas: Verde, Amarelo e Vermelho) */}
      <div>
        <label className="text-[11px] font-semibold opacity-75 block mb-1.5">Status</label>
        <div className={`grid gap-1.5 ${statusChoices.length === 2 ? "grid-cols-2" : "grid-cols-3"}`}>
          {statusChoices.map((st) => {
            const active = isStatusSelected(st);
            const isPaid = st === "Pago" || st === "Recebido";
            const isLate = st === "Atrasado";
            const isPending = !isPaid && !isLate;

            let statusClass = "fs-btn-status-off";
            let dotColor = "#9CA3AF";

            if (active) {
              if (isPaid) {
                statusClass = "fs-btn-status-paid";
                dotColor = "#34D399";
              } else if (isPending) {
                statusClass = "fs-btn-status-pending";
                dotColor = "#FBBF24";
              } else if (isLate) {
                statusClass = "fs-btn-status-late";
                dotColor = "#FB7185";
              }
            }

            return (
              <button
                key={st}
                type="button"
                onClick={() => setForm((p) => ({ ...p, status: st }))}
                className={`h-9 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1.5 transition cursor-pointer ${statusClass}`}
              >
                <span
                  className="w-2 h-2 rounded-full shrink-0"
                  style={{ backgroundColor: dotColor }}
                />
                <span>{st}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 4. BLOCO QUANDO */}
      <div
        className={`rounded-2xl border p-3.5 space-y-3 ${
          isDark ? "bg-white/[0.025] border-white/10" : "bg-zinc-50 border-zinc-200"
        }`}
      >
        <p className="text-[10px] font-extrabold uppercase tracking-[0.16em] opacity-60 flex items-center gap-1.5">
          <Calendar size={12} className="text-emerald-400" />
          <span>Quando</span>
        </p>

        <div className="grid grid-cols-12 gap-2">
          <div className="col-span-5">
            <label className="text-[11px] opacity-70 block mb-1">Mês inicial</label>
            <SoftSelect
              value={startMonth}
              onChange={(v) => setForm((p) => ({ ...p, startMonth: Number(v) }))}
              isDark={isDark}
              options={FULL_MONTHS.map((m, idx) => ({ value: idx, label: m }))}
            />
          </div>
          <div className="col-span-4">
            <label className="text-[11px] opacity-70 block mb-1">Ano</label>
            <SoftSelect
              value={startYear}
              onChange={(v) => setForm((p) => ({ ...p, startYear: Number(v) }))}
              isDark={isDark}
              options={safeYears.map((yr) => ({ value: yr, label: String(yr) }))}
            />
          </div>
          <div className="col-span-3">
            <label className="text-[11px] opacity-70 block mb-1">Dia</label>
            <input
              type="number"
              min="1"
              max="31"
              value={form?.dueDay ?? ""}
              onChange={(e) => setForm((p) => ({ ...p, dueDay: e.target.value }))}
              className="fs-soft-field w-full h-9 px-2 rounded-xl border text-center text-xs font-bold focus:outline-none"
            />
          </div>
        </div>

        {/* Repetir por quantos meses (Fixa e Variável) */}
        {!editingTx && !isIncome && (
          <div className="pt-2 border-t border-white/10 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-semibold opacity-80 flex items-center gap-1.5">
                <Repeat size={12} className="text-emerald-400" />
                Repetir por quantos meses?
              </span>
              <input
                type="number"
                min="1"
                max="360"
                value={form?.repeatMonths ?? 1}
                onChange={(e) =>
                  setForm((p) => ({
                    ...p,
                    repeatMonths: e.target.value === "" ? "" : Math.max(1, Math.min(360, Number(e.target.value) || 1))
                  }))
                }
                className="fs-soft-field w-14 h-7 rounded-lg border text-center text-xs font-bold focus:outline-none"
              />
            </div>

            <div className="flex flex-wrap gap-1.5">
              {[1, 3, 6, 12, 24].map((n) => {
                const active = repeatMonths === n;
                return (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setForm((p) => ({ ...p, repeatMonths: n }))}
                    className={`px-2.5 py-1 rounded-lg border text-[11px] font-bold transition cursor-pointer ${
                      active ? "bg-emerald-500 text-[#0F1412] border-emerald-400" : "fs-chip"
                    }`}
                  >
                    {n === 1 ? "Só este mês" : `${n} meses`}
                  </button>
                );
              })}
            </div>

            {repeatMonths > 1 && (
              <p className="text-[11px] font-semibold text-emerald-400">
                ↳ Gera {repeatMonths} lançamentos ({SHORT_MONTHS[startMonth]}/{String(startYear).slice(2)} → {endPeriod})
                {numAmount > 0 ? ` • Total ${fmt(numAmount * repeatMonths)}` : ""}
              </p>
            )}
          </div>
        )}

        {/* Editar série */}
        {editingTx && seriesCount > 1 && (
          <label className="flex items-center gap-2 p-2.5 rounded-xl border border-white/10 bg-white/[0.03] text-[11px] cursor-pointer">
            <input
              type="checkbox"
              checked={applyEditToSeries}
              onChange={(e) => setApplyEditToSeries(e.target.checked)}
              className="accent-emerald-500"
            />
            <span>Aplicar alteração também nos próximos meses ({seriesCount} lançamentos)</span>
          </label>
        )}
      </div>

      {/* 5. BLOCO DETALHES */}
      <div
        className={`rounded-2xl border p-3.5 space-y-3 ${
          isDark ? "bg-white/[0.025] border-white/10" : "bg-zinc-50 border-zinc-200"
        }`}
      >
        <p className="text-[10px] font-extrabold uppercase tracking-[0.16em] opacity-60">
          Detalhes
        </p>

        <div>
          <label className="text-[11px] opacity-70 block mb-1">Categoria</label>
          <SoftSelect
            value={form?.category || safeCategories[0]}
            onChange={(v) => setForm((p) => ({ ...p, category: v }))}
            isDark={isDark}
            direction="up"
            options={safeCategories.map((c) => ({ value: c, label: c }))}
            renderOption={(opt) => (
              <>
                <CatBadge name={opt.label} />
                <span className="truncate">{opt.label}</span>
              </>
            )}
          />
        </div>

        <div>
          <label className="text-[11px] opacity-70 block mb-1.5">Pagamento</label>
          <div className="flex flex-wrap gap-1.5">
            {paymentList.map((pm) => {
              const active = currentPay === pm;
              return (
                <button
                  key={pm}
                  type="button"
                  onClick={() => setForm((p) => ({ ...p, paymentMethod: pm }))}
                  className={`px-3 py-1.5 rounded-xl border text-[11px] font-bold transition cursor-pointer ${
                    active ? "bg-emerald-500 text-[#0F1412] border-emerald-400" : "fs-chip"
                  }`}
                >
                  {pm}
                </button>
              );
            })}
          </div>
        </div>

        {isSharedMode && (
          <div>
            <label className="text-[11px] opacity-70 block mb-1.5">Visibilidade</label>
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() => setForm((p) => ({ ...p, visibility: "shared" }))}
                className={`h-9 rounded-xl border text-xs font-bold inline-flex items-center justify-center gap-1.5 transition cursor-pointer ${
                  form?.visibility !== "private"
                    ? "bg-emerald-500/20 border-emerald-400/60 text-emerald-300"
                    : "fs-chip"
                }`}
              >
                <Globe size={13} />
                <span>Compartilhado</span>
              </button>
              <button
                type="button"
                onClick={() => setForm((p) => ({ ...p, visibility: "private" }))}
                className={`h-9 rounded-xl border text-xs font-bold inline-flex items-center justify-center gap-1.5 transition cursor-pointer ${
                  form?.visibility === "private"
                    ? "bg-emerald-500/20 border-emerald-400/60 text-emerald-300"
                    : "fs-chip"
                }`}
              >
                <Lock size={13} />
                <span>Privado</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* 6. BOTÃO PRINCIPAL FIXO NO RODAPÉ */}
      <div className="sticky -bottom-5 -mx-5 px-5 pt-3 pb-4 border-t border-white/10" style={{ backgroundColor: isDark ? "#121916" : "#ffffff" }}>
        <button
          type="submit"
          className="w-full h-11 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-[#0F1412] font-extrabold text-sm transition cursor-pointer flex items-center justify-center shadow-lg shadow-emerald-500/25"
        >
          {submitLabel}
        </button>
      </div>
    </div>
  );
}
