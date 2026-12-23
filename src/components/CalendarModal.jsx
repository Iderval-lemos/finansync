import React, { useMemo, useState } from "react";
import { CalendarDays, ChevronLeft, ChevronRight, Plus, X } from "lucide-react";

const WEEKDAYS = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];

export function CalendarModal({
  open,
  onClose,
  transactions,
  selectedMonth,
  selectedYear,
  onTogglePaid,
  onNewForDay,
  isDark,
  t,
  MONTHS,
  formatMoney
}) {
  const today = new Date();
  const [viewMonth, setViewMonth] = useState(selectedMonth);
  const [viewYear, setViewYear] = useState(selectedYear);
  const [pickedDay, setPickedDay] = useState(today.getDate());

  const monthItems = useMemo(
    () => transactions.filter((tx) => tx.year === viewYear && tx.month === viewMonth),
    [transactions, viewYear, viewMonth]
  );

  const byDay = useMemo(() => {
    const map = {};
    monthItems.forEach((tx) => {
      const d = Number(tx.dueDay) || 1;
      if (!map[d]) map[d] = [];
      map[d].push(tx);
    });
    return map;
  }, [monthItems]);

  if (!open) return null;

  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
  const firstDay = new Date(viewYear, viewMonth, 1).getDay();
  const blanks = Array.from({ length: firstDay }, (_, i) => i);
  const days = Array.from({ length: daysInMonth }, (_, i) => i + 1);

  const stepMonth = (delta) => {
    const total = viewYear * 12 + viewMonth + delta;
    setViewYear(Math.floor(total / 12));
    setViewMonth(((total % 12) + 12) % 12);
    setPickedDay(1);
  };

  const dayList = byDay[pickedDay] || [];

  return (
    <div onClick={onClose} className="no-print fixed inset-0 z-[85] bg-black/65 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div onClick={(e) => e.stopPropagation()} className={`w-full sm:max-w-lg border rounded-t-3xl sm:rounded-2xl p-5 space-y-4 max-h-[90vh] overflow-y-auto animate-dropDown ${t.card}`}>
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold flex items-center gap-2">
            <CalendarDays className={`w-4 h-4 ${t.emeraldText}`} />
            Calendário Financeiro
          </h3>
          <button type="button" onClick={onClose} className={t.muted}><X className="w-5 h-5" /></button>
        </div>

        <div className="flex items-center justify-between">
          <button type="button" onClick={() => stepMonth(-1)} className={`p-1.5 rounded-xl border ${t.surface}`}><ChevronLeft className="w-4 h-4" /></button>
          <span className="text-sm font-bold">{MONTHS[viewMonth]} / {viewYear}</span>
          <button type="button" onClick={() => stepMonth(1)} className={`p-1.5 rounded-xl border ${t.surface}`}><ChevronRight className="w-4 h-4" /></button>
        </div>

        <div className="grid grid-cols-7 gap-1 text-center">
          {WEEKDAYS.map((w) => (
            <div key={w} className={`text-[11px] font-semibold py-1 ${t.muted}`}>{w}</div>
          ))}
          {blanks.map((b) => <div key={`b-${b}`} />)}
          {days.map((d) => {
            const list = byDay[d] || [];
            const isToday = d === today.getDate() && viewMonth === today.getMonth() && viewYear === today.getFullYear();
            const isPicked = d === pickedDay;
            const hasOverdue = list.some((x) => x.kind !== "income" && x.status === "Atrasado");
            const hasPending = list.some((x) => x.kind !== "income" && x.status === "Pendente");
            const hasIncome = list.some((x) => x.kind === "income");
            const hasPaid = list.some((x) => x.kind !== "income" && x.status === "Pago");

            return (
              <button
                key={d}
                type="button"
                onClick={() => setPickedDay(d)}
                className={`h-11 rounded-xl border flex flex-col items-center justify-center gap-0.5 text-xs transition ${
                  isPicked
                    ? "bg-emerald-500 text-[#0F1412] border-emerald-500 font-bold shadow-sm"
                    : isToday
                      ? `border-emerald-500/60 font-semibold ${t.surface}`
                      : `${t.surface} hover:border-emerald-500/40`
                }`}
              >
                <span className="tabular-nums leading-none">{d}</span>
                {list.length > 0 && (
                  <span className="flex gap-0.5">
                    {hasOverdue && <span className={`w-1.5 h-1.5 rounded-full ${isPicked ? "bg-[#0F1412]" : "bg-rose-500"}`} />}
                    {hasPending && <span className={`w-1.5 h-1.5 rounded-full ${isPicked ? "bg-[#0F1412]" : "bg-amber-400"}`} />}
                    {(hasIncome || hasPaid) && <span className={`w-1.5 h-1.5 rounded-full ${isPicked ? "bg-[#0F1412]" : "bg-emerald-400"}`} />}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <div className={`border-t pt-3 space-y-2.5 ${t.divider}`}>
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold">Dia {pickedDay} de {MONTHS[viewMonth]}/{viewYear}</span>
            <button
              type="button"
              onClick={() => onNewForDay(pickedDay, viewMonth, viewYear)}
              className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-500 text-[#0F1412] text-xs font-bold"
            >
              <Plus className="w-3.5 h-3.5" />Lançar neste dia
            </button>
          </div>
          {dayList.length === 0 ? (
            <p className={`text-xs py-2 ${t.faint}`}>Nenhuma conta ou ganho marcado para o dia {pickedDay}.</p>
          ) : (
            <div className="space-y-2 max-h-40 overflow-y-auto">
              {dayList.map((tx) => (
                <div key={tx.id} className={`p-2.5 rounded-xl border text-xs flex items-center justify-between gap-2 ${t.surface}`}>
                  <div className="min-w-0">
                    <p className="font-medium truncate">{tx.description}</p>
                    <p className={`text-[11px] ${t.muted}`}>{tx.kind === "income" ? "Ganho" : tx.kind === "fixed" ? "Fixa" : "Variável"} • {tx.status}</p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className={`font-semibold tabular-nums ${tx.kind === "income" ? t.emeraldText : ""}`}>{formatMoney(tx.amount)}</span>
                    {tx.kind !== "income" && (
                      <button type="button" onClick={() => onTogglePaid(tx)} className={`px-2 py-0.5 rounded-lg text-[11px] font-medium ${tx.status === "Pago" ? `bg-emerald-500/15 ${t.emeraldText}` : `bg-amber-500/15 ${t.amberText}`}`}>
                        {tx.status === "Pago" ? "Pago" : "Pagar"}
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
