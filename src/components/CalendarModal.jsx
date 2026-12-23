import React, { useEffect, useState, useMemo } from "react";
import { 
  X, Calendar as CalIcon, AlertCircle, Target, CreditCard, 
  CheckCircle2, TrendingUp, ChevronLeft, ChevronRight, Layers 
} from "lucide-react";

class CalendarErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, errorMsg: "" };
  }
  static getDerivedStateFromError(error) {
    return { hasError: true, errorMsg: error?.message || "" };
  }
  componentDidUpdate(prevProps) {
    if (prevProps.open !== this.props.open) {
      this.setState({ hasError: false });
    }
  }
  render() {
    if (!this.props.open) return null;

    if (this.state.hasError) {
      return (
        <div 
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md"
          onClick={() => {
            this.setState({ hasError: false });
            if (typeof this.props.onClose === "function") this.props.onClose();
          }}
        >
          <div 
            className="bg-zinc-950 border border-white/10 rounded-2xl p-6 max-w-md text-white text-center space-y-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <AlertCircle size={36} className="mx-auto text-rose-400" />
            <h3 className="font-bold text-lg">Erro ao carregar o calendário</h3>
            <p className="text-xs text-zinc-400 font-mono">{this.state.errorMsg || "Divergência de formato nos dados."}</p>
            <button 
              type="button" 
              onClick={() => {
                this.setState({ hasError: false });
                if (typeof this.props.onClose === "function") this.props.onClose();
              }} 
              className="px-5 py-2.5 bg-emerald-500 hover:bg-emerald-400 text-black font-semibold rounded-xl text-xs transition cursor-pointer"
            >
              Fechar Calendário
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

const DEFAULT_MONTHS = [
  "Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho",
  "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"
];

function safeText(val, fallback = "") {
  if (val === null || val === undefined) return fallback;
  if (typeof val === "string") return val;
  if (typeof val === "number") return String(val);
  if (typeof val === "object") {
    return String(val.name || val.label || val.title || val.description || fallback);
  }
  return fallback;
}

function getSafeMonthName(monthIdx, monthsList) {
  const idx = Math.max(0, Math.min(11, Number(monthIdx) || 0));
  if (Array.isArray(monthsList) && monthsList[idx]) {
    return safeText(monthsList[idx], DEFAULT_MONTHS[idx]);
  }
  return DEFAULT_MONTHS[idx];
}

function parseDaySafe(val, maxDays) {
  if (!val) return 15;
  if (typeof val === "number") return Math.max(1, Math.min(maxDays, Math.round(val)));
  const str = String(val).trim();
  const iso = str.match(/^\d{4}-\d{2}-(\d{2})/);
  if (iso) return Math.max(1, Math.min(maxDays, parseInt(iso[1], 10)));
  const br = str.match(/^(\d{1,2})\/\d{1,2}\/\d{4}/);
  if (br) return Math.max(1, Math.min(maxDays, parseInt(br[1], 10)));
  const num = parseInt(str, 10);
  if (!isNaN(num)) return Math.max(1, Math.min(maxDays, num));
  return 15;
}

function CalendarModalInner({
  open,
  onClose,
  selectedMonth = new Date().getMonth(),
  selectedYear = new Date().getFullYear(),
  transactions = [],
  planning = [],
  MONTHS = DEFAULT_MONTHS,
  formatMoney
}) {
  const [viewMonth, setViewMonth] = useState(() => Math.max(0, Math.min(11, Number(selectedMonth) || 0)));
  const [viewYear, setViewYear] = useState(() => Number(selectedYear) || new Date().getFullYear());
  const [selectedDay, setSelectedDay] = useState(null);

  useEffect(() => {
    if (open) {
      setViewMonth(Math.max(0, Math.min(11, Number(selectedMonth) ?? new Date().getMonth())));
      setViewYear(Number(selectedYear) || new Date().getFullYear());
      setSelectedDay(null);
    }
  }, [open, selectedMonth, selectedYear]);

  if (!open) return null;

  const daysInMonth = Math.max(28, Math.min(31, new Date(viewYear, viewMonth + 1, 0).getDate() || 30));
  const firstDayOfWeek = Math.max(0, Math.min(6, new Date(viewYear, viewMonth, 1).getDay() || 0));

  function safeFormat(val) {
    try {
      if (typeof formatMoney === "function") {
        const res = formatMoney(val);
        if (typeof res === "string" || typeof res === "number") return String(res);
      }
    } catch {}
    try {
      return Number(val || 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
    } catch {
      return "R$ " + Number(val || 0).toFixed(2);
    }
  }

  // Filtrar lançamentos do mês
  const monthTxs = (Array.isArray(transactions) ? transactions : []).filter((tx) => {
    if (!tx) return false;
    return Number(tx.year) === viewYear && Number(tx.month) === viewMonth;
  });

  const allMonthEvents = useMemo(() => {
    const list = [];

    monthTxs.forEach((tx) => {
      const d = parseDaySafe(tx.dueDay || tx.dueDate || tx.date, daysInMonth);
      const k = String(tx.kind || tx.type || "").toLowerCase();
      const cat = safeText(tx.category).toLowerCase();
      const pay = safeText(tx.paymentMethod).toLowerCase();
      const desc = safeText(tx.description).toLowerCase();

      const isInc = k === "income" || k === "receita" || k === "ganho" || cat.includes("salário") || cat.includes("salario") || cat.includes("renda");
      const isCardDebt = cat.includes("cartão") || cat.includes("cartao") || cat.includes("dívida") || cat.includes("divida") || pay.includes("cartão") || desc.includes("fatura");

      let type = "bill";
      if (isInc) type = "income";
      else if (isCardDebt) type = "card_debt";

      list.push({
        id: tx.id ? String(tx.id) : Math.random().toString(),
        day: d,
        description: safeText(tx.description, "Lançamento"),
        amount: Math.abs(Number(tx.amount || 0)),
        kind: isInc ? "income" : "expense",
        category: safeText(tx.category, isCardDebt ? "Cartão / Dívida" : "Despesa"),
        status: safeText(tx.status, "pending"),
        type
      });
    });

    (Array.isArray(planning) ? planning : []).forEach((p, idx) => {
      if (!p) return;
      const d = parseDaySafe(p.dueDate || p.deadline || p.targetDay, daysInMonth);
      list.push({
        id: p.id ? String(p.id) : `goal-${idx}`,
        day: d,
        description: safeText(p.title || p.description, "Meta Financeira"),
        amount: Math.abs(Number(p.targetAmount || p.amount || 0)),
        kind: "goal",
        category: "Meta / Planejamento",
        status: "planning",
        type: "goal"
      });
    });

    return list.sort((a, b) => a.day - b.day);
  }, [monthTxs, planning, daysInMonth]);

  // Contas & Cartões: soma tudo o que NÃO é receita e nem meta (despesas fixas, variáveis, contas a vencer e faturas)
  const totalBills = allMonthEvents
    .filter((e) => e.type !== "income" && e.type !== "goal")
    .reduce((acc, c) => acc + (Number(c.amount) || 0), 0);

  // Ganhos: soma todas as receitas
  const totalIncomes = allMonthEvents
    .filter((e) => e.type === "income")
    .reduce((acc, c) => acc + (Number(c.amount) || 0), 0);

  const balance = totalIncomes - totalBills;

  const visibleEvents = selectedDay
    ? allMonthEvents.filter((e) => e.day === selectedDay)
    : allMonthEvents;

  const daysSummaryMap = {};
  for (let d = 1; d <= daysInMonth; d++) {
    daysSummaryMap[d] = { hasIncome: false, hasBill: false, hasCard: false, hasGoal: false, count: 0 };
  }
  allMonthEvents.forEach((e) => {
    const sDay = Math.max(1, Math.min(daysInMonth, Number(e.day) || 1));
    if (daysSummaryMap[sDay]) {
      daysSummaryMap[sDay].count += 1;
      if (e.type === "income") daysSummaryMap[sDay].hasIncome = true;
      if (e.type === "bill") daysSummaryMap[sDay].hasBill = true;
      if (e.type === "card_debt") daysSummaryMap[sDay].hasCard = true;
      if (e.type === "goal") daysSummaryMap[sDay].hasGoal = true;
    }
  });

  const monthLabel = getSafeMonthName(viewMonth, MONTHS);

  return (
    <div 
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/85 backdrop-blur-md"
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div 
        className="w-full max-w-4xl rounded-2xl border border-white/10 bg-zinc-950 p-5 sm:p-6 shadow-2xl space-y-5 text-white max-h-[92vh] flex flex-col relative"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Cabeçalho */}
        <div className="flex items-center justify-between border-b border-white/10 pb-4 shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400">
              <CalIcon size={24} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-bold">
                  {monthLabel} de {viewYear}
                </h2>
                <div className="flex items-center gap-1 bg-white/5 p-1 rounded-lg border border-white/5">
                  <button
                    type="button"
                    onClick={() => {
                      if (viewMonth === 0) { setViewMonth(11); setViewYear((y) => y - 1); }
                      else { setViewMonth((m) => m - 1); }
                      setSelectedDay(null);
                    }}
                    className="p-1 rounded hover:bg-white/10 text-zinc-300 hover:text-white transition cursor-pointer"
                    title="Mês anterior"
                  >
                    <ChevronLeft size={16} />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (viewMonth === 11) { setViewMonth(0); setViewYear((y) => y + 1); }
                      else { setViewMonth((m) => m + 1); }
                      setSelectedDay(null);
                    }}
                    className="p-1 rounded hover:bg-white/10 text-zinc-300 hover:text-white transition cursor-pointer"
                    title="Próximo mês"
                  >
                    <ChevronRight size={16} />
                  </button>
                </div>
              </div>
              <p className="text-xs text-zinc-400">
                Cronograma de ganhos, contas a pagar, faturas e metas
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl text-zinc-400 hover:text-white hover:bg-white/5 transition cursor-pointer"
          >
            <X size={20} />
          </button>
        </div>

        {/* Resumo com Totais Vinculados */}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs shrink-0">
          <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20">
            <span className="text-zinc-400 block mb-0.5 font-medium">Ganhos Previstos</span>
            <span className="text-emerald-400 font-bold text-sm sm:text-base">+ {safeFormat(totalIncomes)}</span>
          </div>
          <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/20">
            <span className="text-zinc-400 block mb-0.5 font-medium">Contas & Cartões</span>
            <span className="text-rose-400 font-bold text-sm sm:text-base">- {safeFormat(totalBills)}</span>
          </div>
          <div className="col-span-2 sm:col-span-1 p-3 rounded-xl bg-white/5 border border-white/10 flex items-center justify-between sm:block">
            <span className="text-zinc-400 block mb-0.5 font-medium">Saldo Previsto</span>
            <div className="flex items-center justify-between sm:justify-start sm:gap-2">
              <span className={`font-bold text-sm sm:text-base ${balance >= 0 ? "text-emerald-400" : "text-rose-400"}`}>
                {balance >= 0 ? "+ " : "- "}{safeFormat(Math.abs(balance))}
              </span>
              <span className="text-[10px] text-zinc-500 font-medium">({allMonthEvents.length} itens)</span>
            </div>
          </div>
        </div>

        {/* Grid e Timeline com Rolagem Segura */}
        <div className="overflow-y-auto flex-1 pr-1 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
            {/* Grade */}
            <div className="md:col-span-5 flex flex-col justify-between bg-zinc-900/40 p-3.5 rounded-2xl border border-white/5">
              <div>
                <div className="flex items-center justify-between mb-3 text-xs text-zinc-400">
                  <span className="font-semibold text-zinc-300">Dias do Mês</span>
                  {selectedDay && (
                    <button type="button" onClick={() => setSelectedDay(null)} className="text-emerald-400 hover:underline flex items-center gap-1 text-[11px] cursor-pointer">
                      <Layers size={12} /> Ver Mês Inteiro
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-semibold text-zinc-500 mb-1.5">
                  <span>D</span><span>S</span><span>T</span><span>Q</span><span>Q</span><span>S</span><span>S</span>
                </div>

                <div className="grid grid-cols-7 gap-1">
                  {Array.from({ length: firstDayOfWeek }).map((_, i) => (
                    <div key={"empty-" + i} className="h-9 rounded-lg bg-transparent" />
                  ))}
                  {Array.from({ length: daysInMonth }).map((_, i) => {
                    const day = i + 1;
                    const info = daysSummaryMap[day] || { count: 0 };
                    const isSelected = selectedDay === day;

                    return (
                      <button
                        key={day}
                        type="button"
                        onClick={() => setSelectedDay(selectedDay === day ? null : day)}
                        className={`h-9 rounded-lg flex flex-col items-center justify-center relative transition border text-xs cursor-pointer ${
                          isSelected
                            ? "bg-emerald-500 text-black font-bold border-emerald-400 shadow-md shadow-emerald-500/20"
                            : info.count > 0
                            ? "bg-zinc-800/90 hover:bg-zinc-700/90 text-white border-white/10"
                            : "bg-zinc-900/30 hover:bg-zinc-900/80 text-zinc-500 border-transparent"
                        }`}
                      >
                        <span>{day}</span>
                        {info.count > 0 && (
                          <div className="flex items-center gap-0.5 mt-0.5">
                            {info.hasIncome && <span className={`w-1 h-1 rounded-full ${isSelected ? "bg-black" : "bg-emerald-400"}`} />}
                            {info.hasBill && <span className={`w-1 h-1 rounded-full ${isSelected ? "bg-black" : "bg-rose-500"}`} />}
                            {info.hasCard && <span className={`w-1 h-1 rounded-full ${isSelected ? "bg-black" : "bg-amber-400"}`} />}
                            {info.hasGoal && <span className={`w-1 h-1 rounded-full ${isSelected ? "bg-black" : "bg-blue-400"}`} />}
                          </div>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="pt-3 border-t border-white/5 grid grid-cols-2 gap-1.5 text-[11px] text-zinc-400 mt-3">
                <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-emerald-400" /> Ganhos</span>
                <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-rose-500" /> Contas</span>
                <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-amber-400" /> Cartão / Dívida</span>
                <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-blue-400" /> Metas</span>
              </div>
            </div>

            {/* Lista dos Lançamentos */}
            <div className="md:col-span-7 bg-zinc-900/50 border border-white/10 rounded-2xl p-4 flex flex-col justify-between">
              <div className="flex items-center justify-between border-b border-white/10 pb-3 mb-3">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold text-zinc-300 uppercase tracking-wider">
                    {selectedDay ? `Dia ${selectedDay} de ${monthLabel}` : `Cronograma do Mês`}
                  </span>
                  <span className="px-2 py-0.5 rounded-full bg-white/10 text-zinc-300 text-[10px] font-bold">
                    {visibleEvents.length}
                  </span>
                </div>
                {selectedDay && (
                  <button type="button" onClick={() => setSelectedDay(null)} className="text-xs text-emerald-400 hover:underline font-medium cursor-pointer">
                    Ver todos os dias
                  </button>
                )}
              </div>

              <div className="overflow-y-auto space-y-2.5 max-h-[340px] pr-1">
                {visibleEvents.length === 0 ? (
                  <div className="py-12 text-center text-zinc-500 space-y-2">
                    <CheckCircle2 size={32} className="mx-auto text-zinc-600" />
                    <p className="text-xs">Nenhum lançamento cadastrado para este período.</p>
                  </div>
                ) : (
                  visibleEvents.map((item) => {
                    const isInc = item.kind === "income";
                    const isGoal = item.type === "goal";
                    const isDebt = item.type === "card_debt";

                    const cardBg = isInc
                      ? "bg-emerald-500/5 border-emerald-500/20"
                      : isDebt
                      ? "bg-amber-500/5 border-amber-500/20"
                      : isGoal
                      ? "bg-blue-500/5 border-blue-500/20"
                      : "bg-rose-500/5 border-rose-500/20";

                    const tagColor = isInc ? "text-emerald-400" : isDebt ? "text-amber-400" : isGoal ? "text-blue-400" : "text-rose-400";

                    return (
                      <div key={item.id} className={`p-3 rounded-xl border flex items-center justify-between text-xs transition ${cardBg}`}>
                        <div className="flex items-center gap-3">
                          <div className="flex flex-col items-center justify-center min-w-[42px] py-1 px-1.5 rounded-lg bg-white/10 font-bold border border-white/5">
                            <span className="text-[9px] uppercase tracking-wider text-zinc-400">DIA</span>
                            <span className="text-sm font-extrabold text-white leading-none mt-0.5">
                              {item.day < 10 ? `0${item.day}` : item.day}
                            </span>
                          </div>
                          <div>
                            <div className="flex items-center gap-1.5 font-semibold text-white">
                              {isInc && <TrendingUp size={14} className="text-emerald-400 shrink-0" />}
                              {isDebt && <CreditCard size={14} className="text-amber-400 shrink-0" />}
                              {isGoal && <Target size={14} className="text-blue-400 shrink-0" />}
                              {!isInc && !isDebt && !isGoal && <AlertCircle size={14} className="text-rose-400 shrink-0" />}
                              <span className="line-clamp-1">{safeText(item.description, "Lançamento")}</span>
                            </div>
                            <span className="text-[11px] text-zinc-400">
                              {safeText(item.category, "Geral")} {item.status === "paid" ? "• ✅ Pago" : ""}
                            </span>
                          </div>
                        </div>

                        <div className="text-right shrink-0">
                          <span className={`font-bold text-sm block ${tagColor}`}>
                            {isInc ? "+ " : isGoal ? "" : "- "}{safeFormat(item.amount)}
                          </span>
                          <span className="text-[10px] text-zinc-400">
                            {isInc ? "Receita" : isDebt ? "Fatura / Dívida" : isGoal ? "Meta" : "Conta a vencer"}
                          </span>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              <div className="pt-3 border-t border-white/10 flex items-center justify-between text-xs text-zinc-400 mt-3">
                <span>{visibleEvents.length} item(ns)</span>
                <button type="button" onClick={onClose} className="px-4 py-1.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-white font-medium transition cursor-pointer">
                  Fechar
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function CalendarModal(props) {
  if (!props.open) return null;
  return (
    <CalendarErrorBoundary open={props.open} onClose={props.onClose}>
      <CalendarModalInner {...props} />
    </CalendarErrorBoundary>
  );
}
