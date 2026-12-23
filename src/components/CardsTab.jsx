
import React, { useState, useMemo } from "react";
import { 
  CreditCard, Plus, Trash2, Edit3, CheckCircle2, AlertCircle, 
  TrendingUp, Wallet, ArrowUpRight, ArrowDownRight, X, Sparkles, ChevronDown 
} from "lucide-react";

const FULL_MONTHS = [
  "Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho",
  "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"
];

// Logos e cores reais dos bancos do projeto original
const BANK_LOGOS = {
  "Nubank": { bg: "bg-purple-600", text: "text-white", label: "Nu" },
  "Caixa": { bg: "bg-blue-600", text: "text-white", label: "CX" },
  "Santander Way": { bg: "bg-red-600", text: "text-white", label: "SAN" },
  "Itaú": { bg: "bg-amber-500", text: "text-black font-bold", label: "ITA" },
  "Bradesco": { bg: "bg-red-700", text: "text-white", label: "BRA" },
  "Banco do Brasil": { bg: "bg-yellow-400", text: "text-black font-bold", label: "BB" },
  "Inter": { bg: "bg-orange-600", text: "text-white", label: "INT" },
  "C6 Bank": { bg: "bg-zinc-900", text: "text-white border border-white/20", label: "C6" },
  "Mercado Pago": { bg: "bg-sky-500", text: "text-white", label: "MP" },
  "PicPay": { bg: "bg-emerald-600", text: "text-white", label: "PIC" },
  "XP": { bg: "bg-zinc-950", text: "text-white border border-white/20", label: "XP" },
  "Outro Cartão": { bg: "bg-zinc-600", text: "text-white", label: "CC" }
};

