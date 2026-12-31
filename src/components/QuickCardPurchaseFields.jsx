import React, { useEffect, useMemo, useRef, useState } from "react";
import { Car, Check, ChevronDown, Gamepad2, GraduationCap, Heart, Home, ShoppingBag, ShoppingCart, Tag, Utensils, X, Plus, Trash2 } from "lucide-react";

const FULL_MONTHS = [
  "Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho",
  "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"
];

const BANK_CONFIGS = {
  "Nubank": { bg: "#820AD1", color: "#FFFFFF", label: "Nu", fontSize: "9px" },
  "Caixa": { bg: "#005CA9", color: "#FFFFFF", label: "CX", fontSize: "9px", accent: "#F39200" },
  "Santander Way": { bg: "#EC0000", color: "#FFFFFF", label: "SAN", fontSize: "7.5px" },
  "Itaú": { bg: "#EC7000", color: "#003399", label: "Itaú", fontSize: "7.5px" },
  "Bradesco": { bg: "#CC092F", color: "#FFFFFF", label: "BRA", fontSize: "7.5px" },
  "Banco do Brasil": { bg: "#FCFC30", color: "#003882", label: "BB", fontSize: "9px" },
  "Inter": { bg: "#FF7A00", color: "#FFFFFF", label: "inter", fontSize: "7px" },
  "C6 Bank": { bg: "#1F1F1F", color: "#FFFFFF", label: "C6", fontSize: "9px", border: "rgba(255,255,255,0.2)" },
  "Mercado Pago": { bg: "#009EE3", color: "#FFFFFF", label: "MP", fontSize: "8.5px" },
  "PicPay": { bg: "#11C76F", color: "#FFFFFF", label: "P", fontSize: "10px" },
  "XP": { bg: "#141414", color: "#F5C518", label: "XP", fontSize: "9px", border: "rgba(245,197,24,0.4)" },
  "BTG Pactual": { bg: "#1E3A5F", color: "#FFFFFF", label: "BTG", fontSize: "7.5px" },
  "Safra": { bg: "#C9A227", color: "#1A1A1A", label: "SAF", fontSize: "8px" },
  "Banco Original": { bg: "#00A859", color: "#FFFFFF", label: "OR", fontSize: "9px" },
  "Porto Seguro": { bg: "#0096D6", color: "#FFFFFF", label: "POR", fontSize: "7.5px" },
  "Neon": { bg: "#00C2CB", color: "#0F1412", label: "NEO", fontSize: "8px" },
  "Will Bank": { bg: "#7C3AED", color: "#FFFFFF", label: "WILL", fontSize: "6.5px" },
  "Ame Digital": { bg: "#FF6B00", color: "#FFFFFF", label: "AME", fontSize: "8px" },
  "PagBank": { bg: "#0057FF", color: "#FFFFFF", label: "PAG", fontSize: "8px" },
  "Banrisul": { bg: "#003C8F", color: "#FFFFFF", label: "BAN", fontSize: "7.5px", accent: "#E60000" },
  "Sicoob": { bg: "#00A650", color: "#FFFFFF", label: "SIC", fontSize: "8px" },
  "Outro Cartão": { bg: "#334155", color: "#E2E8F0", label: "CC", fontSize: "8.5px" }
};

const DEFAULT_BANKS = Object.keys(BANK_CONFIGS);

const CATEGORY_STYLES = {
  moradia: { icon: Home, color: "#60A5FA", bg: "rgba(59,130,246,0.16)" },
  mercado: { icon: ShoppingCart, color: "#34D399", bg: "rgba(16,185,129,0.16)" },
  supermercado: { icon: ShoppingCart, color: "#34D399", bg: "rgba(16,185,129,0.16)" },
  transporte: { icon: Car, color: "#FBBF24", bg: "rgba(245,158,11,0.16)" },
  restaurante: { icon: Utensils, color: "#FB923C", bg: "rgba(249,115,22,0.16)" },
  "saúde": { icon: Heart, color: "#F87171", bg: "rgba(239,68,68,0.16)" },
  saude: { icon: Heart, color: "#F87171", bg: "rgba(239,68,68,0.16)" },
  lazer: { icon: Gamepad2, color: "#C084FC", bg: "rgba(168,85,247,0.16)" },
  compras: { icon: ShoppingBag, color: "#22D3EE", bg: "rgba(6,182,212,0.16)" },
  "educação": { icon: GraduationCap, color: "#818CF8", bg: "rgba(99,102,241,0.16)" },
  educacao: { icon: GraduationCap, color: "#818CF8", bg: "rgba(99,102,241,0.16)" },
  outros: { icon: Tag, color: "#94A3B8", bg: "rgba(148,163,184,0.16)" }
};

