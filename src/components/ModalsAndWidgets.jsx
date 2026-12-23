import React, { useEffect, useState } from "react";
import { AlertTriangle, Calendar, SlidersHorizontal, X } from "lucide-react";
import { CategoryIcon } from "./UiKit";

export function AnnualSummaryCard({ year, summary, t, formatMoney }) {
  const rate = summary.incomePlanned > 0 ? ((summary.balanceProjected / summary.incomePlanned) * 100).toFixed(1) : "0.0";
  return (
    <div className={`border rounded-2xl p-5 space-y-3 ${t.card}`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-semibold flex items-center gap-2">
          <Calendar className={`w-4 h-4 ${t.emeraldText}`} />
          Resumo Anual Consolidado ({year})
        </h3>
        <span className={`text-xs font-semibold tabular-nums ${t.skyText}`}>Economia no ano: {rate}%</span>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className={`p-3.5 rounded-xl border ${t.surface}`}>
          <span className="text-sm font-semibold">Ganhos no Ano</span>
          <p className={`text-lg font-bold tabular-nums mt-0.5 ${t.emeraldText}`}>{formatMoney(summary.incomePlanned)}</p>
          <span className={`text-xs ${t.muted}`}>Recebido: {formatMoney(summary.incomeRealized)}</span>
        </div>
        <div className={`p-3.5 rounded-xl border ${t.surface}`}>
          <span className="text-sm font-semibold">Gastos no Ano</span>
          <p className={`text-lg font-bold tabular-nums mt-0.5 ${t.roseText}`}>{formatMoney(summary.totalExpensesPlanned)}</p>
          <span className={`text-xs ${t.muted}`}>Fixas: {formatMoney(summary.fixedPlanned)} • Var.: {formatMoney(summary.variablePlanned)}</span>
        </div>
        <div className={`p-3.5 rounded-xl border ${t.surface}`}>
          <span className="text-sm font-semibold">Saldo do Ano</span>
          <p className={`text-lg font-bold tabular-nums mt-0.5 ${summary.balanceProjected >= 0 ? t.emeraldText : t.roseText}`}>{formatMoney(summary.balanceProjected)}</p>
          <span className={`text-xs ${t.muted}`}>Já realizado: {formatMoney(summary.balanceRealized)}</span>
        </div>
      </div>
    </div>
  );
}

export function CategoryLimitsModal({ open, onClose, categories, budgets, onSave, t }) {
  const [draft, setDraft] = useState({});
  useEffect(() => {
    if (open) setDraft(budgets || {});
  }, [open, budgets]);

  if (!open) return null;

  return (
    <div className="no-print fixed inset-0 z-[80] bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          onSave(draft);
          onClose();
        }}
        className={`w-full max-w-md border rounded-2xl p-5 space-y-4 max-h-[85vh] overflow-y-auto animate-dropDown ${t.card}`}
      >
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold flex items-center gap-2">
            <SlidersHorizontal className={`w-4 h-4 ${t.emeraldText}`} />
            Editar Limites por Categoria
          </h3>
          <button type="button" onClick={onClose} className={t.muted}><X className="w-4 h-4" /></button>
        </div>
        <div className="space-y-2.5">
          {categories.map((cat) => (
            <div key={cat} className="flex items-center justify-between gap-3">
              <span className="text-xs font-medium flex items-center gap-2"><CategoryIcon name={cat} />{cat}</span>
              <input
                type="number" step="10" min="0" placeholder="0"
                value={draft[cat] ?? ""}
                onChange={(e) => setDraft((p) => ({ ...p, [cat]: e.target.value ? Number(e.target.value) : 0 }))}
                className={`w-32 border rounded-xl px-3 py-1.5 text-xs text-right tabular-nums ${t.input}`}
              />
            </div>
          ))}
        </div>
        <button type="submit" className="w-full py-2.5 rounded-xl bg-emerald-500 text-[#0F1412] font-bold text-xs">
          Salvar Limites na Nuvem
        </button>
      </form>
    </div>
  );
}

export function SeriesDeleteModal({ target, futureCount, monthLabel, onClose, onDeleteOne, onDeleteSeries, t }) {
  if (!target) return null;
  return (
    <div className="no-print fixed inset-0 z-[85] bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
      <div className={`w-full max-w-sm border border-rose-500/30 rounded-2xl p-5 space-y-4 animate-dropDown ${t.card}`}>
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-rose-500/15 text-rose-400"><AlertTriangle className="w-5 h-5" /></div>
          <h3 className="text-sm font-bold">Excluir "{target.description}"</h3>
        </div>
        <p className={`text-xs ${t.muted}`}>
          Este lançamento se repete em outros meses ({futureCount} mês(es) a partir de {monthLabel}). O que deseja fazer?
        </p>
        <div className="space-y-2">
          <button type="button" onClick={onDeleteOne} className={`w-full py-2.5 rounded-xl border text-xs font-semibold ${t.surface}`}>
            Excluir só {monthLabel}
          </button>
          <button type="button" onClick={onDeleteSeries} className="w-full py-2.5 rounded-xl bg-rose-500 hover:bg-rose-400 text-white text-xs font-bold">
            Excluir este e os próximos ({futureCount} lançamentos)
          </button>
          <button type="button" onClick={onClose} className={`w-full py-2 text-xs ${t.muted}`}>Cancelar</button>
        </div>
      </div>
    </div>
  );
}
