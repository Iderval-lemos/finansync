import React, { useState, useMemo } from "react";
import { 
  CreditCard, Plus, Trash2, Edit3, CheckCircle2, AlertCircle, 
  TrendingUp, Wallet, ArrowUpRight, ArrowDownRight, X, Sparkles 
} from "lucide-react";

const FULL_MONTHS = [
  "Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho",
  "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"
];

const DEFAULT_BANKS = [
  "Nubank", "Caixa", "Santander Way", "Itaú", "Bradesco", 
  "Banco do Brasil", "Inter", "C6 Bank", "Mercado Pago", "PicPay", "XP", "Outro Cartão"
];

export default function CardsTab({
  selectedMonth,
  selectedYear,
  MONTHS,
  CATEGORIES,
  availableYears,
  allTransactions = [],
  cardTransactions = [],
  cardSummaryByBank = {},
  cardFilter,
  setCardFilter,
  cardForm,
  setCardForm,
  cardLimits = {},
  onSaveCardLimits,
  onSaveCardPurchase,
  onPayCardInvoice,
  onTogglePaid,
  onEditTx,
  onDeleteTx,
  isDark,
  t,
  formatMoney
}) {
  const [limitsOpen, setLimitsOpen] = useState(false);
  const [draftLimits, setDraftLimits] = useState(() => ({ ...cardLimits }));
  const [isAddingCard, setIsAddingCard] = useState(false);
  const [newCardName, setNewCardName] = useState("");
  const [customCardsList, setCustomCardsList] = useState([]);

  // Bancos unificados (padrão + customizados pelo usuário)
  const allBanksList = useMemo(() => {
    const set = new Set([...DEFAULT_BANKS, ...Object.keys(cardLimits || {}), ...customCardsList]);
    return Array.from(set);
  }, [cardLimits, customCardsList]);

  return (
    <div className="space-y-6 animate-in fade-in pb-12">
      {/* Cabeçalho e Resumo de Cartões */}
      <div className={`border rounded-2xl p-5 sm:p-6 space-y-4 ${t.card}`}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <CreditCard className="text-emerald-400" size={20} />
              Contre de Cartões ({FULL_MONTHS[selectedMonth]?.slice(0,3).toUpperCase()}/{selectedYear})
            </h3>
            <p className="text-xs text-zinc-400">Compras lançadas entram automaticamente em Despesas Variáveis</p>
          </div>
          <button
            type="button"
            onClick={() => { setDraftLimits({ ...cardLimits }); setLimitsOpen(true); }}
            className="px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-black font-bold text-xs transition flex items-center justify-center gap-2 cursor-pointer shadow-md shadow-emerald-500/20"
          >
            <CreditCard size={15} />
            <span>Definir Limites</span>
          </button>
        </div>
      </div>

      {/* Grid Principal: Formulário à Esquerda e Listagem / Projeção à Direita */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Formulário de Nova Compra */}
        <div className={`border rounded-2xl p-5 space-y-4 ${t.card} lg:col-span-1 h-fit`}>
          <h4 className="text-sm font-bold text-white border-b border-white/10 pb-3">Nova Compra no Cartão</h4>
          
          <form onSubmit={(e) => { e.preventDefault(); onSaveCardPurchase(cardForm); }} className="space-y-4">
            <div>
              <label className="text-xs font-semibold text-zinc-300 block mb-1.5 h-4">Cartão</label>
              <select
                value={cardForm.bank || allBanksList[0]}
                onChange={(e) => setCardForm({ ...cardForm, bank: e.target.value })}
                style={{ height: "44px", minHeight: "44px" }}
                className="w-full text-sm font-medium px-3.5 rounded-xl border border-white/10 bg-black/50 text-white focus:outline-none focus:border-emerald-500 transition cursor-pointer box-border"
              >
                {allBanksList.map((b) => (
                  <option key={b} value={b} className="bg-zinc-950 text-white">{b}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-xs font-semibold text-zinc-300 block mb-1.5 h-4">O que foi comprado (Descrição)</label>
              <input
                type="text"
                placeholder="Ex.: TV, Mercado, Tênis..."
                value={cardForm.description || ""}
                onChange={(e) => setCardForm({ ...cardForm, description: e.target.value })}
                style={{ height: "44px", minHeight: "44px" }}
                className="w-full text-sm font-medium px-3.5 rounded-xl border border-white/10 bg-black/50 text-white focus:outline-none focus:border-emerald-500 transition box-border"
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-semibold text-zinc-300 block mb-1.5 h-4">Valor (R$)</label>
                <input
                  type="number"
                  step="0.01"
                  placeholder="0,00"
                  value={cardForm.amount || ""}
                  onChange={(e) => setCardForm({ ...cardForm, amount: e.target.value })}
                  style={{ height: "44px", minHeight: "44px" }}
                  className="w-full text-sm font-semibold px-3.5 rounded-xl border border-white/10 bg-black/50 text-white focus:outline-none focus:border-emerald-500 transition box-border"
                  required
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-zinc-300 block mb-1.5 h-4">Tipo do Valor</label>
                <select
                  value={cardForm.type || "total"}
                  onChange={(e) => setCardForm({ ...cardForm, type: e.target.value })}
                  style={{ height: "44px", minHeight: "44px" }}
                  className="w-full text-sm font-medium px-3.5 rounded-xl border border-white/10 bg-black/50 text-white focus:outline-none focus:border-emerald-500 transition cursor-pointer box-border flex items-center justify-between"
                >
                  <option value="total" className="bg-zinc-950 text-white">Valor total (divide)</option>
                  <option value="installment" className="bg-zinc-950 text-white">Valor da parcela</option>
                </select>
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold text-zinc-300 block mb-1.5 h-4">Parcelas</label>
              <input
                type="number"
                min="1"
                max="48"
                value={cardForm.installments || 1}
                onChange={(e) => setCardForm({ ...cardForm, installments: Number(e.target.value) || 1 })}
                style={{ height: "44px", minHeight: "44px" }}
                className="w-full text-sm font-semibold px-3.5 rounded-xl border border-white/10 bg-black/50 text-white focus:outline-none focus:border-emerald-500 transition box-border"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-zinc-300 block mb-1.5 h-4">Categoria</label>
              <select
                value={cardForm.category || CATEGORIES[0]}
                onChange={(e) => setCardForm({ ...cardForm, category: e.target.value })}
                style={{ height: "44px", minHeight: "44px" }}
                className="w-full text-sm font-medium px-3.5 rounded-xl border border-white/10 bg-black/50 text-white focus:outline-none focus:border-emerald-500 transition cursor-pointer box-border"
              >
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat} className="bg-zinc-950 text-white">{cat}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-xs font-semibold text-zinc-300 block mb-1.5 h-4">1ª Fatura</label>
              <select
                value={cardForm.startMonth ?? selectedMonth}
                onChange={(e) => setCardForm({ ...cardForm, startMonth: Number(e.target.value) })}
                style={{ height: "44px", minHeight: "44px" }}
                className="w-full text-sm font-medium px-3.5 rounded-xl border border-white/10 bg-black/50 text-white focus:outline-none focus:border-emerald-500 transition cursor-pointer box-border"
              >
                {FULL_MONTHS.map((mName, mIdx) => (
                  <option key={mName} value={mIdx} className="bg-zinc-950 text-white">{mName}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-xs font-semibold text-zinc-300 block mb-1.5 h-4">Ano</label>
              <select
                value={cardForm.startYear || selectedYear}
                onChange={(e) => setCardForm({ ...cardForm, startYear: Number(e.target.value) })}
                style={{ height: "44px", minHeight: "44px" }}
                className="w-full text-sm font-medium px-3.5 rounded-xl border border-white/10 bg-black/50 text-white focus:outline-none focus:border-emerald-500 transition cursor-pointer box-border"
              >
                {availableYears.map((yr) => (
                  <option key={yr} value={yr} className="bg-zinc-950 text-white">{yr}</option>
                ))}
              </select>
            </div>

            <button
              type="submit"
              style={{ backgroundColor: "#10b981", color: "#000000" }}
              className="w-full h-12 rounded-xl font-bold text-sm shadow-md shadow-emerald-500/20 hover:opacity-90 transition cursor-pointer flex items-center justify-center text-center mt-3"
            >
              <span>Lançar no Cartão</span>
            </button>
          </form>
        </div>

        {/* Lado Direito: Listagem e Faturas */}
        <div className="lg:col-span-2 space-y-6">
          <div className={`border rounded-2xl p-5 ${t.card}`}>
            <h4 className="text-sm font-bold text-white mb-3">Compras no Cartão ({MONTHS[selectedMonth]}/{selectedYear})</h4>
            {cardTransactions.length === 0 ? (
              <p className="text-xs text-zinc-500 py-8 text-center">Nenhuma compra no cartão neste período.</p>
            ) : (
              <div className="space-y-2.5 max-h-[400px] overflow-y-auto pr-1">
                {cardTransactions.map((tx) => (
                  <div key={tx.id} className="p-3 rounded-xl border border-white/5 bg-white/5 flex items-center justify-between text-xs">
                    <div>
                      <p className="font-semibold text-white">{tx.description}</p>
                      <span className="text-[10px] text-zinc-400">{tx.bank} • {tx.category} {tx.installments > 1 ? `• Parcela ${tx.installmentCurrent}/${tx.installments}` : ""}</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="font-bold text-amber-400">{formatMoney(tx.amount)}</span>
                      <button type="button" onClick={() => onDeleteTx(tx)} className="text-zinc-500 hover:text-rose-400 transition cursor-pointer">
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Modal de Limites dos Cartões */}
      {limitsOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md">
          <div className="w-full max-w-[370px] rounded-2xl border border-white/10 bg-zinc-950 p-5 space-y-4 shadow-2xl text-white max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-white/10 pb-4">
              <h3 className="text-base font-bold text-white tracking-wide">
                Limites dos Cartões de Crédito
              </h3>
              <button
                type="button"
                onClick={() => setLimitsOpen(false)}
                className="p-2 rounded-xl text-zinc-400 hover:text-white hover:bg-white/5 transition cursor-pointer"
              >
                <X size={20} />
              </button>
            </div>

            <div className="space-y-3 pt-1">
              {allBanksList.map((bName) => (
                <div key={bName} className="flex items-center gap-2.5 w-full py-1">
                  <div className="w-[125px] shrink-0 flex items-center gap-2 overflow-hidden">
                    <div className="w-5 h-5 rounded-md bg-emerald-500/20 border border-emerald-500/40 text-emerald-400 font-bold text-[9px] flex items-center justify-center shrink-0">
                      {bName.slice(0, 2).toUpperCase()}
                    </div>
                    <span className="text-xs font-semibold text-zinc-200 truncate">{bName}</span>
                  </div>
                  <div className="flex-1">
                    <input
                      type="number"
                      placeholder="Sem limite"
                      value={draftLimits[bName] || ""}
                      onChange={(e) => setDraftLimits((p) => ({ ...p, [bName]: Number(e.target.value) || 0 }))}
                      className="h-9 w-full text-xs font-medium px-3 rounded-xl border border-white/10 bg-black/40 text-white focus:outline-none focus:border-emerald-500 transition"
                    />
                  </div>
                </div>
              ))}

              {customCardsList.map((cName) => (
                <div key={cName} className="flex items-center gap-2.5 w-full py-1">
                  <div className="w-[125px] shrink-0 flex items-center gap-2 overflow-hidden">
                    <div className="w-5 h-5 rounded-md bg-emerald-500/20 border border-emerald-500/40 text-emerald-400 font-bold text-[9px] flex items-center justify-center shrink-0">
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
                      className="h-9 w-full text-xs font-medium px-3 rounded-xl border border-white/10 bg-black/40 text-white focus:outline-none focus:border-emerald-500 transition"
                    />
                  </div>
                </div>
              ))}

              {/* Botão de Cadastrar Novo Cartão */}
              <div className="pt-2 pb-1">
                {!isAddingCard ? (
                  <button
                    type="button"
                    onClick={() => setIsAddingCard(true)}
                    className="w-full py-2.5 px-3 rounded-xl border border-emerald-500/40 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 font-semibold text-xs transition flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Plus size={14} />
                    <span>Cadastrar Novo Cartão</span>
                  </button>
                ) : (
                  <div className="p-2.5 rounded-xl border border-emerald-500/30 bg-emerald-500/5 space-y-2">
                    <span className="text-xs font-semibold text-emerald-400 block">Nome do Cartão</span>
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        placeholder="Ex.: Sicoob, BTG..."
                        value={newCardName}
                        onChange={(e) => setNewCardName(e.target.value)}
                        className="h-8 flex-1 px-2.5 text-xs rounded-xl border border-white/10 bg-zinc-900 text-white focus:border-emerald-500 focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          const trimmed = newCardName.trim();
                          if (trimmed && !allBanksList.includes(trimmed) && !customCardsList.includes(trimmed)) {
                            setCustomCardsList((p) => [...p, trimmed]);
                            setDraftLimits((p) => ({ ...p, [trimmed]: 0 }));
                          }
                          setNewCardName("");
                          setIsAddingCard(false);
                        }}
                        className="h-8 px-3 bg-emerald-500 hover:bg-emerald-400 text-black font-bold text-xs rounded-xl transition cursor-pointer"
                      >
                        Adicionar
                      </button>
                      <button
                        type="button"
                        onClick={() => { setIsAddingCard(false); setNewCardName(""); }}
                        className="h-8 px-2 text-zinc-400 hover:text-white text-xs cursor-pointer"
                      >
                        Cancelar
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div className="pt-3 border-t border-white/10 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setLimitsOpen(false)}
                className="px-4 py-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-white text-xs font-medium transition cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={() => { onSaveCardLimits(draftLimits); setLimitsOpen(false); }}
                className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-black text-xs font-bold transition cursor-pointer"
              >
                Salvar Limites na Nuvem
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
