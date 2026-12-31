import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Car,
  Check,
  CheckCircle2,
  ChevronDown,
  Clock,
  CreditCard,
  Edit3,
  Gamepad2,
  GraduationCap,
  Heart,
  Home,
  Plus,
  ShoppingBag,
  ShoppingCart,
  SlidersHorizontal,
  Tag,
  Trash2,
  TrendingUp,
  Utensils,
  X
} from "lucide-react";

const FULL_MONTHS = [
  "Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho",
  "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"
];

const SHORT_MONTHS = ["JAN", "FEV", "MAR", "ABR", "MAI", "JUN", "JUL", "AGO", "SET", "OUT", "NOV", "DEZ"];

const BANK_CONFIGS = {
  "Nubank": { bg: "#820AD1", color: "#FFFFFF", label: "Nu", fontSize: "10px" },
  "Caixa": { bg: "#005CA9", color: "#FFFFFF", label: "CX", fontSize: "10px", accent: "#F39200" },
  "Santander Way": { bg: "#EC0000", color: "#FFFFFF", label: "SAN", fontSize: "8px" },
  "Itaú": { bg: "#EC7000", color: "#003399", label: "Itaú", fontSize: "8px" },
  "Bradesco": { bg: "#CC092F", color: "#FFFFFF", label: "BRA", fontSize: "8px" },
  "Banco do Brasil": { bg: "#FCFC30", color: "#003882", label: "BB", fontSize: "10px" },
  "Inter": { bg: "#FF7A00", color: "#FFFFFF", label: "inter", fontSize: "7.5px" },
  "C6 Bank": { bg: "#1F1F1F", color: "#FFFFFF", label: "C6", fontSize: "10px", border: "rgba(255,255,255,0.2)" },
  "Mercado Pago": { bg: "#009EE3", color: "#FFFFFF", label: "MP", fontSize: "9.5px" },
  "PicPay": { bg: "#11C76F", color: "#FFFFFF", label: "P", fontSize: "11px" },
  "XP": { bg: "#141414", color: "#F5C518", label: "XP", fontSize: "10px", border: "rgba(245,197,24,0.4)" },
  "BTG Pactual": { bg: "#1E3A5F", color: "#FFFFFF", label: "BTG", fontSize: "8px" },
  "Safra": { bg: "#C9A227", color: "#1A1A1A", label: "SAF", fontSize: "8.5px" },
  "Banco Original": { bg: "#00A859", color: "#FFFFFF", label: "OR", fontSize: "10px" },
  "Porto Seguro": { bg: "#0096D6", color: "#FFFFFF", label: "POR", fontSize: "8px" },
  "Neon": { bg: "#00C2CB", color: "#0F1412", label: "NEO", fontSize: "8.5px" },
  "Will Bank": { bg: "#7C3AED", color: "#FFFFFF", label: "WILL", fontSize: "7px" },
  "Ame Digital": { bg: "#FF6B00", color: "#FFFFFF", label: "AME", fontSize: "8.5px" },
  "PagBank": { bg: "#0057FF", color: "#FFFFFF", label: "PAG", fontSize: "8.5px" },
  "Banrisul": { bg: "#003C8F", color: "#FFFFFF", label: "BAN", fontSize: "8px", accent: "#E60000" },
  "Sicoob": { bg: "#00A650", color: "#FFFFFF", label: "SIC", fontSize: "8.5px" },
  "Outro Cartão": { bg: "#334155", color: "#E2E8F0", label: "CC", fontSize: "9.5px" }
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
  if (typeof val === "object") {
    return String(val.name || val.label || val.title || fallback);
  }
  return fallback;
}

function BankBadge({ name, size = "md" }) {
  const cleanName = safeStr(name, "Outro Cartão");
  const cfg = BANK_CONFIGS[cleanName] || {
    bg: "rgba(16,185,129,0.18)",
    color: "#34D399",
    label: cleanName.replace(/\s+/g, "").slice(0, 2).toUpperCase() || "CC",
    fontSize: "9.5px",
    border: "rgba(16,185,129,0.4)"
  };
  const dim = size === "sm" ? "w-6 h-6 rounded-md" : "w-7 h-7 rounded-lg";
  return (
    <span
      className={`${dim} font-extrabold flex items-center justify-center shrink-0 relative overflow-hidden select-none shadow-sm`}
      style={{
        backgroundColor: cfg.bg,
        color: cfg.color,
        fontSize: cfg.fontSize,
        border: cfg.border ? `1px solid ${cfg.border}` : "none",
        letterSpacing: "-0.02em"
      }}
    >
      {cfg.accent && (
        <span
          className="absolute bottom-0 left-0 right-0 h-1"
          style={{ backgroundColor: cfg.accent }}
        />
      )}
      {cfg.label}
    </span>
  );
}

function CategoryBadge({ name, size = "md" }) {
  const clean = safeStr(name, "Outros");
  const st = CATEGORY_STYLES[clean.toLowerCase()] || CATEGORY_STYLES.outros;
  const Icon = st.icon || Tag;
  const dim = size === "sm" ? "w-6 h-6 rounded-md" : "w-7 h-7 rounded-lg";
  return (
    <span
      className={`${dim} flex items-center justify-center shrink-0`}
      style={{ backgroundColor: st.bg, color: st.color }}
    >
      <Icon size={size === "sm" ? 13 : 15} />
    </span>
  );
}