function safeStr(val, fallback = "") {
  if (val === null || val === undefined) return fallback;
  if (typeof val === "string") return val;
  if (typeof val === "number") return String(val);
  if (typeof val === "object") return String(val.name || val.label || val.title || fallback);
  return fallback;
}

function BankBadge({ name }) {
  const cleanName = safeStr(name, "Outro Cartão");
  const cfg = BANK_CONFIGS[cleanName] || {
    bg: "rgba(16,185,129,0.18)",
    color: "#34D399",
    label: cleanName.replace(/\s+/g, "").slice(0, 2).toUpperCase() || "CC",
    fontSize: "8.5px",
    border: "rgba(16,185,129,0.4)"
  };
  return (
    <span
      className="w-5 h-5 rounded font-extrabold flex items-center justify-center shrink-0 relative overflow-hidden select-none shadow-sm"
      style={{
        backgroundColor: cfg.bg,
        color: cfg.color,
        fontSize: cfg.fontSize,
        border: cfg.border ? `1px solid ${cfg.border}` : "none",
        letterSpacing: "-0.02em"
      }}
    >
      {cfg.accent && (
        <span className="absolute bottom-0 left-0 right-0 h-0.5" style={{ backgroundColor: cfg.accent }} />
      )}
      {cfg.label}
    </span>
  );
}

function CategoryBadge({ name }) {
  const clean = safeStr(name, "Outros");
  const st = CATEGORY_STYLES[clean.toLowerCase()] || CATEGORY_STYLES.outros;
  const Icon = st.icon || Tag;
  return (
    <span
      className="w-5 h-5 rounded flex items-center justify-center shrink-0"
      style={{ backgroundColor: st.bg, color: st.color }}
    >
      <Icon size={12} />
    </span>
  );
}