// Emojis padrão para as categorias do FinanSync
const CATEGORY_ICONS = {
  "Moradia": "🏠",
  "Mercado": "🛒",
  "Transporte": "🚗",
  "Restaurante": "🍽️",
  "Saúde": "❤️",
  "Lazer": "🎉",
  "Compras": "🛍️",
  "Educação": "📚",
  "Outros": "📦"
};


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

  const allBanksList = useMemo(() => {
    const set = new Set([...DEFAULT_BANKS, ...Object.keys(cardLimits || {}), ...customCardsList]);
    return Array.from(set);
  }, [cardLimits, customCardsList]);

  // Projeção de Faturas (6 Meses)
  const projectionData = useMemo(() => {
    const result = [];
    for (let i = 0; i < 6; i++) {
      let m = selectedMonth + i;
      let y = selectedYear;
      while (m > 11) {
        m -= 12;
        y += 1;
      }
      const sum = cardTransactions
        .filter((tx) => tx.targetMonth === m && tx.targetYear === y)
        .reduce((acc, cur) => acc + Number(cur.amount || 0), 0);
      result.push({ monthIdx: m, year: y, label: `${MONTHS[m]?.slice(0, 3).toUpperCase()}/${String(y).slice(2)}`, total: sum });
    }
    return result;
  }, [cardTransactions, selectedMonth, selectedYear, MONTHS]);

  const maxProjection = Math.max(...projectionData.map((d) => d.total), 100);
  const totalProjection6Months = projectionData.reduce((acc, cur) => acc + cur.total, 0);

  function getBankBadge(bankName) {
    const cfg = BANK_CONFIGS[bankName] || { bg: "bg-emerald-600", text: "text-white", label: bankName?.slice(0, 2).toUpperCase() || "CC" };
    return (
      <div className={`w-7 h-7 rounded-lg ${cfg.bg} ${cfg.text} font-bold text-xs flex items-center justify-center shrink-0 shadow-sm`}>
        {cfg.label}
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-in fade-in pb-12">
      {/* 1. Cabeçalho, Botão de Limites e Resumo por Cartão com Logos */}
      <div className={`border rounded-2xl p-5 sm:p-6 space-y-4 ${t.card}`}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <CreditCard className="text-emerald-400" size={20} />
              Controle de Cartões ({MONTHS[selectedMonth]}/{selectedYear})
            </h3>
            <p className="text-xs text-zinc-400">Compras lançadas entram automaticamente em Despesas Variáveis</p>
          </div>
          <button
            type="button"
            onClick={() => { setDraftLimits({ ...cardLimits }); setLimitsOpen(true); }}
            className="px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-black font-bold text-xs transition flex items-center justify-center gap-2 cursor-pointer shadow-md shadow-emerald-500/25"
          >
            <CreditCard size={15} />
            <span>Definir Limites</span>
          </button>
        </div>

        {/* Resumo por Banco com Logos Estilizadas */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 pt-2">
          {Object.entries(cardSummaryByBank).map(([bank, data]) => {
            const limit = cardLimits[bank] || 0;
            const available = limit > 0 ? limit - data.total : null;
            return (
              <div key={bank} className="p-3.5 rounded-xl border border-white/5 bg-white/5 space-y-2 hover:border-white/10 transition">
                <div className="flex items-center gap-2">
                  {getBankBadge(bank)}
                  <span className="text-xs font-semibold text-zinc-200 truncate">{bank}</span>
                </div>
                <div className="flex items-baseline justify-between pt-1">
                  <div>
                    <span className="text-[10px] text-zinc-400 block">Fatura Atual</span>
                    <span className="text-sm font-bold text-white">{formatMoney(data.total)}</span>
                  </div>
                  {limit > 0 && (
                    <div className="text-right">
                      <span className="text-[10px] text-zinc-400 block">Disponível</span>
                      <span className="text-xs font-semibold text-emerald-400">{formatMoney(available)}</span>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 2. Gráfico de Projeção de Faturas (6 Meses) */}
      <div className={`border rounded-2xl p-5 sm:p-6 space-y-4 ${t.card}`}>
        <div className="flex items-center justify-between">
          <div>
            <h4 className="text-sm font-bold text-white flex items-center gap-2">
              <TrendingUp size={16} className="text-amber-400" />
              Projeção das Próximas Faturas (6 meses)
            </h4>
            <p className="text-xs text-zinc-400">Parcelas já comprometidas a partir de {MONTHS[selectedMonth]}/{selectedYear}</p>
          </div>
          <span className="text-xs font-bold text-amber-400 px-3 py-1 rounded-lg bg-amber-500/10 border border-amber-500/20">
            6 meses: {formatMoney(totalProjection6Months)}
          </span>
        </div>

        {/* Gráfico de Barras Estilizado */}
        <div className="grid grid-cols-6 gap-3 pt-4 items-end h-44 border-b border-white/10 pb-2">
          {projectionData.map((item, idx) => {
            const heightPct = Math.min(100, Math.max(10, (item.total / maxProjection) * 100));
            return (
              <div key={idx} className="flex flex-col items-center gap-2 h-full justify-end group">
                <span className="text-[10px] text-zinc-400 font-medium group-hover:text-amber-400 transition">{formatMoney(item.total)}</span>
                <div 
                  style={{ height: `${heightPct}%` }} 
                  className="w-full max-w-[56px] bg-gradient-to-t from-amber-600 to-amber-400 hover:from-amber-500 hover:to-amber-300 rounded-t-xl transition-all shadow-lg shadow-amber-500/10"
                  title={`${item.label}: ${formatMoney(item.total)}`}
                />
                <span className="text-[11px] font-bold text-zinc-300 pb-1">{item.label}</span>
              </div>
            );
          })}
        </div>
      </div>

      {/* 3. Grid Principal: Formulário e Listagem */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Formulário de Nova Compra com Selects Modernos */}
        <div className={`border rounded-2xl p-5 space-y-4 ${t.card} lg:col-span-1 h-fit`}>
          <h4 className="text-sm font-bold text-white border-b border-white/10 pb-3 flex items-center gap-2">
            <Plus size={16} className="text-emerald-400" />
            Nova Compra no Cartão
          </h4>
          
          <form onSubmit={(e) => { e.preventDefault(); onSaveCardPurchase(cardForm); }} className="space-y-4">
            <div>
              <label className="text-xs font-semibold text-zinc-300 block mb-1.5 h-4">Cartão</label>
              <div className="relative">
                <select
                  value={cardForm.bank || allBanksList[0]}
                  onChange={(e) => setCardForm({ ...cardForm, bank: e.target.value })}
                  style={{ height: "44px", minHeight: "44px" }}
                  className="w-full text-sm font-medium px-3.5 rounded-xl border border-white/10 bg-black/50 text-white focus:outline-none focus:border-emerald-500 transition cursor-pointer box-border appearance-none pr-10"
                >
                  {allBanksList.map((b) => (
                    <option key={b} value={b} className="bg-zinc-950 text-white py-2">{b}</option>
                  ))}
                </select>
                <ChevronDown size={16} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-zinc-400 pointer-events-none" />
              </div>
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
                <div className="relative">
                  <select
                    value={cardForm.type || "total"}
                    onChange={(e) => setCardForm({ ...cardForm, type: e.target.value })}
                    style={{ height: "44px", minHeight: "44px" }}
                    className="w-full text-sm font-medium px-3.5 rounded-xl border border-white/10 bg-black/50 text-white focus:outline-none focus:border-emerald-500 transition cursor-pointer box-border appearance-none pr-10"
                  >
                    <option value="total" className="bg-zinc-950 text-white">Valor total (divide)</option>
                    <option value="installment" className="bg-zinc-950 text-white">Valor da parcela</option>
                  </select>
                  <ChevronDown size={16} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-zinc-400 pointer-events-none" />
                </div>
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
              <div className="relative">
                <select
                  value={cardForm.category || CATEGORIES[0]}
                  onChange={(e) => setCardForm({ ...cardForm, category: e.target.value })}
                  style={{ height: "44px", minHeight: "44px" }}
                  className="w-full text-sm font-medium px-3.5 rounded-xl border border-white/10 bg-black/50 text-white focus:outline-none focus:border-emerald-500 transition cursor-pointer box-border appearance-none pr-10"
                >
                  {CATEGORIES.map((cat) => (
                    <option key={cat} value={cat} className="bg-zinc-950 text-white py-2">{cat}</option>
                  ))}
                </select>
                <ChevronDown size={16} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-zinc-400 pointer-events-none" />
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold text-zinc-300 block mb-1.5 h-4">1ª Fatura</label>
              <div className="relative">
                <select
                  value={cardForm.startMonth ?? selectedMonth}
                  onChange={(e) => setCardForm({ ...cardForm, startMonth: Number(e.target.value) })}
                  style={{ height: "44px", minHeight: "44px" }}
                  className="w-full text-sm font-medium px-3.5 rounded-xl border border-white/10 bg-black/50 text-white focus:outline-none focus:border-emerald-500 transition cursor-pointer box-border appearance-none pr-10"
                >
                  {FULL_MONTHS.map((mName, mIdx) => (
                    <option key={mName} value={mIdx} className="bg-zinc-950 text-white py-2">{mName}</option>
                  ))}
                </select>
                <ChevronDown size={16} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-zinc-400 pointer-events-none" />
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold text-zinc-300 block mb-1.5 h-4">Ano</label>
              <div className="relative">
                <select
                  value={cardForm.startYear || selectedYear}
                  onChange={(e) => setCardForm({ ...cardForm, startYear: Number(e.target.value) })}
                  style={{ height: "44px", minHeight: "44px" }}
                  className="w-full text-sm font-medium px-3.5 rounded-xl border border-white/10 bg-black/50 text-white focus:outline-none focus:border-emerald-500 transition cursor-pointer box-border appearance-none pr-10"
                >
                  {availableYears.map((yr) => (
                    <option key={yr} value={yr} className="bg-zinc-950 text-white py-2">{yr}</option>
                  ))}
                </select>
                <ChevronDown size={16} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-zinc-400 pointer-events-none" />
              </div>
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

        {/* Lado Direito: Listagem e Parcelamentos */}
        <div className="lg:col-span-2 space-y-6">
          <div className={`border rounded-2xl p-5 ${t.card}`}>
            <h4 className="text-sm font-bold text-white mb-3">Compras & Parcelamentos ({MONTHS[selectedMonth]}/{selectedYear})</h4>
            {cardTransactions.length === 0 ? (
              <p className="text-xs text-zinc-500 py-12 text-center">Nenhuma compra no cartão em {MONTHS[selectedMonth]}/{selectedYear}.</p>
            ) : (
              <div className="space-y-2.5 max-h-[500px] overflow-y-auto pr-1">
                {cardTransactions.map((tx) => (
                  <div key={tx.id} className="p-3 rounded-xl border border-white/5 bg-white/5 flex items-center justify-between text-xs hover:bg-white/[0.07] transition">
                    <div className="flex items-center gap-3">
                      {getBankBadge(tx.bank)}
                      <div>
                        <p className="font-semibold text-white">{tx.description}</p>
                        <span className="text-[10px] text-zinc-400">{tx.bank} • {tx.category} {tx.installments > 1 ? `• Parcela ${tx.installmentCurrent}/${tx.installments}` : ""}</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="font-bold text-amber-400">{formatMoney(tx.amount)}</span>
                      <button type="button" onClick={() => onDeleteTx(tx)} className="text-zinc-500 hover:text-rose-400 transition cursor-pointer p-1">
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

      {/* Modal de Limites dos Cartões com Topo Unificado */}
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
                    {getBankBadge(bName)}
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
                    {getBankBadge(cName)}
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
