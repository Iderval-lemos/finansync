const FULL_MONTHS = [
  "Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho",
  "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"
];

const MONTHS_FULL_NAMES = [
  "Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho",
  "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"
];
import React, { useMemo, useState } from "react";
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from "recharts";
import { Edit3, Trash2, SlidersHorizontal, X, Plus } from "lucide-react";
import { BankLogo, CategoryIcon, NiceSelect, YearPicker, CREDIT_CARDS } from "./UiKit";

export default function CardsTab({
  selectedMonth, selectedYear, MONTHS, CATEGORIES, availableYears,
  allTransactions, cardTransactions, cardSummaryByBank, cardFilter, setCardFilter,
  cardForm, setCardForm, cardLimits, onSaveCardLimits, onSaveCardPurchase,
  onPayCardInvoice, onTogglePaid, onEditTx, onDeleteTx, isDark, t, formatMoney
}) {
  const [limitsOpen, setLimitsOpen] = useState(false);
  const [draftLimits, setDraftLimits] = useState(cardLimits || {});
  const [isAddingCard, setIsAddingCard] = useState(false);
  const [newCardName, setNewCardName] = useState("");
  const [customCardsList, setCustomCardsList] = useState([]);

  const next6MonthsProjection = useMemo(() => {
    const base = selectedYear * 12 + selectedMonth;
    return Array.from({ length: 6 }, (_, i) => {
      const mTotal = base + i;
      const y = Math.floor(mTotal / 12);
      const m = mTotal % 12;
      const total = allTransactions
        .filter((tx) => tx.year === y && tx.month === m && tx.kind === "variable")
        .filter((tx) => (tx.paymentMethod || "").startsWith("Cartão:") || (tx.paymentMethod || "").includes("Crédito"))
        .filter((tx) => cardFilter === "all" || (tx.paymentMethod || "").replace("Cartão: ", "") === cardFilter)
        .reduce((s, tx) => s + Number(tx.amount || 0), 0);
      return { name: `${MONTHS[m]}/${String(y).slice(-2)}`, Total: Number(total.toFixed(2)) };
    });
  }, [allTransactions, selectedYear, selectedMonth, cardFilter, MONTHS]);

  const futureCommittedByCard = useMemo(() => {
    const curIdx = selectedYear * 12 + selectedMonth;
    const map = {};
    allTransactions.forEach((tx) => {
      if (tx.kind !== "variable" || tx.status === "Pago") return;
      if (!((tx.paymentMethod || "").startsWith("Cartão:") || (tx.paymentMethod || "").includes("Crédito"))) return;
      if (tx.year * 12 + tx.month < curIdx) return;
      const label = (tx.paymentMethod || "").replace("Cartão: ", "");
      map[label] = (map[label] || 0) + Number(tx.amount || 0);
    });
    return map;
  }, [allTransactions, selectedYear, selectedMonth]);

  const filteredList = cardTransactions.filter(
    (tx) => cardFilter === "all" || (tx.paymentMethod || "").replace("Cartão: ", "") === cardFilter
  );

  return (
    <section className="space-y-4">
      <div className={`border rounded-2xl p-5 flex flex-wrap items-center justify-between gap-3 ${t.card}`}>
        <div>
          <h2 className="text-sm font-semibold">Controle de Cartões ({MONTHS[selectedMonth]}/{selectedYear})</h2>
          <p className={`text-xs ${t.muted}`}>Compras lançadas entram automaticamente em Despesas Variáveis</p>
        </div>
        <div className="flex flex-wrap items-center gap-4">
          <button
            type="button"
            onClick={() => { setDraftLimits(cardLimits || {}); setLimitsOpen(true); }}
            className="w-full h-12 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-black font-bold text-sm shadow-md shadow-emerald-500/20 transition cursor-pointer flex items-center justify-center mt-2"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />Definir Limites
          </button>
          <div className="flex gap-4 text-right tabular-nums">
            <div><span className="text-xs font-semibold">Total Cartões</span><p className={`text-lg font-bold ${t.roseText}`}>{formatMoney(cardTransactions.reduce((s, x) => s + Number(x.amount || 0), 0))}</p></div>
            <div><span className="text-xs font-semibold">A Pagar</span><p className={`text-lg font-bold ${t.amberText}`}>{formatMoney(cardTransactions.filter((x) => x.status !== "Pago").reduce((s, x) => s + Number(x.amount || 0), 0))}</p></div>
          </div>
        </div>
      </div>

      {cardSummaryByBank.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {cardSummaryByBank.map((c) => {
            const limit = Number(cardLimits?.[c.name] || 0);
            const committed = Number(futureCommittedByCard[c.name] || 0);
            const pct = limit > 0 ? Math.min(100, (committed / limit) * 100) : 0;
            return (
              <div key={c.name} onClick={() => setCardFilter(cardFilter === c.name ? "all" : c.name)} className={`cursor-pointer border rounded-2xl p-4 space-y-2 transition-all duration-200 hover:-translate-y-0.5 ${cardFilter === c.name ? "border-emerald-500 ring-1 ring-emerald-500" : ""} ${t.card}`}>
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold flex items-center gap-2"><BankLogo name={c.name} />{c.name}</span>
                  <span className={`text-[11px] ${t.muted}`}>{c.count} compra(s)</span>
                </div>
                <p className="text-lg font-bold tabular-nums">{formatMoney(c.total)}</p>
                {limit > 0 && (
                  <div className="space-y-1">
                    <div className="flex justify-between text-[10px] tabular-nums">
                      <span className={t.muted}>Comprometido (c/ futuras): {formatMoney(committed)}</span>
                      <span className={pct > 90 ? t.roseText : t.muted}>{formatMoney(limit)}</span>
                    </div>
                    <div className={`h-1.5 rounded-full overflow-hidden ${isDark ? "bg-[#1B2420]" : "bg-slate-200"}`}>
                      <div className={`h-full rounded-full ${pct > 95 ? "bg-rose-500" : pct > 75 ? "bg-amber-400" : "bg-emerald-500"}`} style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                )}
                <div className="flex items-center justify-between text-[11px]">
                  <span className={t.muted}>Pend. mês: {formatMoney(c.pending)}</span>
                  {c.pending > 0 && (
                    <button type="button" onClick={(e) => { e.stopPropagation(); onPayCardInvoice(c.name); }} className={`px-2 py-0.5 rounded-lg bg-emerald-500/15 font-medium ${t.emeraldText}`}>Pagar fatura</button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Minigráfico de Projeção das Próximas 6 Faturas */}
      <div className={`border rounded-2xl p-5 ${t.card}`}>
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div>
            <h3 className="text-sm font-semibold">Projeção das Próximas Faturas (6 meses) {cardFilter !== "all" ? `— ${cardFilter}` : ""}</h3>
            <p className={`text-xs ${t.muted}`}>Parcelas já comprometidas a partir de {MONTHS[selectedMonth]}/{selectedYear}</p>
          </div>
          <span className={`text-xs font-bold tabular-nums ${t.amberText}`}>
            6 meses: {formatMoney(next6MonthsProjection.reduce((s, x) => s + x.Total, 0))}
          </span>
        </div>
        <div className="h-44 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={next6MonthsProjection}>
              <CartesianGrid strokeDasharray="3 3" stroke={t.chartGrid} />
              <XAxis dataKey="name" stroke={t.axisStroke} opacity={0.7} fontSize={11} />
              <YAxis stroke={t.axisStroke} opacity={0.7} fontSize={11} />
              <Tooltip contentStyle={{ backgroundColor: t.tooltipBg, borderColor: t.tooltipBorder, borderRadius: "12px", color: t.tooltipText, fontSize: "12px" }} formatter={(v) => formatMoney(v)} />
              <Bar dataKey="Total" fill="#F59E0B" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <form onSubmit={onSaveCardPurchase} className={`border rounded-2xl p-5 space-y-3 h-fit ${t.card}`}>
          <h3 className="text-sm font-semibold">Nova Compra no Cartão</h3>
          <div>
            <label className={`text-sm font-semibold text-zinc-200 block mb-1.5 text-[11px] ${t.muted}`}>Cartão</label>
            <div className="mt-1"><NiceSelect value={cardForm.cardName} onChange={(v) => setCardForm({ ...cardForm, cardName: v })} options={CREDIT_CARDS.map((x) => ({ value: x.name, label: x.name, card: x.name }))} isDark={isDark} t={t} /></div>
          </div>
          <div>
            <label className={`text-sm font-semibold text-zinc-200 block mb-1.5 text-[11px] ${t.muted}`}>O que foi comprado (Descrição)</label>
            <input type="text" placeholder="Ex.: TV, Mercado, Tênis..." value={cardForm.description} onChange={(e) => setCardForm({ ...cardForm, description: e.target.value })} className={`h-11 w-full text-sm px-3.5 rounded-xl border transition focus:outline-none focus:border-emerald-500 ${t.input}`} required />
          </div>
          <div className="grid grid-cols-2 gap-2 ">
            <div>
              <label className="text-xs font-semibold text-zinc-300 block mb-1.5 h-4">Valor (R$)</label>
              <input
                  type="number"
                  step="0.01"
                  placeholder="0,00"
                  value={cardForm.amount}
                  onChange={(e) => setCardForm({ ...cardForm, amount: e.target.value })}
                  style={{ height: "44px", minHeight: "44px", maxHeight: "44px", boxSizing: "border-box" }}
                  className="w-full text-sm font-semibold px-3.5 rounded-xl border border-white/10 bg-black/50 text-white focus:outline-none focus:border-emerald-500 transition"
                  required
                />
            </div>
            <div>
              <label className="text-xs font-semibold text-zinc-300 block mb-1.5 h-4">Tipo do Valor</label>
              <div className="mt-1"><NiceSelect value={cardForm.amountMode} onChange={(v) => setCardForm({ ...cardForm, amountMode: v })} options={[{ value: "total", label: "Valor total (divide)" }, { value: "installment", label: "Valor da parcela" }]} isDark={isDark} t={t} /></div>
            </div>
          </div>
          <div className={`p-3 rounded-xl border space-y-2 ${t.surface}`}>
            <div className="flex items-center justify-between">
              <label className={`text-sm font-semibold text-zinc-200 block mb-1.5 text-[11px]  ${t.muted}`}>Parcelar em quantas vezes?</label>
              <input type="number" min="1" max="24" value={cardForm.installments} onChange={(e) => setCardForm({ ...cardForm, installments: Math.max(1, Math.min(24, Number(e.target.value) || 1)) })} className={`w-16 border rounded-lg px-2 py-1 text-xs text-center tabular-nums ${t.input}`} />
            </div>
            <div className="flex flex-wrap gap-1.5">
              {[1, 2, 3, 6, 10, 12].map((q) => (
                <button key={q} type="button" onClick={() => setCardForm({ ...cardForm, installments: q })} className={`px-2 py-1 rounded-lg border text-[11px] ${Number(cardForm.installments) === q ? t.pillActive : t.pillInactive}`}>{q === 1 ? "À vista" : `${q}x`}</button>
              ))}
            </div>
            {Number(cardForm.amount) > 0 && (
              <p className={`text-[11px] ${t.emeraldText}`}>
                {cardForm.installments}x de {formatMoney(cardForm.amountMode === "total" ? Number(cardForm.amount) / Math.max(1, Number(cardForm.installments)) : Number(cardForm.amount))}/mês
              </p>
            )}
          </div>
          <div className="grid flex gap-2.5 items-end gap-2">
            <div className="flex-[2] min-w-[140px]"><label className={`text-sm font-semibold text-zinc-200 block mb-1.5 text-[11px] ${t.muted}`}>Categoria</label><div className="mt-1"><NiceSelect dropUp value={cardForm.category} onChange={(v) => setCardForm({ ...cardForm, category: v })} options={CATEGORIES.map((x) => ({ value: x, label: x, category: x }))} isDark={isDark} t={t} /></div></div>
            <div className="flex-1 min-w-[80px]"><label className={`text-sm font-semibold text-zinc-200 block mb-1.5 text-[11px] ${t.muted}`}>1ª Fatura</label><div className="mt-1"><NiceSelect dropUp value={cardForm.startMonth} onChange={(v) => setCardForm({ ...cardForm, startMonth: Number(v) })} options={FULL_MONTHS.map((m, i) => ({ value: i, label: m }))} isDark={isDark} t={t} /></div></div>
            <div className="flex-1 min-w-[80px]"><label className={`text-sm font-semibold text-zinc-200 block mb-1.5 text-[11px] ${t.muted}`}>Ano</label><div className="mt-1"><YearPicker dropUp value={cardForm.startYear} onChange={(v) => setCardForm({ ...cardForm, startYear: Number(v) })} isDark={isDark} t={t} /></div></div>
          </div>
          <button
              type="submit"
              style={{ backgroundColor: "#10b981", color: "#000000" }}
              className="w-full h-12 rounded-xl font-bold text-sm shadow-md shadow-emerald-500/20 hover:opacity-90 transition cursor-pointer flex items-center justify-center text-center mt-3"
            >
              <span>Lançar no Cartão</span>
            </button>
        </form>

        <div className={`lg:col-span-2 border rounded-2xl overflow-hidden ${t.card}`}>
          <div className={`p-4 flex items-center justify-between border-b ${t.divider}`}>
            <h3 className="text-sm font-semibold">Compras & Parcelamentos {cardFilter !== "all" ? `(${cardFilter})` : ""}</h3>
            {cardFilter !== "all" && <button onClick={() => setCardFilter("all")} className={`text-xs ${t.emeraldText}`}>Mostrar todos</button>}
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className={`border-b text-[11px] uppercase ${t.divider} ${t.muted}`}>
                  <th className="py-3 px-4">Cartão / Compra</th><th className="py-3 px-3">Parcela</th><th className="py-3 px-3">Status</th><th className="py-3 px-4 text-right">Valor</th><th className="py-3 px-4 text-right">Ações</th>
                </tr>
              </thead>
              <tbody className={`divide-y ${t.divider}`}>
                {filteredList.length === 0 ? (
                  <tr><td colSpan={5} className={`py-10 text-center ${t.faint}`}>Nenhuma compra no cartão em {MONTHS[selectedMonth]}/{selectedYear}.</td></tr>
                ) : filteredList.map((tx) => (
                  <tr key={tx.id}>
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2.5">
                        <BankLogo name={tx.paymentMethod} />
                        <div>
                          <p className="font-medium">{tx.description}</p>
                          <p className={`text-[11px] flex items-center gap-1.5 mt-0.5 ${t.muted}`}>
                            {(tx.paymentMethod || "").replace("Cartão: ", "")} • <CategoryIcon name={tx.category} />{tx.category}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-3 font-medium">{tx.installmentLabel || "À vista"}</td>
                    <td className="py-3 px-3">
                      <button onClick={() => onTogglePaid(tx)} className={`px-2.5 py-1 rounded-full text-[11px] font-medium ${tx.status === "Pago" ? `bg-emerald-500/15 ${t.emeraldText}` : `bg-amber-500/15 ${t.amberText}`}`}>{tx.status}</button>
                    </td>
                    <td className="py-3 px-4 text-right font-semibold tabular-nums">{formatMoney(tx.amount)}</td>
                    <td className="py-3 px-4 text-right">
                      <button onClick={() => onEditTx(tx)} className={`p-1.5 ${t.muted}`}><Edit3 className="w-3.5 h-3.5" /></button>
                      <button onClick={() => onDeleteTx(tx)} className={`p-1.5 ${t.roseText}`}><Trash2 className="w-3.5 h-3.5" /></button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {limitsOpen && (
        <div className="no-print fixed inset-0 z-[80] bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <form onSubmit={(e) => { e.preventDefault(); onSaveCardLimits(draftLimits); setLimitsOpen(false); }} className={`w-full max-w-md border rounded-2xl p-5 space-y-4 max-h-[85vh] overflow-y-auto animate-dropDown ${t.card}`}>
            <div className="w-full max-w-[370px] rounded-2xl border border-white/10 bg-zinc-950 p-5 space-y-3.5 shadow-2xl text-white">
              <h3 className="text-sm font-bold">Limites dos Cartões de Crédito</h3>
              <button type="button" onClick={() => setLimitsOpen(false)} className={t.muted}><X className="w-4 h-4" /></button>
            </div>
            <div className="space-y-2.5">
              {CREDIT_CARDS.map((c) => (
                <div key={c.name} className="flex items-center justify-between gap-3">
                  <span className="text-xs font-medium flex items-center gap-2"><BankLogo name={c.name} />{c.name}</span>
                  <input
                    type="number" step="10" min="0" placeholder="Sem limite"
                    value={draftLimits[c.name] || ""}
                    onChange={(e) => setDraftLimits((p) => ({ ...p, [c.name]: e.target.value ? Number(e.target.value) : 0 }))}
                    className={`h-11 w-full text-sm px-3.5 rounded-xl border transition focus:outline-none focus:border-emerald-500 ${t.input}`}
                  />
                </div>
              ))}
            </div>
            
        {/* Cartões adicionados pelo usuário */}
        {customCardsList.map((cName) => (
          <div key={cName} className="flex items-center gap-3 w-full py-1">
            <div className="w-36 shrink-0 flex items-center gap-2 overflow-hidden">
              <div className="w-6 h-6 rounded-lg bg-emerald-500/20 border border-emerald-500/40 text-emerald-400 font-bold text-[10px] flex items-center justify-center shrink-0">
                {cName.slice(0, 2).toUpperCase()}
              </div>
              <span className="text-xs font-semibold text-zinc-200 truncate">{cName}</span>
            </div>
            <div className="flex-1">
              <input
                type="number"
                placeholder="Sem limite"
                value={draftLimits[cName] || ""}
                onChange={(e) => setDraftLimits((p) => ({ ...p, [cName]: Number(e.target.value) || 0 }))}
                className="h-10 w-full text-xs font-medium px-3 rounded-xl border border-white/10 bg-zinc-900/90 text-white focus:outline-none focus:border-emerald-500 transition"
              />
            </div>
          </div>
        ))}

        {/* Botão verde para cadastrar novo cartão */}
        <div className="pt-2 pb-2">
          {!isAddingCard ? (
            <button
              type="button"
              onClick={() => setIsAddingCard(true)}
              className="w-full py-2.5 px-3 rounded-xl border border-emerald-500/40 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 font-semibold text-xs transition flex items-center justify-center gap-1.5 cursor-pointer"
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
                  className="h-9 flex-1 px-3 text-xs rounded-xl border border-white/10 bg-zinc-900 text-white focus:border-emerald-500 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => {
                    const trimmed = newCardName.trim();
                    if (trimmed && !customCardsList.includes(trimmed)) {
                      setCustomCardsList((p) => [...p, trimmed]);
                      setDraftLimits((p) => ({ ...p, [trimmed]: 0 }));
                    }
                    setNewCardName("");
                    setIsAddingCard(false);
                  }}
                  className="h-9 px-3.5 bg-emerald-500 hover:bg-emerald-400 text-black font-bold text-xs rounded-xl transition cursor-pointer"
                >
                  Adicionar
                </button>
                <button
                  type="button"
                  onClick={() => { setIsAddingCard(false); setNewCardName(""); }}
                  className="h-9 px-2 text-zinc-400 hover:text-white text-xs cursor-pointer"
                >
                  Cancelar
                </button>
              </div>
            </div>
          )}
        </div>
<button type="submit" className="w-full py-2.5 rounded-xl bg-emerald-500 text-[#0F1412] font-bold text-xs">Salvar Limites na Nuvem</button>
          </form>
        </div>
      )}
    </section>
  );
}