function CustomSelect({
  value,
  onChange,
  options = [],
  renderSelected,
  renderOption,
  placeholder = "Selecione...",
  isDark = true,
  direction = "down",
  maxHeight = "max-h-60",
  compact = false,
  menuWide = false
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    if (!open) return;
    function handleOutside(e) {
      if (ref.current && !ref.current.contains(e.target)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("touchstart", handleOutside);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("touchstart", handleOutside);
    };
  }, [open]);

  const currentOpt = options.find((o) => String(o.value) === String(value));

  return (
    <div ref={ref} className="relative w-full">
      <button
        type="button"
        onClick={() => setOpen((p) => !p)}
        style={{ height: "44px", minHeight: "44px" }}
        className={`w-full ${compact ? "px-2.5 sm:px-3 text-xs sm:text-sm gap-1.5" : "px-3 text-sm gap-2"} rounded-xl border flex items-center justify-between font-medium transition cursor-pointer box-border ${
          isDark
            ? "bg-[#0F1412] text-[#EFE3CF] hover:border-emerald-500/40"
            : "bg-white text-zinc-900 hover:border-zinc-300"
        } ${
          open
            ? "border-emerald-500 ring-1 ring-emerald-500/30"
            : isDark
            ? "border-white/10"
            : "border-zinc-200"
        }`}
      >
        <span className="flex items-center gap-2.5 min-w-0 truncate">
          {currentOpt
            ? renderSelected
              ? renderSelected(currentOpt)
              : currentOpt.label
            : <span className="text-zinc-500">{placeholder}</span>}
        </span>
        <ChevronDown
          size={16}
          className={`shrink-0 transition-transform duration-150 ${
            open ? "rotate-180 text-emerald-400" : "text-zinc-400"
          }`}
        />
      </button>

      {open && (
        <div
          className={`absolute ${menuWide ? "right-0 left-auto min-w-[215px] sm:left-0 sm:right-0 sm:min-w-0" : "left-0 right-0"} z-50 rounded-2xl border p-1.5 shadow-2xl overflow-y-auto space-y-0.5 ${maxHeight} ${
            direction === "up" ? "bottom-full mb-1.5" : "top-full mt-1.5"
          } ${
            isDark
              ? "bg-[#151C19] border-white/10"
              : "bg-white border-zinc-200"
          }`}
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
                className={`w-full px-3 py-2.5 rounded-xl flex items-center justify-between gap-2 ${compact ? "text-xs sm:text-sm" : "text-sm"} font-medium transition cursor-pointer text-left ${
                  active
                    ? "bg-emerald-500/15 text-emerald-400 font-semibold"
                    : isDark
                    ? "text-[#EFE3CF] hover:bg-white/5"
                    : "text-zinc-800 hover:bg-zinc-100"
                }`}
              >
                <span className={`flex items-center gap-2.5 min-w-0 ${menuWide ? "whitespace-nowrap" : "truncate"}`}>
                  {renderOption ? renderOption(opt, active) : opt.label}
                </span>
                {active && <Check size={16} className="text-emerald-400 shrink-0" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

class CardsErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, message: "" };
  }
  static getDerivedStateFromError(error) {
    return { hasError: true, message: error?.message || "Erro desconhecido" };
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="border border-rose-500/30 bg-rose-500/10 rounded-2xl p-6 text-center space-y-3">
          <h3 className="text-base font-bold text-rose-300">Erro ao carregar a aba Cartões</h3>
          <p className="text-xs text-zinc-300 font-mono">{this.state.message}</p>
          <button
            type="button"
            onClick={() => this.setState({ hasError: false, message: "" })}
            className="px-4 py-2 rounded-xl bg-emerald-500 text-black font-bold text-xs cursor-pointer"
          >
            Tentar novamente
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

function CardsTabInner({
  selectedMonth = new Date().getMonth(),
  selectedYear = new Date().getFullYear(),
  MONTHS = SHORT_MONTHS,
  CATEGORIES = ["Moradia", "Mercado", "Transporte", "Restaurante", "Saúde", "Lazer", "Compras", "Educação", "Outros"],
  availableYears = [],
  allTransactions = [],
  cardTransactions = [],
  cardSummaryByBank = {},
  cardFilter = "all",
  setCardFilter,
  cardForm = {},
  setCardForm,
  cardLimits = {},
  onSaveCardLimits,
  onSaveCardPurchase,
  onPayCardInvoice,
  onTogglePaid,
  onEditTx,
  onDeleteTx,
  isDark = true,
  t = {},
  formatMoney
}) {
  const [limitsOpen, setLimitsOpen] = useState(false);
  const [draftLimits, setDraftLimits] = useState({});
  const [isAddingCard, setIsAddingCard] = useState(false);
  const [newCardName, setNewCardName] = useState("");
  const [customCardsList, setCustomCardsList] = useState([]);
  const [cardToDelete, setCardToDelete] = useState(null);
  const [quickAddCardOpen, setQuickAddCardOpen] = useState(false);
  const [quickAddCardName, setQuickAddCardName] = useState("");
  const [hoveredBar, setHoveredBar] = useState(null);

  const safeMonthIdx = Math.max(0, Math.min(11, Number(selectedMonth) || 0));
  const safeYearNum = Number(selectedYear) || new Date().getFullYear();

  function safeFormat(val) {
    try {
      if (typeof formatMoney === "function") return String(formatMoney(val));
    } catch {}
    return Number(val || 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
  }

  const safeForm = cardForm && typeof cardForm === "object" ? cardForm : {};
  const safeCardLimits = cardLimits && typeof cardLimits === "object" ? cardLimits : {};

  function updateForm(patch) {
    if (typeof setCardForm === "function") {
      setCardForm((prev) => ({ ...(prev || {}), ...patch }));
    }
  }

  const safeCategories = useMemo(() => {
    const arr = Array.isArray(CATEGORIES) && CATEGORIES.length > 0
      ? CATEGORIES
      : ["Moradia", "Mercado", "Transporte", "Restaurante", "Saúde", "Lazer", "Compras", "Educação", "Outros"];
    return arr.map((c) => safeStr(c, "Outros"));
  }, [CATEGORIES]);

  const safeYears = useMemo(() => {
    if (Array.isArray(availableYears) && availableYears.length > 0) return availableYears;
    return [safeYearNum - 1, safeYearNum, safeYearNum + 1, safeYearNum + 2];
  }, [availableYears, safeYearNum]);

  const allBanksList = useMemo(() => {
    const set = new Set([
...DEFAULT_BANKS,
...Object.keys(safeCardLimits).filter((k) => k && k !== "__cardLimits"),
...customCardsList
    ]);
    return Array.from(set);
  }, [safeCardLimits, customCardsList]);

  const safeCardTxs = Array.isArray(cardTransactions) ? cardTransactions : [];
  const safeAllTxs = Array.isArray(allTransactions) && allTransactions.length > 0 ? allTransactions : safeCardTxs;

  function detectBank(tx) {
    if (!tx) return "Outro Cartão";
    if (tx.bank) return safeStr(tx.bank);
    if (tx.cardBank) return safeStr(tx.cardBank);
    const pay = safeStr(tx.paymentMethod);
    const found = allBanksList.find((b) => pay.toLowerCase().includes(b.toLowerCase()) || safeStr(tx.description).toLowerCase().includes(b.toLowerCase()));
    if (found) return found;
    const cleaned = pay.replace(/cart[aã]o\s*(de\s*cr[eé]dito)?\s*[-–:]?\s*/i, "").trim();
    return cleaned || "Outro Cartão";
  }

  function isCardTx(tx) {
    if (!tx) return false;
    const k = safeStr(tx.kind || tx.type).toLowerCase();
    if (k === "income" || k === "receita") return false;
    const pay = safeStr(tx.paymentMethod).toLowerCase();
    const cat = safeStr(tx.category).toLowerCase();
    const desc = safeStr(tx.description).toLowerCase();
    return (
      pay.includes("cart") ||
      cat.includes("cart") ||
      desc.includes("fatura") ||
      allBanksList.some((b) => b !== "Outro Cartão" && (pay.includes(b.toLowerCase()) || safeStr(tx.bank).toLowerCase() === b.toLowerCase()))
    );
  }

  // Normalizar resumo por banco
  const bankSummaries = useMemo(() => {
    const map = {};
    if (Array.isArray(cardSummaryByBank)) {
      cardSummaryByBank.forEach((item) => {
        if (!item) return;
        const name = safeStr(item.bank || item.name, "Outro Cartão");
        map[name] = {
          total: Number(item.total || 0),
          pending: Number(item.pending ?? item.unpaid ?? item.total ?? 0),
          paid: Number(item.paid || 0),
          count: Number(item.count || 0)
        };
      });
    } else if (cardSummaryByBank && typeof cardSummaryByBank === "object") {
      Object.entries(cardSummaryByBank).forEach(([bank, val]) => {
        if (typeof val === "number") {
          map[bank] = { total: val, pending: val, paid: 0, count: 0 };
        } else if (val && typeof val === "object") {
          map[bank] = {
            total: Number(val.total || 0),
            pending: Number(val.pending ?? val.unpaid ?? (Number(val.total || 0) - Number(val.paid || 0))),
            paid: Number(val.paid || 0),
            count: Number(val.count || 0)
          };
        }
      });
    }
    return map;
  }, [cardSummaryByBank]);

  const totalCardsMonth = useMemo(() => {
    const fromTxs = safeCardTxs.reduce((acc, tx) => acc + Math.abs(Number(tx?.amount || 0)), 0);
    if (fromTxs > 0) return fromTxs;
    return Object.values(bankSummaries).reduce((acc, b) => acc + Number(b.total || 0), 0);
  }, [safeCardTxs, bankSummaries]);

  const pendingCardsMonth = useMemo(() => {
    const fromTxs = safeCardTxs
.filter((tx) => safeStr(tx?.status).toLowerCase() !== "paid")
.reduce((acc, tx) => acc + Math.abs(Number(tx?.amount || 0)), 0);
    if (safeCardTxs.length > 0) return fromTxs;
    return Object.values(bankSummaries).reduce((acc, b) => acc + Math.max(0, Number(b.pending || 0)), 0);
  }, [safeCardTxs, bankSummaries]);

  // Projeção de 6 meses usando TODAS as transações futuras de cartão
  const projectionData = useMemo(() => {
    const cardOnly = safeAllTxs.filter(isCardTx);
    const list = [];
    for (let i = 0; i < 6; i++) {
      let m = safeMonthIdx + i;
      let y = safeYearNum;
      while (m > 11) {
        m -= 12;
        y += 1;
      }
      const total = cardOnly
.filter((tx) => {
          const txM = tx.month !== undefined ? Number(tx.month) : Number(tx.targetMonth);
          const txY = tx.year !== undefined ? Number(tx.year) : Number(tx.targetYear);
          return txM === m && txY === y;
        })
.reduce((acc, tx) => acc + Math.abs(Number(tx.amount || 0)), 0);
      list.push({
        monthIdx: m,
        year: y,
        label: `${SHORT_MONTHS[m]}/${String(y).slice(2)}`,
        fullLabel: `${FULL_MONTHS[m]}/${y}`,
        total
      });
    }
    return list;
  }, [safeAllTxs, safeMonthIdx, safeYearNum, allBanksList]);

  const total6Months = projectionData.reduce((acc, d) => acc + d.total, 0);
  const rawMax = Math.max(...projectionData.map((d) => d.total), 0);
  const chartMax = rawMax > 0 ? Math.ceil(rawMax / 400) * 400 : 1000;
  const yTicks = [chartMax, chartMax * 0.75, chartMax * 0.5, chartMax * 0.25, 0];

  const activeBanks = Object.entries(bankSummaries).filter(([, data]) => data.total > 0);
  const displayedTxs = useMemo(() => {
    if (!cardFilter || cardFilter === "all") return safeCardTxs;
    return safeCardTxs.filter((tx) => detectBank(tx).toLowerCase() === String(cardFilter).toLowerCase());
  }, [safeCardTxs, cardFilter, allBanksList]);

  // Valores do formulário (suporte seguro às chaves do App.jsx)
  const formBank = safeForm.cardName || safeForm.bank || allBanksList[0];
  const formValueType = safeForm.valueType ?? safeForm.amountType ?? safeForm.type ?? "total";
  const formInstallments = Math.max(1, Number(safeForm.installments) || 1);
  const formAmountNum = Number(String(safeForm.amount || "").replace(",", ".")) || 0;
  const formCategory = safeForm.category || safeCategories[0];
  const formStartMonth = safeForm.startMonth !== undefined ? Number(safeForm.startMonth) : safeMonthIdx;
  const formStartYear = safeForm.startYear !== undefined ? Number(safeForm.startYear) : safeYearNum;
  const formDueDay = safeForm.dueDay !== undefined && safeForm.dueDay !== "" ? Number(safeForm.dueDay) : 10;

  const perInstallment =
    formValueType === "installment" || formValueType === "parcela"
      ? formAmountNum
      : formInstallments > 0
      ? formAmountNum / formInstallments
      : formAmountNum;

  function handleSubmitPurchase(e) {
    e.preventDefault();
    if (typeof onSaveCardPurchase === "function") {
      onSaveCardPurchase(e);
    }
  }

  function handleRemoveCustomCard(name) {
    if (!name) return;
    setCardToDelete(name);
  }

  function confirmRemoveCustomCard() {
    const name = cardToDelete;
    if (!name) return;
    setCustomCardsList((p) => p.filter((c) => c !== name));
    setDraftLimits((p) => {
      const next = { ...p };
      delete next[name];
      return next;
    });
    setCardToDelete(null);
  }

  function confirmQuickAddCard() {
    const name = String(quickAddCardName || "").trim();
    if (!name) return;
    if (!allBanksList.some((b) => b.toLowerCase() === name.toLowerCase())) {
      setCustomCardsList((p) => [...p, name]);
    }
    setDraftLimits((p) => ({ ...p, [name]: p[name] ?? "" }));
    updateForm({ cardName: name, bank: name });
    setQuickAddCardName("");
    setQuickAddCardOpen(false);
  }

  function handleAddCustomCard() {
    const trimmed = newCardName.trim();
    if (!trimmed) return;
    if (!allBanksList.some((b) => b.toLowerCase() === trimmed.toLowerCase())) {
      setCustomCardsList((p) => [...p, trimmed]);
    }
    setDraftLimits((p) => ({ ...p, [trimmed]: p[trimmed] ?? "" }));
    setNewCardName("");
    setIsAddingCard(false);
  }

  const cardContainerClass = t.card || (isDark ? "bg-[#151C19] border-white/10" : "bg-white border-zinc-200");
  const labelClass = `text-xs font-semibold block mb-1.5 h-4 ${isDark ? "text-[#EFE3CF]" : "text-zinc-700"}`;
  const inputClass = `w-full text-sm px-3.5 rounded-xl border transition focus:outline-none focus:border-emerald-500 box-border ${
    isDark
      ? "bg-[#0F1412] border-[#EFE3CF] text-white placeholder-zinc-500"
      : "bg-white border-zinc-200 text-zinc-900 placeholder-zinc-400"
  }`;

  return (
    <div className="space-y-5 pb-10">
      {/* 1. Cabeçalho Controle de Cartões (largura total) */}
      <div className={`border rounded-2xl p-5 sm:p-6 space-y-4 ${cardContainerClass}`}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="min-w-0">
            <h3 className={`text-base sm:text-lg font-bold ${isDark ? "text-[#EFE3CF]" : "text-zinc-900"}`}>
              Controle de Cartões ({SHORT_MONTHS[safeMonthIdx]}/{safeYearNum})
            </h3>
            <p className="text-xs text-zinc-400 mt-0.5">
              Compras lançadas entram automaticamente em Despesas Variáveis
            </p>
          </div>

          <div className="flex flex-wrap sm:flex-nowrap items-center gap-4 sm:gap-6 shrink-0">
            <button
              type="button"
              onClick={() => {
                setDraftLimits({ ...safeCardLimits });
                setIsAddingCard(false);
                setNewCardName("");
                setLimitsOpen(true);
              }}
              className="px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-[#0F1412] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-500 font-bold text-xs transition flex items-center gap-2 cursor-pointer shadow-md shadow-emerald-500/20"
            >
              <SlidersHorizontal size={15} />
              <span>Definir Limites</span>
            </button>

            <div
              className={`flex items-center gap-4 px-4 py-2.5 rounded-xl border ${
                isDark
                  ? "bg-white/[0.03] border-white/10"
                  : "bg-zinc-50 border-zinc-200"
              }`}
            >
              <div className="text-left sm:text-right">
                <span className="text-[11px] text-zinc-400 block">Total Cartões</span>
                <span className="text-sm sm:text-base font-extrabold text-rose-400">
                  {safeFormat(totalCardsMonth)}
                </span>
              </div>
              <div className={`w-px h-8 ${isDark ? "bg-white/10" : "bg-zinc-200"}`} />
              <div className="text-left sm:text-right">
                <span className="text-[11px] text-zinc-400 block">A Pagar</span>
                <span className="text-sm sm:text-base font-extrabold text-amber-400">
                  {safeFormat(pendingCardsMonth)}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Cards por Banco (com logos e barra de limite) */}
        {activeBanks.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-2 border-t border-white/10">
            {activeBanks.map(([bank, data]) => {
              const limit = Number(safeCardLimits[bank] || 0);
              const pct = limit > 0 ? Math.min(100, Math.round((data.total / limit) * 100)) : 0;
              const isSelected = cardFilter === bank;
              return (
                <div
                  key={bank}
                  onClick={() => setCardFilter?.(isSelected ? "all" : bank)}
                  className={`p-3.5 rounded-xl border transition cursor-pointer space-y-2.5 ${
                    isSelected
                      ? "border-emerald-500 bg-emerald-500/10"
                      : isDark
                      ? "border-white/10 bg-[#0F1412] hover:border-white/20"
                      : "border-zinc-200 bg-zinc-50 hover:border-zinc-300"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <BankBadge name={bank} size="sm" />
                      <span className="text-xs font-bold truncate">{bank}</span>
                    </div>
                    {data.pending > 0 && typeof onPayCardInvoice === "function" && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onPayCardInvoice(bank);
                        }}
                        className="text-[10px] font-bold px-2.5 py-1.5 min-h-[32px] rounded-lg bg-emerald-500/15 text-emerald-400 hover:bg-emerald-500/25 transition shrink-0 cursor-pointer"
                      >
                        Pagar
                      </button>
                    )}
                  </div>
                  <div className="space-y-0.5">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="text-[10px] text-zinc-400">Fatura atual</span>
                      {limit > 0 && (
                        <span className={`text-[10px] font-semibold ${pct >= 100 ? "text-rose-400" : pct >= 80 ? "text-amber-400" : "text-emerald-400"}`}>
                          {pct}% do limite
                        </span>
                      )}
                    </div>
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="text-sm font-extrabold">{safeFormat(data.total)}</span>
                      {limit > 0 && (
                        <span className="text-[10px] text-zinc-400">Limite: {safeFormat(limit)}</span>
                      )}
                    </div>
                  </div>
                  {limit > 0 && (
                    <div className="w-full h-1.5 rounded-full bg-white/10 overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all ${pct >= 100 ? "bg-rose-500" : pct >= 80 ? "bg-amber-400" : "bg-emerald-500"}`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  )}
                  {limit > 0 && pct >= 100 && (
                    <span className="block text-[10px] font-bold text-rose-400">
                      ⚠️ Limite estourado!
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* 2. Gráfico Projeção das Próximas Faturas (6 meses) */}
      <div className={`border rounded-2xl p-5 sm:p-6 space-y-4 ${cardContainerClass}`}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h4 className={`text-sm font-bold flex items-center gap-2 ${isDark ? "text-[#EFE3CF]" : "text-zinc-900"}`}>
              <TrendingUp size={16} className="text-amber-400" />
              Projeção das Próximas Faturas (6 meses)
            </h4>
            <p className="text-xs text-zinc-400">
              Parcelas já comprometidas a partir de {SHORT_MONTHS[safeMonthIdx]}/{safeYearNum}
            </p>
          </div>
          <span className="text-xs font-bold text-amber-400">
            6 meses: {safeFormat(total6Months)}
          </span>
        </div>

        <div className="flex gap-3 pt-2">
          {/* Eixo Y */}
          <div className="flex flex-col justify-between text-[10px] text-zinc-500 pb-6 h-48 text-right w-10 shrink-0 select-none">
            {yTicks.map((val, i) => (
              <span key={i}>{Math.round(val)}</span>
            ))}
          </div>

          {/* Área das barras */}
          <div className="flex-1 relative h-48 pb-6 border-l border-b border-white/15">
            {/* Linhas de grade */}
            {[0, 25, 50, 75].map((pct) => (
              <div
                key={pct}
                className="absolute left-0 right-0 border-t border-dashed border-white/10 pointer-events-none"
                style={{ top: `${pct}%` }}
              />
            ))}

            <div className="grid grid-cols-6 gap-2 sm:gap-4 h-full items-end px-2 relative z-10">
              {projectionData.map((item, idx) => {
                const hPct = item.total > 0 ? Math.max(4, (item.total / chartMax) * 100) : 0;
                const isHov = hoveredBar === idx;
                return (
                  <div
                    key={idx}
                    onMouseEnter={() => setHoveredBar(idx)}
                    onMouseLeave={() => setHoveredBar(null)}
                    className="flex flex-col items-center justify-end h-full relative"
                  >
                    {isHov && (
                      <div className="absolute -top-9 z-20 px-2.5 py-1 rounded-lg bg-zinc-900 border border-white/15 text-[11px] font-bold text-amber-400 whitespace-nowrap shadow-xl pointer-events-none">
                        {item.fullLabel}: {safeFormat(item.total)}
                      </div>
                    )}
                    <div
                      style={{ height: `${hPct}%` }}
                      className={`w-full max-w-[110px] rounded-t-lg transition-all duration-200 ${
                        item.total > 0
                          ? "bg-amber-500 hover:bg-amber-400"
                          : "bg-transparent"
                      }`}
                    />
                    <span className="absolute -bottom-6 text-[10px] font-medium text-zinc-400 whitespace-nowrap">
                      {item.label}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* 3. Grid Principal: Formulário à Esquerda + Compras à Direita */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Formulário Nova Compra no Cartão */}
        <form
          onSubmit={handleSubmitPurchase}
          className={`border rounded-2xl p-5 space-y-4 h-fit ${cardContainerClass}`}
        >
          <h4 className={`text-sm font-bold flex items-center gap-2 ${isDark ? "text-[#EFE3CF]" : "text-zinc-900"}`}>
            <Plus size={16} className="text-emerald-400" />
            Nova Compra no Cartão
          </h4>

          {/* Cartão (dropdown customizado com logo!) */}
          <div>
            <label className={labelClass}>Cartão</label>
            <CustomSelect
              value={formBank}
              onChange={(val) => {
                if (val === "__add_card__") {
                  setQuickAddCardName("");
                  setQuickAddCardOpen(true);
                  return;
                }
                updateForm({ cardName: val, bank: val });
              }}
              options={[...allBanksList.map((b) => ({ value: b, label: b })), { value: "__add_card__", label: "+ Cadastrar novo cartão" }]}
              isDark={isDark}
              renderSelected={(opt) => (
                <>
                  <BankBadge name={opt.label} size="sm" />
                  <span className="truncate">{opt.label}</span>
                </>
              )}
              renderOption={(opt) => (
                <>
                  <BankBadge name={opt.label} size="sm" />
                  <span className="truncate flex-1">{opt.label}</span>
                  {opt.value !== "__add_card__" && customCardsList.includes(opt.label) && (
                    <button
                      type="button"
                      onClick={(e) => { e.stopPropagation(); handleRemoveCustomCard(opt.label); }}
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
            <label className={labelClass}>O que foi comprado (Descrição)</label>
            <input
              type="text"
              placeholder="Ex.: TV, Mercado, Tênis..."
              value={safeForm.description || ""}
              onChange={(e) => updateForm({ description: e.target.value })}
              style={{ height: "44px", minHeight: "44px" }}
              className={inputClass}
              required
            />
          </div>

          {/* Valor (R$) e Tipo do Valor — exatamente mesma altura (44px) e mesmo fundo escuro */}
          <div className="grid grid-cols-12 gap-2.5 sm:gap-3">
            <div className="col-span-5">
              <label className={labelClass}>Valor (R$)</label>
              <input
                type="number"
                step="0.01"
                placeholder="0,00"
                value={safeForm.amount ?? ""}
                onChange={(e) => updateForm({ amount: e.target.value })}
                style={{ height: "44px", minHeight: "44px" }}
                className={`${inputClass} font-semibold`}
                required
              />
            </div>
            <div className="col-span-7">
              <label className={labelClass}>Tipo do Valor</label>
              <CustomSelect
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

          {/* Parcelar em quantas vezes? */}
          <div className={`p-3.5 rounded-xl border space-y-2.5 ${isDark ? "bg-white/[0.03] border-white/10" : "bg-zinc-50 border-zinc-200"}`}>
            <div className="flex items-center justify-between gap-2">
              <span className={`text-xs font-semibold ${isDark ? "text-[#EFE3CF]" : "text-zinc-700"}`}>
                Parcelar em quantas vezes?
              </span>
              <input
                type="number"
                min="1"
                max="360"
                value={safeForm.installments === "" ? "" : formInstallments}
                onChange={(e) => updateForm({ installments: e.target.value === "" ? "" : Math.max(1, Math.min(360, Number(e.target.value) || 1)) })}
                className={`w-16 h-8 rounded-lg border text-center text-xs font-bold focus:outline-none focus:border-emerald-500 ${
                  isDark ? "bg-[#0F1412] border-[#EFE3CF] text-[#EFE3CF]" : "bg-white border-zinc-200 text-zinc-900"
                }`}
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
                    className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold transition cursor-pointer border ${
                      active
                        ? "bg-emerald-500 text-[#0F1412] border-emerald-400"
                        : isDark
                        ? "bg-[#0F1412] border-[#EFE3CF] text-zinc-300 hover:border-white/20"
                        : "bg-white border-zinc-200 text-zinc-700 hover:border-zinc-300"
                    }`}
                  >
                    {n === 1 ? "À vista" : `${n}x`}
                  </button>
                );
              })}
            </div>
            {formAmountNum > 0 && formInstallments > 1 && (
              <p className="text-[11px] font-semibold text-emerald-400">
                {formInstallments}x de {safeFormat(perInstallment)}/mês
              </p>
            )}
          </div>

          {/* Categoria (dropdown customizado com ícones coloridos!) */}
          <div>
            <label className={labelClass}>Categoria</label>
            <CustomSelect
              value={formCategory}
              onChange={(val) => updateForm({ category: val })}
              options={safeCategories.map((c) => ({ value: c, label: c }))}
              isDark={isDark}
              renderSelected={(opt) => (
                <span className="truncate">{opt.label}</span>
              )}
              renderOption={(opt) => (
                <span className="truncate">{opt.label}</span>
              )}
            />
          </div>

          {/* 1ª Fatura (mês por extenso, dropdown customizado!) */}
          <div>
            <label className={labelClass}>1ª Fatura</label>
            <CustomSelect
              value={formStartMonth}
              onChange={(val) => updateForm({ startMonth: Number(val) })}
              isDark={isDark}
              direction="up"
              options={FULL_MONTHS.map((mName, idx) => ({ value: idx, label: mName }))}
            />
          </div>

          {/* Ano (dropdown customizado!) */}
          <div>
            <label className={labelClass}>Ano</label>
            <CustomSelect
              value={formStartYear}
              onChange={(val) => updateForm({ startYear: Number(val) })}
              isDark={isDark}
              direction="up"
              options={safeYears.map((yr) => ({ value: yr, label: String(yr) }))}
            />
          </div>

          
          {/* Dia de vencimento da fatura */}
          <div>
            <label className={labelClass}>Dia de vencimento da fatura</label>
            <CustomSelect
              value={formDueDay}
              onChange={(val) => updateForm({ dueDay: Number(val) })}
              isDark={isDark}
              direction="up"
              options={Array.from({ length: 31 }, (_, i) => ({
                value: i + 1,
                label: `Todo dia ${String(i + 1).padStart(2, "0")}`
              }))}
            />
          </div>

          {/* Botão Lançar no Cartão */}
          <button
            type="submit"
            className="w-full h-11 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-[#0F1412] font-bold text-sm transition cursor-pointer flex items-center justify-center shadow-lg shadow-emerald-500/25 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-500"
          >
            Lançar no Cartão
          </button>
        </form>

        {/* Tabela Compras & Parcelamentos */}
        <div className={`lg:col-span-2 border rounded-2xl overflow-hidden ${cardContainerClass}`}>
          <div className="p-5 pb-3 flex items-center justify-between gap-2">
            <h4 className={`text-sm font-bold ${isDark ? "text-[#EFE3CF]" : "text-zinc-900"}`}>
              Compras & Parcelamentos
            </h4>
            {cardFilter && cardFilter !== "all" && (
              <button
                type="button"
                onClick={() => setCardFilter?.("all")}
                className="text-xs font-semibold text-emerald-400 hover:underline cursor-pointer"
              >
                Mostrar todos ({cardFilter})
              </button>
            )}
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className={`border-y text-[11px] uppercase tracking-wider text-zinc-400 ${isDark ? "border-white/10" : "border-zinc-200"}`}>
                  <th className="py-3 px-5 font-semibold">Cartão / Compra</th>
                  <th className="py-3 px-3 font-semibold">Parcela</th>
                  <th className="py-3 px-3 font-semibold">Status</th>
                  <th className="py-3 px-3 font-semibold text-right">Valor</th>
                  <th className="py-3 px-5 font-semibold text-right">Ações</th>
                </tr>
              </thead>
              <tbody>
                {displayedTxs.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-16 text-center text-xs text-zinc-500">
                      Nenhuma compra no cartão em {SHORT_MONTHS[safeMonthIdx]}/{safeYearNum}.
                    </td>
                  </tr>
                ) : (
                  displayedTxs.map((tx) => {
                    const bName = detectBank(tx);
                    const isPaid = safeStr(tx.status).toLowerCase() === "paid";
                    const instLabel = tx.installmentLabel || (Number(tx.installments) > 1 ? `${tx.installmentNumber || tx.installmentCurrent || 1}/${tx.installments}` : "À vista");
                    return (
                      <tr
                        key={tx.id}
                        className={`border-b last:border-0 text-xs transition ${
                          isDark ? "border-white/5 hover:bg-white/[0.03]" : "border-zinc-100 hover:bg-zinc-50"
                        }`}
                      >
                        <td className="py-3 px-5">
                          <div className="flex items-center gap-2.5">
                            <BankBadge name={bName} size="sm" />
                            <div className="min-w-0">
                              <p className="font-semibold truncate">{safeStr(tx.description, "Compra")}</p>
                              <span className="text-[10px] text-zinc-400">
                                {bName} • {safeStr(tx.category, "Compras")}
                              </span>
                            </div>
                          </div>
                        </td>
                        <td className="py-3 px-3 text-zinc-400 font-medium whitespace-nowrap">{instLabel}</td>
                        <td className="py-3 px-3">
                          <button
                            type="button"
                            onClick={() => onTogglePaid?.(tx)}
                            className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[10px] font-bold cursor-pointer transition ${
                              isPaid
                                ? "bg-emerald-500/15 text-emerald-400"
                                : "bg-amber-500/15 text-amber-400"
                            }`}
                          >
                            {isPaid ? <CheckCircle2 size={11} /> : <Clock size={11} />}
                            {isPaid ? "Pago" : "Pendente"}
                          </button>
                        </td>
                        <td className="py-3 px-3 text-right font-bold text-rose-400 whitespace-nowrap">
                          {safeFormat(Math.abs(Number(tx.amount || 0)))}
                        </td>
                        <td className="py-3 px-5 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => onEditTx?.(tx)}
                              className="p-1.5 rounded-lg text-zinc-400 hover:text-emerald-400 hover:bg-white/5 transition cursor-pointer"
                              title="Editar"
                            >
                              <Edit3 size={14} />
                            </button>
                            <button
                              type="button"
                              onClick={() => onDeleteTx?.(tx)}
                              className="p-1.5 rounded-lg text-zinc-400 hover:text-rose-400 hover:bg-white/5 transition cursor-pointer"
                              title="Excluir"
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* 4. Modal Limites dos Cartões de Crédito (compacto, cabeçalho limpo, caixas 100% alinhadas!) */}
      {limitsOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
          onClick={(e) => {
            if (e.target === e.currentTarget) setLimitsOpen(false);
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className={`w-full max-w-[390px] rounded-2xl border p-5 space-y-4 shadow-2xl ${
              isDark ? "bg-[#151C19] border-[#EFE3CF] text-[#EFE3CF]" : "bg-white border-zinc-200 text-zinc-900"
            }`}
          >
            {/* Cabeçalho limpo e unificado */}
            <div className={`flex items-center justify-between pb-3 border-b ${isDark ? "border-white/10" : "border-zinc-200"}`}>
              <h3 className="text-sm font-bold tracking-tight">Limites dos Cartões de Crédito</h3>
              <button
                type="button"
                onClick={() => setLimitsOpen(false)}
                className={`p-1.5 rounded-xl transition cursor-pointer ${
                  isDark ? "text-zinc-400 hover:text-white hover:bg-white/5" : "text-zinc-500 hover:text-zinc-900 hover:bg-zinc-100"
                }`}
              >
                <X size={18} />
              </button>
            </div>

            {/* Lista de cartões com largura fixa na esquerda (100% alinhada!) */}
            <div className="space-y-2.5 max-h-[52vh] overflow-y-auto pr-1">
              {allBanksList.map((bName) => (
                <div key={bName} className="flex items-center gap-3 w-full">
                  <div className="w-[140px] shrink-0 flex items-center gap-2.5 overflow-hidden">
                    <BankBadge name={bName} size="sm" />
                    <span className="text-xs font-semibold truncate">{bName}</span>
                    {customCardsList.includes(bName) && (
                      <button
                        type="button"
                        onClick={() => handleRemoveCustomCard(bName)}
                        title="Excluir cartão personalizado"
                        className="p-1 rounded-md text-rose-400 hover:bg-rose-500/15 shrink-0 cursor-pointer"
                      >
                        <Trash2 size={13} />
                      </button>
                    )}
                  </div>
                  <input
                    type="number"
                    step="0.01"
                    placeholder="Sem limite"
                    value={draftLimits[bName] ?? ""}
                    onChange={(e) =>
                      setDraftLimits((p) => ({
...p,
                        [bName]: e.target.value === "" ? "" : Number(e.target.value)
                      }))
                    }
                    className={`h-10 flex-1 min-w-0 px-3 text-xs font-medium rounded-xl border focus:outline-none focus:border-emerald-500 transition ${
                      isDark
                        ? "bg-[#0F1412] border-[#EFE3CF] text-white placeholder-zinc-500"
                        : "bg-zinc-50 border-zinc-200 text-zinc-900 placeholder-zinc-400"
                    }`}
                  />
                </div>
              ))}
            </div>

            {/* Botão verde para cadastrar novo cartão */}
            <div>
              {!isAddingCard ? (
                <button
                  type="button"
                  onClick={() => setIsAddingCard(true)}
                  className="w-full h-10 rounded-xl border border-emerald-500/40 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 font-bold text-xs transition flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Plus size={15} />
                  <span>Cadastrar Novo Cartão</span>
                </button>
              ) : (
                <div className="p-3 rounded-xl border border-emerald-500/30 bg-emerald-500/5 space-y-2">
                  <span className="text-xs font-semibold text-emerald-400 block">Nome do Novo Cartão</span>
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      placeholder="Ex.: Sicoob, Sicredi, BTG..."
                      value={newCardName}
                      onChange={(e) => setNewCardName(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          handleAddCustomCard();
                        }
                      }}
                      className={`h-9 flex-1 min-w-0 px-3 text-xs rounded-xl border focus:outline-none focus:border-emerald-500 ${
                        isDark ? "bg-[#0F1412] border-[#EFE3CF] text-[#EFE3CF]" : "bg-white border-zinc-200 text-zinc-900"
                      }`}
                    />
                    <button
                      type="button"
                      onClick={handleAddCustomCard}
                      className="h-9 px-3 bg-emerald-500 hover:bg-emerald-400 text-[#0F1412] font-bold text-xs rounded-xl transition cursor-pointer shrink-0"
                    >
                      Adicionar
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setIsAddingCard(false);
                        setNewCardName("");
                      }}
                      className="h-9 px-2 text-zinc-400 hover:text-white text-xs cursor-pointer shrink-0"
                    >
                      Cancelar
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Botão salvar */}
            <button
              type="button"
              onClick={() => {
                const cleaned = {};
                Object.entries(draftLimits).forEach(([k, v]) => {
                  const num = Number(v);
                  if (v !== "" && !isNaN(num) && num > 0) cleaned[k] = num;
                });
                onSaveCardLimits?.(cleaned);
                setLimitsOpen(false);
              }}
              className="w-full h-11 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-[#0F1412] font-bold text-xs transition cursor-pointer shadow-md shadow-emerald-500/20"
            >
              Salvar Limites
            </button>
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
              <button
                type="button"
                onClick={() => setCardToDelete(null)}
                className="flex-1 h-10 rounded-xl border border-white/10 bg-white/5 hover:bg-white/10 text-xs font-bold transition cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={confirmRemoveCustomCard}
                className="flex-1 h-10 rounded-xl bg-rose-500 hover:bg-rose-400 text-white text-xs font-bold transition cursor-pointer"
              >
                Excluir
              </button>
            </div>
          </div>
        </div>
      )}

      {quickAddCardOpen && (
        <div className="no-print fixed inset-0 z-[100] bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className={`w-full max-w-sm border rounded-2xl p-5 space-y-4 ${isDark ? "bg-[#121916] border-[#2A3832]" : "bg-white border-zinc-200"}`}>
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold">Novo cartão</h3>
              <button type="button" onClick={() => { setQuickAddCardOpen(false); setQuickAddCardName(""); }} className="text-zinc-400"><X size={18} /></button>
            </div>
            <div>
              <label className="text-[11px] font-medium block mb-1 opacity-80">Nome do cartão</label>
              <input
                type="text"
                autoFocus
                placeholder="Ex.: Sicoob, Sicredi, Meu Cartão..."
                value={quickAddCardName}
                onChange={(e) => setQuickAddCardName(e.target.value)}
                onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); confirmQuickAddCard(); } }}
                className={`w-full h-10 px-3 text-xs font-medium rounded-xl border focus:outline-none focus:border-emerald-500 ${isDark ? "bg-[#0F1412] border-[#EFE3CF] text-white placeholder-zinc-500" : "bg-zinc-50 border-zinc-200 text-zinc-900 placeholder-zinc-400"}`}
              />
            </div>
            <div className="flex gap-2 pt-1">
              <button type="button" onClick={() => { setQuickAddCardOpen(false); setQuickAddCardName(""); }} className="flex-1 h-10 rounded-xl border border-white/10 bg-white/5 hover:bg-white/10 text-xs font-bold transition cursor-pointer">Cancelar</button>
              <button type="button" onClick={confirmQuickAddCard} className="flex-1 h-10 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-[#0F1412] text-xs font-extrabold transition cursor-pointer">Adicionar</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function CardsTab(props) {
  return (
    <CardsErrorBoundary>
      <CardsTabInner {...props} />
    </CardsErrorBoundary>
  );
}
