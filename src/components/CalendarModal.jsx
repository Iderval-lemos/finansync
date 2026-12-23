import React, { useState } from "react";
import { X, Calendar as CalIcon, AlertCircle, Target, CreditCard, CheckCircle2, Clock } from "lucide-react";

export function CalendarModal({
  open,
  onClose,
  selectedMonth,
  selectedYear,
  transactions = [],
  planning = [],
  MONTHS = [],
  t = {},
  formatMoney = (v) => `R$ ${Number(v || 0).toFixed(2)}`
}) {
  const [activeDay, setActiveDay] = useState(new Date().getDate());

  if (!open) return null;

  const daysInMonth = new Date(selectedYear, selectedMonth + 1, 0).getDate();
  const firstDayOfWeek = new Date(selectedYear, selectedMonth, 1).getDay();

  // Filtrar despesas e contas a pagar do mês selecionado
  const monthTxs = transactions.filter(
    (tx) => tx.year === selectedYear && tx.month === selectedMonth
  );

  // Mapear eventos por dia
  const eventsByDay = {};
  for (let d = 1; d <= daysInMonth; d++) {
    eventsByDay[d] = { bills: [], debts: [], goals: [] };
  }

  monthTxs.forEach((tx) => {
    const day = Math.min(Math.max(1, Number(tx.dueDay) || 10), daysInMonth);
    const isDebtOrCard =
      tx.category?.toLowerCase().includes("dívida") ||
      tx.category?.toLowerCase().includes("divida") ||
      tx.category?.toLowerCase().includes("cartão") ||
      tx.category?.toLowerCase().includes("cartao") ||
      tx.paymentMethod?.toLowerCase().includes("cartão");

    if (tx.kind === "expense") {
      if (isDebtOrCard) {
        eventsByDay[day]?.debts.push(tx);
      } else {
        eventsByDay[day]?.bills.push(tx);
      }
    }
  });

  // Metas do planejamento programadas para o mês
  planning.forEach((p) => {
    // Se a meta tiver um dia ou prazo definido
    let pDay = 15;
    if (p.deadline) {
      const d = new Date(p.deadline);
      if (!isNaN(d.getTime())) pDay = Math.min(Math.max(1, d.getDate()), daysInMonth);
    } else if (p.targetDay) {
      pDay = Math.min(Math.max(1, Number(p.targetDay)), daysInMonth);
    }
    eventsByDay[pDay]?.goals.push(p);
  });

  const selectedDayData = eventsByDay[activeDay] || { bills: [], debts: [], goals: [] };
  const totalEventsToday =
    selectedDayData.bills.length + selectedDayData.debts.length + selectedDayData.goals.length;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-in fade-in">
      <div className="w-full max-w-3xl rounded-2xl border border-white/10 bg-zinc-950 p-6 shadow-2xl space-y-6 text-white max-h-[92vh] flex flex-col">
        {/* Cabeçalho */}
        <div className="flex items-center justify-between border-b border-white/10 pb-4">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400">
              <CalIcon size={22} />
            </div>
            <div>
              <h2 className="text-lg font-bold">
                Calendário Financeiro — {MONTHS[selectedMonth]} {selectedYear}
              </h2>
              <p className="text-xs text-zinc-400">
                Sincronizado com contas a vencer, metas e dívidas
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

        {/* Legenda dos Marcadores */}
        <div className="flex flex-wrap items-center gap-4 text-xs bg-white/5 p-3 rounded-xl border border-white/5">
          <span className="flex items-center gap-1.5 text-rose-400 font-medium">
            <span className="w-2.5 h-2.5 rounded-full bg-rose-500 shadow-sm shadow-rose-500/50" />
            Contas a Vencer
          </span>
          <span className="flex items-center gap-1.5 text-amber-400 font-medium">
            <span className="w-2.5 h-2.5 rounded-full bg-amber-500 shadow-sm shadow-amber-500/50" />
            Cartões & Dívidas
          </span>
          <span className="flex items-center gap-1.5 text-emerald-400 font-medium">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 shadow-sm shadow-emerald-500/50" />
            Metas & Planejamento
          </span>
        </div>

        {/* Conteúdo Principal: Grade e Detalhes */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 overflow-y-auto pr-1">
          {/* Grade do Calendário */}
          <div className="md:col-span-7 select-none">
            <div className="grid grid-cols-7 gap-1 text-center text-xs font-semibold text-zinc-500 mb-2">
              <span>Dom</span><span>Seg</span><span>Ter</span><span>Qua</span><span>Qui</span><span>Sex</span><span>Sáb</span>
            </div>
            <div className="grid grid-cols-7 gap-1.5">
              {Array.from({ length: firstDayOfWeek }).map((_, i) => (
                <div key={"empty-" + i} className="h-11 rounded-xl bg-transparent" />
              ))}
              {Array.from({ length: daysInMonth }).map((_, i) => {
                const day = i + 1;
                const isSelected = day === activeDay;
                const data = eventsByDay[day];
                const hasBills = data.bills.length > 0;
                const hasDebts = data.debts.length > 0;
                const hasGoals = data.goals.length > 0;

                return (
                  <button
                    key={day}
                    type="button"
                    onClick={() => setActiveDay(day)}
                    className={`h-11 rounded-xl flex flex-col items-center justify-center relative transition border ${
                      isSelected
                        ? "bg-emerald-500 text-black font-bold border-emerald-400 shadow-lg shadow-emerald-500/25"
                        : "bg-zinc-900/80 hover:bg-zinc-800/90 text-zinc-300 border-white/5"
                    }`}
                  >
                    <span className="text-xs">{day}</span>
                    <div className="flex items-center gap-0.5 mt-0.5">
                      {hasBills && (
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            isSelected ? "bg-rose-950" : "bg-rose-500"
                          }`}
                        />
                      )}
                      {hasDebts && (
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            isSelected ? "bg-amber-950" : "bg-amber-500"
                          }`}
                        />
                      )}
                      {hasGoals && (
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            isSelected ? "bg-emerald-950" : "bg-emerald-400"
                          }`}
                        />
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Coluna de Detalhes do Dia Selecionado */}
          <div className="md:col-span-5 bg-zinc-900/60 border border-white/10 rounded-2xl p-4 flex flex-col justify-between">
            <div className="space-y-4">
              <div className="flex items-center justify-between border-b border-white/10 pb-3">
                <span className="text-xs font-semibold text-zinc-400 uppercase tracking-wider">
                  Vencimentos do Dia
                </span>
                <span className="px-2.5 py-1 rounded-lg bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-xs font-bold">
                  Dia {activeDay} de {MONTHS[selectedMonth]}
                </span>
              </div>

              {totalEventsToday === 0 ? (
                <div className="py-12 text-center text-zinc-500 space-y-2">
                  <CheckCircle2 size={28} className="mx-auto text-zinc-600" />
                  <p className="text-xs">Nenhum vencimento ou meta neste dia.</p>
                </div>
              ) : (
                <div className="space-y-2.5 max-h-[300px] overflow-y-auto pr-1">
                  {/* Contas a Vencer */}
                  {selectedDayData.bills.map((b) => (
                    <div
                      key={b.id}
                      className="p-2.5 rounded-xl border border-rose-500/20 bg-rose-500/5 flex items-center justify-between text-xs"
                    >
                      <div className="flex items-center gap-2">
                        <AlertCircle size={15} className="text-rose-400 shrink-0" />
                        <div>
                          <p className="font-semibold text-rose-200 line-clamp-1">{b.description}</p>
                          <span className="text-[10px] text-zinc-400">
                            {b.status === "paid" ? "✅ Pago" : "Pendente"} • {b.category}
                          </span>
                        </div>
                      </div>
                      <span className="font-bold text-rose-300 shrink-0">
                        {formatMoney(b.amount)}
                      </span>
                    </div>
                  ))}

                  {/* Dívidas / Cartões */}
                  {selectedDayData.debts.map((d) => (
                    <div
                      key={d.id}
                      className="p-2.5 rounded-xl border border-amber-500/20 bg-amber-500/5 flex items-center justify-between text-xs"
                    >
                      <div className="flex items-center gap-2">
                        <CreditCard size={15} className="text-amber-400 shrink-0" />
                        <div>
                          <p className="font-semibold text-amber-200 line-clamp-1">{d.description}</p>
                          <span className="text-[10px] text-zinc-400">
                            {d.status === "paid" ? "✅ Pago" : "Vencimento fatura / parcela"}
                          </span>
                        </div>
                      </div>
                      <span className="font-bold text-amber-300 shrink-0">
                        {formatMoney(d.amount)}
                      </span>
                    </div>
                  ))}

                  {/* Metas */}
                  {selectedDayData.goals.map((g, idx) => (
                    <div
                      key={g.id || idx}
                      className="p-2.5 rounded-xl border border-emerald-500/20 bg-emerald-500/5 flex items-center justify-between text-xs"
                    >
                      <div className="flex items-center gap-2">
                        <Target size={15} className="text-emerald-400 shrink-0" />
                        <div>
                          <p className="font-semibold text-emerald-200 line-clamp-1">
                            {g.title || g.description || "Meta Financeira"}
                          </p>
                          <span className="text-[10px] text-zinc-400">Meta programada</span>
                        </div>
                      </div>
                      <span className="font-bold text-emerald-300 shrink-0">
                        {formatMoney(g.targetAmount || g.amount || 0)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="pt-3 border-t border-white/10 flex items-center justify-between text-xs text-zinc-400">
              <span className="flex items-center gap-1">
                <Clock size={13} /> {totalEventsToday} item(ns) no dia
              </span>
              <button
                type="button"
                onClick={onClose}
                className="px-3 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-white font-medium transition"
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
