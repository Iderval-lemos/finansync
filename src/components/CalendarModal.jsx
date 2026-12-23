import React, { useState, useMemo } from "react";
import { 
  X, Calendar as CalIcon, AlertCircle, Target, CreditCard, 
  CheckCircle2, TrendingUp, ChevronLeft, ChevronRight, Layers
} from "lucide-react";

export function CalendarModal({
  open,
  onClose,
  selectedMonth = new Date().getMonth(),
  selectedYear = new Date().getFullYear(),
  transactions = [],
  planning = [],
  MONTHS = [
    "Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho",
    "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"
  ],
  t = {},
  formatMoney = (v) => `R$ ${Number(v || 0).toFixed(2)}`
}) {
  const safeMonths = Array.isArray(MONTHS) && MONTHS.length === 12 ? MONTHS : [
    "Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho",
    "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"
  ];

  // Controle de navegação próprio para navegar de mês em mês dentro do modal
  const [viewMonth, setViewMonth] = useState(Number(selectedMonth) || 0);
  const [viewYear, setViewYear] = useState(Number(selectedYear) || new Date().getFullYear());
  const [selectedDay, setSelectedDay] = useState(null);

  if (!open) return null;

  // Cálculos matematicamente seguros (nunca geram NaN ou erro de array)
  const daysInMonth = Math.max(28, Math.min(31, new Date(viewYear, viewMonth + 1, 0).getDate() || 30));
  const firstDayOfWeek = Math.max(0, Math.min(6, new Date(viewYear, viewMonth, 1).getDay() || 0));

  function handlePrevMonth() {
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear((y) => y - 1);
    } else {
      setViewMonth((m) => m - 1);
    }
    setSelectedDay(null);
  }

  function handleNextMonth() {
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear((y) => y + 1);
    } else {
      setViewMonth((m) => m + 1);
    }
    setSelectedDay(null);
  }

  // Filtrar eventos do mês visível
  const monthTxs = (transactions || []).filter((tx) => {
    if (!tx) return false;
    return Number(tx.year) === viewYear && Number(tx.month) === viewMonth;
  });

  // Lista de eventos ordenados por dia
  const allMonthEvents = useMemo(() => {
    const list = [];

    monthTxs.forEach((tx) => {
      const day = Math.min(Math.max(1, Number(tx.dueDay) || 10), daysInMonth);
      const isIncome = tx.kind === "income";
      const isCardOrDebt =
        tx.category?.toLowerCase().includes("cartão") ||
        tx.category?.toLowerCase().includes("cartao") ||
        tx.category?.toLowerCase().includes("dívida") ||
        tx.category?.toLowerCase().includes("divida") ||
        tx.paymentMethod?.toLowerCase().includes("cartão");

      let eventType = "bill";
      if (isIncome) eventType = "income";
      else if (isCardOrDebt) eventType = "card_debt";

      list.push({
        id: tx.id,
        day,
        description: tx.description,
        amount: tx.amount,
        kind: tx.kind,
        category: tx.category,
        status: tx.status,
        type: eventType
      });
    });

    (planning || []).forEach((p) => {
      let pDay = 15;
      if (p.deadline) {
        const d = new Date(p.deadline);
        if (!isNaN(d.getTime())) pDay = Math.min(Math.max(1, d.getDate()), daysInMonth);
      }
      list.push({
        id: p.id || `goal-${p.title}`,
        day: pDay,
        description: p.title || p.description || "Meta Financeira",
        amount: p.targetAmount || p.amount || 0,
        kind: "goal",
        category: "Meta / Sonho",
        status: "planning",
        type: "goal"
      });
    });

    return list.sort((a, b) => a.day - b.day);
  }, [monthTxs, planning, daysInMonth]);

  const totalBills = allMonthEvents
    .filter((e) => e.kind === "expense")
    .reduce((acc, cur) => acc + Number(cur.amount || 0), 0);

  const totalIncomes = allMonthEvents
    .filter((e) => e.kind === "income")
    .reduce((acc, cur) => acc + Number(cur.amount || 0), 0);

  const visibleEvents = selectedDay
    ? allMonthEvents.filter((e) => e.day === selectedDay)
    : allMonthEvents;

  // Mapa de bolinhas indicadoras
  const daysSummaryMap = {};
  for (let d = 1; d <= daysInMonth; d++) {
    daysSummaryMap[d] = { hasIncome: false, hasBill: false, hasCard: false, hasGoal: false, count: 0 };
  }
  allMonthEvents.forEach((e) => {
    if (daysSummaryMap[e.day]) {
      daysSummaryMap[e.day].count += 1;
      if (e.type === "income") daysSummaryMap[e.day].hasIncome = true;
      if (e.type === "bill") daysSummaryMap[e.day].hasBill = true;
      if (e.type === "card_debt") daysSummaryMap[e.day].hasCard = true;
      if (e.type === "goal") daysSummaryMap[e.day].hasGoal = true;
    }
  });

  return (
    <div 
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/80 backdrop-blur-md animate-in fade-in"
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div className="w-full max-w-4xl rounded-2xl border border-white/10 bg-zinc-950 p-5 sm:p-6 shadow-2xl space-y-5 text-white max-h-[92vh] flex flex-col relative z-10">
        
        {/* Cabeçalho com Navegação de Meses */}
        <div className="flex items-center justify-between border-b border-white/10 pb-4">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400">
              <CalIcon size={24} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-bold">
                  {safeMonths[viewMonth]} de {viewYear}
                </h2>
                <div className="flex items-center gap-1 bg-white/5 p-1 rounded-lg border border-white/5">
                  <button
                    type="button"
                    onClick={handlePrevMonth}
                    className="p-1 rounded hover:bg-white/10 text-zinc-300 hover:text-white transition"
                    title="Mês anterior"
                  >
                    <ChevronLeft size={16} />
                  </button>
                  <button
                    type="button"
                    onClick={handleNextMonth}
                    className="p-1 rounded hover:bg-white/10 text-zinc-300 hover:text-white transition"
                    title="Próximo mês"
                  >
                    <ChevronRight size={16} />
                  </button>
                </div>
              </div>
              <p className="text-xs text-zinc-400">
                Cronograma detalhado de entradas, despesas, faturas e metas
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl text-zinc-400 hover:text-white hover:bg-white/5 transition"
          >
            <X size={20} />
          </button>
        </div>

        {/* Resumo Rápido */}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
          <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20">
            <span className="text-zinc-400 block mb-0.5 font-medium">Ganhos Previstos</span>
            <span className="text-emerald-400 font-bold text-sm sm:text-base">
              + {formatMoney(totalIncomes)}
            </span>
          </div>
          <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/20">
            <span className="text-zinc-400 block mb-0.5 font-medium">Contas & Cartões</span>
            <span className="text-rose-400 font-bold text-sm sm:text-base">
              - {formatMoney(totalBills)}
            </span>
          </div>
          <div className="col-span-2 sm:col-span-1 p-3 rounded-xl bg-white/5 border border-white/10 flex items-center justify-between sm:block">
            <span className="text-zinc-400 block mb-0.5 font-medium">Lançamentos</span>
            <span className="text-white font-bold text-sm sm:text-base">
              {allMonthEvents.length} item(ns)
            </span>
          </div>
        </div>

        {/* Grid e Timeline */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-5 overflow-hidden flex-1">
          
          {/* Mini Calendário */}
          <div className="md:col-span-5 flex flex-col justify-between bg-zinc-900/40 p-3.5 rounded-2xl border border-white/5">
            <div>
              <div className="flex items-center justify-between mb-3 text-xs text-zinc-400">
                <span className="font-semibold text-zinc-300">Selecione o Dia</span>
                {selectedDay && (
                  <button
                    type="button"
                    onClick={() => setSelectedDay(null)}
                    className="text-emerald-400 hover:underline flex items-center gap-1 text-[11px]"
                  >
                    <Layers size={12} /> Ver Mês Todo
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
                      className={`h-9 rounded-lg flex flex-col items-center justify-center relative transition border text-xs ${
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

          {/* Lista Detalhada */}
          <div className="md:col-span-7 bg-zinc-900/50 border border-white/10 rounded-2xl p-4 flex flex-col justify-between overflow-hidden">
            <div className="flex items-center justify-between border-b border-white/10 pb-3 mb-3">
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-zinc-300 uppercase tracking-wider">
                  {selectedDay ? `Dia ${selectedDay} de ${safeMonths[viewMonth]}` : `Cronograma Completo do Mês`}
                </span>
                <span className="px-2 py-0.5 rounded-full bg-white/10 text-zinc-300 text-[10px] font-bold">
                  {visibleEvents.length}
                </span>
              </div>
              {selectedDay && (
                <button
                  type="button"
                  onClick={() => setSelectedDay(null)}
                  className="text-xs text-emerald-400 hover:underline font-medium"
                >
                  Ver todos os dias
                </button>
              )}
            </div>

            <div className="overflow-y-auto space-y-2.5 flex-1 pr-1 max-h-[360px]">
              {visibleEvents.length === 0 ? (
                <div className="py-16 text-center text-zinc-500 space-y-2">
                  <CheckCircle2 size={32} className="mx-auto text-zinc-600" />
                  <p className="text-xs">
                    {selectedDay
                      ? `Nenhum ganho ou conta agendada para o dia ${selectedDay}.`
                      : `Nenhuma conta ou ganho cadastrado para ${safeMonths[viewMonth]}.`}
                  </p>
                </div>
              ) : (
                visibleEvents.map((item) => {
                  const isInc = item.kind === "income";
                  const isGoal = item.type === "goal";
                  const isDebt = item.type === "card_debt";

                  const cardBg = isInc
                    ? "bg-emerald-500/5 border-emerald-500/20 hover:border-emerald-500/40"
                    : isDebt
                    ? "bg-amber-500/5 border-amber-500/20 hover:border-amber-500/40"
                    : isGoal
                    ? "bg-blue-500/5 border-blue-500/20 hover:border-blue-500/40"
                    : "bg-rose-500/5 border-rose-500/20 hover:border-rose-500/40";

                  const tagColor = isInc
                    ? "text-emerald-400"
                    : isDebt
                    ? "text-amber-400"
                    : isGoal
                    ? "text-blue-400"
                    : "text-rose-400";

                  return (
                    <div
                      key={item.id}
                      className={`p-3 rounded-xl border flex items-center justify-between text-xs transition ${cardBg}`}
                    >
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
                            <span className="line-clamp-1">{item.description}</span>
                          </div>
                          <span className="text-[11px] text-zinc-400">
                            {item.category || "Geral"} {item.status === "paid" ? "• ✅ Pago" : ""}
                          </span>
                        </div>
                      </div>

                      <div className="text-right shrink-0">
                        <span className={`font-bold text-sm block ${tagColor}`}>
                          {isInc ? "+ " : isGoal ? "" : "- "}
                          {formatMoney(item.amount)}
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

            <div className="pt-3 border-t border-white/10 flex items-center justify-between text-xs text-zinc-400">
              <span>{visibleEvents.length} item(ns) listado(s)</span>
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-1.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-white font-medium transition"
              >
                Fechar
              </button>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}