function QuickSelect({
  value,
  onChange,
  options = [],
  renderSelected,
  renderOption,
  isDark = true,
  direction = "down",
  compact = false,
  menuWide = false
}) {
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

  const currentOpt = options.find((o) => String(o.value) === String(value));

  return (
    <div ref={ref} className="relative w-full">
      <button
        type="button"
        onClick={() => setOpen((p) => !p)}
        style={{ height: "38px", minHeight: "38px" }}
        className={`w-full ${compact ? "px-2.5 text-xs gap-1" : "px-3 text-xs gap-2"} rounded-xl border flex items-center justify-between font-medium transition cursor-pointer box-border ${
          open ? "border-emerald-500 ring-1 ring-emerald-500/30" : ""
        }`}
      >
        <span className="flex items-center gap-2 min-w-0 truncate">
          {currentOpt ? (renderSelected ? renderSelected(currentOpt) : currentOpt.label) : "Selecione..."}
        </span>
        <ChevronDown
          size={14}
          className={`shrink-0 transition-transform ${open ? "rotate-180 text-emerald-400" : "opacity-75"}`}
        />
      </button>

      {open && (
        <div
          className={`absolute ${menuWide ? "right-0 left-auto min-w-[210px] sm:left-0 sm:right-0 sm:min-w-0" : "left-0 right-0"} z-[95] rounded-2xl border p-1.5 shadow-2xl max-h-56 overflow-y-auto space-y-0.5 ${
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
                className={`w-full px-2.5 py-2 rounded-xl flex items-center justify-between gap-2 text-xs font-medium transition cursor-pointer text-left border-0 ${
                  active
                    ? "bg-emerald-500/15 text-emerald-400 font-semibold"
                    : isDark
                    ? "bg-transparent text-[#EAE6DC] hover:bg-white/5"
                    : "bg-transparent text-zinc-800 hover:bg-zinc-100"
                }`}
              >
                <span className={`flex items-center gap-2 min-w-0 ${menuWide ? "whitespace-nowrap" : "truncate"}`}>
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

export function QuickCardPurchaseFields({
  cardForm = {},
  setCardForm,
  cardLimits = {},
  onSaveCardLimits,
  categories = [],
  availableYears = [],
  selectedMonth = new Date().getMonth(),
  selectedYear = new Date().getFullYear(),
  isDark = true,
  formatMoney
}) {
  const safeForm = cardForm && typeof cardForm === "object" ? cardForm : {};
  const [quickAddBankOpen, setQuickAddBankOpen] = useState(false);
  const [quickAddBankName, setQuickAddBankName] = useState("");
  const [localCustomBanks, setLocalCustomBanks] = useState([]);
  const [cardToDelete, setCardToDelete] = useState(null);
  const safeLimits = cardLimits && typeof cardLimits === "object" ? cardLimits : {};

  function updateForm(patch) {
    setCardForm?.((prev) => ({ ...(prev || {}), ...patch }));
  }

  function confirmRemoveBank() {
    const name = cardToDelete;
    if (!name) return;
    setLocalCustomBanks((p) => p.filter((b) => b !== name));
    if (typeof onSaveCardLimits === "function") {
      const next = { ...(safeLimits || {}) };
      delete next[name];
      onSaveCardLimits(next);
    }
    setCardToDelete(null);
  }

    function confirmQuickAddBank() {
    const name = String(quickAddBankName || "").trim();
    if (!name) return;
    if (!allBanks.some((b) => b.toLowerCase() === name.toLowerCase())) {
      setLocalCustomBanks((p) => [...p, name]);
    }
    if (typeof onSaveCardLimits === "function") {
      const next = { ...(safeLimits || {}), [name]: safeLimits[name] ?? "" };
      onSaveCardLimits(next);
    }
    updateForm({ bank: name, cardBank: name, cardName: name });
    setQuickAddBankName("");
    setQuickAddBankOpen(false);
  }

    function safeFormat(val) {
    try {
      if (typeof formatMoney === "function") return String(formatMoney(val));
    } catch {}
    return Number(val || 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
  }

  const allBanks = useMemo(() => {
    const custom = cardLimits && typeof cardLimits === "object" ? Object.keys(cardLimits) : [];
    return Array.from(new Set([...DEFAULT_BANKS, ...custom, ...localCustomBanks]));
  }, [cardLimits, localCustomBanks]); 

  const safeCategories = useMemo(() => {
    return Array.isArray(categories) && categories.length > 0
      ? categories.map((c) => safeStr(c, "Outros"))
      : ["Moradia", "Mercado", "Transporte", "Restaurante", "Saúde", "Lazer", "Compras", "Educação", "Outros"];
  }, [categories]);

  const safeYears = useMemo(() => {
    const base = Array.isArray(availableYears) && availableYears.length > 0
      ? availableYears
      : [selectedYear - 1, selectedYear, selectedYear + 1, selectedYear + 2];
    return base;
  }, [availableYears, selectedYear]);

  const formBank = safeForm.bank || safeForm.cardBank || allBanks[0];
  const formValueType = safeForm.valueType ?? safeForm.amountType ?? safeForm.type ?? "total";
  const formInstallments = Math.max(1, Number(safeForm.installments) || 1);
  const formAmountNum = Number(String(safeForm.amount || "").replace(",", ".")) || 0;
  const formCategory = safeForm.category || safeCategories[0];
  const formStartMonth = safeForm.startMonth !== undefined ? Number(safeForm.startMonth) : Number(selectedMonth);
  const formStartYear = safeForm.startYear !== undefined ? Number(safeForm.startYear) : Number(selectedYear);
  const formDueDay = safeForm.dueDay !== undefined && safeForm.dueDay !== "" ? Number(safeForm.dueDay) : 10;

  const perInstallment =
    formValueType === "installment" || formValueType === "parcela"
      ? formAmountNum
      : formAmountNum / formInstallments;

  const labelCls = "text-[11px] font-medium block mb-1 opacity-80";

  return (
    <div className="space-y-3">
      {/* Cartão */}
            <div>
        <label className={labelCls}>Cartão</label>
        <QuickSelect
          value={formBank}
          onChange={(val) => {
            if (val === "__add_card__") {
              setQuickAddBankName("");
              setQuickAddBankOpen(true);
              return;
            }
            updateForm({ bank: val, cardBank: val, cardName: val });
          }}
          isDark={isDark}
          options={[...allBanks.map((b) => ({ value: b, label: b })), { value: "__add_card__", label: "+ Cadastrar novo cartão" }]}
          renderSelected={(opt) => (
            <>
              <BankBadge name={opt.label} />
              <span className="truncate">{opt.label}</span>
            </>
          )}
          renderOption={(opt) => (
            <>
              <BankBadge name={opt.label} />
              <span className="truncate flex-1">{opt.label}</span>
              {opt.value !== "__add_card__" && !DEFAULT_BANKS.includes(opt.label) && (
                <button
                  type="button"
                  onClick={(e) => { e.stopPropagation(); setCardToDelete(opt.label); }}
                  title="Excluir cartão personalizado"
                  className="p-1 rounded-md text-rose-400 hover:bg-rose-500/15 shrink-0 cursor-pointer"
                >
                  <Trash2 size={13} />
                </button>
              )}
            </>
          )}
        />
      </div>

      {/* Descrição */}
      <div>
        <label className={labelCls}>O que foi comprado (Descrição)</label>
        <input
          type="text"
          placeholder="Ex.: TV, Mercado, Tênis..."
          value={safeForm.description || ""}
          onChange={(e) => updateForm({ description: e.target.value })}
          style={{ height: "38px", minHeight: "38px" }}
          className="w-full text-xs px-3 rounded-xl border focus:outline-none"
          required
        />
      </div>

      {/* Valor (R$) e Tipo do Valor */}
      <div className="grid grid-cols-12 gap-2.5">
        <div className="col-span-5">
          <label className={labelCls}>Valor (R$)</label>
          <input
            type="number"
            step="0.01"
            placeholder="0,00"
            value={safeForm.amount ?? ""}
            onChange={(e) => updateForm({ amount: e.target.value })}
            style={{ height: "38px", minHeight: "38px" }}
            className="w-full text-xs font-semibold px-3 rounded-xl border focus:outline-none"
            required
          />
        </div>
        <div className="col-span-7">
          <label className={labelCls}>Tipo do Valor</label>
          <QuickSelect
            compact
            menuWide
            value={formValueType}
            onChange={(val) => updateForm({ valueType: val, amountType: val, type: val })}
            isDark={isDark}
            options={[
              { value: "total", label: "Valor total (divide)" },
              { value: "installment", label: "Valor da parcela" }
            ]}
          />
        </div>
      </div>

      {/* Parcelas */}
      <div className={`p-2.5 rounded-xl border space-y-1.5 ${isDark ? "bg-white/[0.03] border-white/10" : "bg-zinc-50 border-zinc-200"}`}>
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-medium">Parcelar por quantos meses?</span>
          <input
            type="number"
            min="1"
            max="360"
            value={safeForm.installments === "" ? "" : formInstallments}
            onChange={(e) => updateForm({ installments: e.target.value === "" ? "" : Math.max(1, Math.min(360, Number(e.target.value) || 1)) })}
            className="w-14 h-7 rounded-lg border text-center text-xs font-bold focus:outline-none"
          />
        </div>
        <div className="flex flex-wrap gap-1.5">
          {[1, 2, 3, 6, 10, 12].map((n) => {
            const active = formInstallments === n;
            return (
              <button
                key={n}
                type="button"
                onClick={() => updateForm({ installments: n })}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition cursor-pointer border ${
                  active ? "bg-emerald-500 text-[#0F1412] border-emerald-400" : ""
                }`}
              >
                {n === 1 ? "À vista" : `${n}x`}
              </button>
            );
          })}
        </div>
        {formAmountNum > 0 && formInstallments > 1 && (
          <p className="text-[10px] font-semibold text-emerald-400">
            {formInstallments}x de {safeFormat(perInstallment)}/mês
          </p>
        )}
      </div>

      {/* Categoria */}
      <div>
        <label className={labelCls}>Categoria</label>
        <QuickSelect
          value={formCategory}
          onChange={(val) => updateForm({ category: val })}
          isDark={isDark}
          direction="up"
          options={safeCategories.map((c) => ({ value: c, label: c }))}
          renderSelected={(opt) => (
            <span className="truncate">{opt.label}</span>
          )}
          renderOption={(opt) => (
            <span className="truncate">{opt.label}</span>
          )}
        />
      </div>

      {/* 1ª Fatura + Ano + Dia de vencimento */}
      <div className="grid grid-cols-12 gap-2">
        <div className="col-span-5">
          <label className={labelCls}>1ª Fatura</label>
          <QuickSelect
            compact
            value={formStartMonth}
            onChange={(val) => updateForm({ startMonth: Number(val) })}
            isDark={isDark}
            direction="up"
            options={FULL_MONTHS.map((mName, idx) => ({ value: idx, label: mName }))}
          />
        </div>
        <div className="col-span-3">
          <label className={labelCls}>Ano</label>
          <QuickSelect
            compact
            value={formStartYear}
            onChange={(val) => updateForm({ startYear: Number(val) })}
            isDark={isDark}
            direction="up"
            options={safeYears.map((yr) => ({ value: yr, label: String(yr) }))}
          />
        </div>
        <div className="col-span-4">
          <label className={labelCls}>Vencimento</label>
          <QuickSelect
            compact
            value={formDueDay}
            onChange={(val) => updateForm({ dueDay: Number(val) })}
            isDark={isDark}
            direction="up"
            options={Array.from({ length: 31 }, (_, i) => ({
              value: i + 1,
              label: `Dia ${String(i + 1).padStart(2, "0")}`
            }))}
          />
        </div>
      </div>

      <button
        type="submit"
        className="w-full h-10 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-[#0F1412] font-bold text-xs sm:text-sm transition cursor-pointer flex items-center justify-center shadow-md shadow-emerald-500/20 mt-1"
      >
        Lançar no Cartão
      </button>

      {quickAddBankOpen && (
        <div className="no-print fixed inset-0 z-[100] bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className={`w-full max-w-sm border rounded-2xl p-5 space-y-4 ${isDark ? "bg-[#121916] border-[#2A3832]" : "bg-white border-zinc-200"}`}>
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold">Novo cartão</h3>
              <button type="button" onClick={() => { setQuickAddBankOpen(false); setQuickAddBankName(""); }} className="text-zinc-400"><X size={18} /></button>
            </div>
            <div>
              <label className="text-[11px] font-medium block mb-1 opacity-80">Nome do cartão</label>
              <input
                type="text"
                autoFocus
                placeholder="Ex.: Sicoob, Sicredi, Meu Cartão..."
                value={quickAddBankName}
                onChange={(e) => setQuickAddBankName(e.target.value)}
                onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); confirmQuickAddBank(); } }}
                className={`w-full h-10 px-3 text-xs font-medium rounded-xl border focus:outline-none focus:border-emerald-500 ${isDark ? "bg-[#0F1412] border-[#EFE3CF] text-white placeholder-zinc-500" : "bg-zinc-50 border-zinc-200 text-zinc-900 placeholder-zinc-400"}`}
              />
            </div>
            <div className="flex gap-2 pt-1">
              <button type="button" onClick={() => { setQuickAddBankOpen(false); setQuickAddBankName(""); }} className="flex-1 h-10 rounded-xl border border-white/10 bg-white/5 hover:bg-white/10 text-xs font-bold transition cursor-pointer">Cancelar</button>
              <button type="button" onClick={confirmQuickAddBank} className="flex-1 h-10 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-[#0F1412] text-xs font-extrabold transition cursor-pointer">Adicionar</button>
            </div>
          </div>
        </div>
      )}

      {cardToDelete && (
        <div className="no-print fixed inset-0 z-[100] bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className={`w-full max-w-sm border rounded-2xl p-5 space-y-4 ${isDark ? "bg-[#121916] border-[#2A3832]" : "bg-white border-zinc-200"}`}>
            <div className="flex items-start gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-rose-500/15 text-rose-400 flex items-center justify-center shrink-0">
                <Trash2 size={16} />
              </div>
              <div className="min-w-0">
                <h3 className="text-sm font-bold">Excluir cartão</h3>
                <p className="text-xs text-zinc-400 mt-0.5">
                  Tem certeza que deseja excluir o cartão <strong>{cardToDelete}</strong>? Os lançamentos já feitos não serão apagados.
                </p>
              </div>
            </div>
            <div className="flex gap-2 pt-1">
              <button type="button" onClick={() => setCardToDelete(null)} className="flex-1 h-10 rounded-xl border border-white/10 bg-white/5 hover:bg-white/10 text-xs font-bold transition cursor-pointer">Cancelar</button>
              <button type="button" onClick={confirmRemoveBank} className="flex-1 h-10 rounded-xl bg-rose-500 hover:bg-rose-400 text-white text-xs font-bold transition cursor-pointer">Excluir</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
