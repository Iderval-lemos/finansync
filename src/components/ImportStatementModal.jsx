import { FinanSyncSelect } from "./FinanSyncSelect";
import React, { useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  CreditCard,
  FileSpreadsheet,
  Upload,
  X
} from "lucide-react";
import {
  markDuplicates,
  parseCSV,
  parseOFX,
  readStatementFileText
} from "../lib/statementImporter";

const BANKS = [
  "Nubank",
  "Caixa",
  "Santander Way",
  "Itaú",
  "Bradesco",
  "Banco do Brasil",
  "Inter",
  "C6 Bank",
  "Mercado Pago",
  "PicPay",
  "XP",
  "Outro Cartão"
];

const FULL_MONTHS = [
  "Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho",
  "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"
];

export function ImportStatementModal({
  open,
  onClose,
  onImport,
  existingTransactions = [],
  categories = [],
  selectedMonth = new Date().getMonth(),
  selectedYear = new Date().getFullYear(),
  availableYears = [],
  isDark = true,
  formatMoney
}) {
  const fileRef = useRef(null);
  const [mode, setMode] = useState("statement"); // "statement" | "card"
  const [cardBank, setCardBank] = useState("Nubank");
  const [targetMonth, setTargetMonth] = useState(selectedMonth);
  const [targetYear, setTargetYear] = useState(selectedYear);
  const [visibility, setVisibility] = useState("shared");
  const [status, setStatus] = useState("paid");
  const [fileName, setFileName] = useState("");
  const [rows, setRows] = useState([]);
  const [error, setError] = useState("");
  const [importing, setImporting] = useState(false);

  const safeYears = availableYears?.length > 0
    ? availableYears
    : [selectedYear - 1, selectedYear, selectedYear + 1];

  const safeCategories = categories?.length > 0
    ? categories
    : ["Moradia", "Mercado", "Transporte", "Restaurante", "Saúde", "Lazer", "Compras", "Educação", "Outros"];

  function fmt(v) {
    try {
      if (typeof formatMoney === "function") return String(formatMoney(v));
    } catch {}
    return Number(v || 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
  }

  function resetAll() {
    setRows([]);
    setFileName("");
    setError("");
  }

  async function processFile(file, nextMode = mode, nextMonth = targetMonth, nextYear = targetYear) {
    if (!file) return;
    setError("");
    const name = file.name || "";
    const lower = name.toLowerCase();
    if (!lower.endsWith(".csv") && !lower.endsWith(".ofx") && !lower.endsWith(".qfx")) {
      setError("Escolha um arquivo no formato .CSV ou .OFX (baixado do app/site do seu banco).");
      return;
    }

    try {
      const text = await readStatementFileText(file);
      const isOfx = lower.endsWith(".ofx") || lower.endsWith(".qfx") || /<STMTTRN>/i.test(text);
      const parsed = isOfx
        ? parseOFX(text, { mode: nextMode, categories: safeCategories, fallbackYear: nextYear, fallbackMonth: nextMonth })
        : parseCSV(text, { mode: nextMode, categories: safeCategories, fallbackYear: nextYear, fallbackMonth: nextMonth });

      if (parsed.length === 0) {
        setError("Nenhum lançamento válido foi encontrado nesse arquivo. Confira se é um extrato ou fatura CSV/OFX.");
        setRows([]);
        return;
      }

      const checked = markDuplicates(
        parsed,
        existingTransactions,
        nextMode === "card" ? { year: nextYear, month: nextMonth } : null
      );
      setFileName(name);
      setRows(checked);
    } catch {
      setError("Não foi possível ler o arquivo. Tente exportar novamente no formato CSV ou OFX.");
    }
  }

  function handleModeChange(nextMode) {
    setMode(nextMode);
    setStatus(nextMode === "card" ? "pending" : "paid");
    if (rows.length > 0) {
      const nextRows = markDuplicates(
        rows.map((r) => ({ ...r, isDuplicate: false, selected: !r.isPaymentSkip })),
        existingTransactions,
        nextMode === "card" ? { year: targetYear, month: targetMonth } : null
      );
      setRows(nextRows);
    }
  }

  const stats = useMemo(() => {
    const selected = rows.filter((r) => r.selected);
    const totalIn = selected.filter((r) => r.kind === "income").reduce((a, b) => a + b.amount, 0);
    const totalOut = selected.filter((r) => r.kind !== "income").reduce((a, b) => a + b.amount, 0);
    const dupCount = rows.filter((r) => r.isDuplicate).length;
    return { count: rows.length, selCount: selected.length, totalIn, totalOut, dupCount };
  }, [rows]);

  const allSelected = rows.length > 0 && rows.every((r) => r.selected);

  async function handleConfirmImport() {
    const chosen = rows.filter((r) => r.selected);
    if (chosen.length === 0) return;
    setImporting(true);
    try {
      const payload = chosen.map((r) => ({
        description: r.description,
        amount: Math.abs(Number(r.amount || 0)),
        kind: mode === "card" ? "variable" : r.kind,
        category: r.category || (mode === "card" ? "Compras" : "Outros"),
        paymentMethod: mode === "card" ? `Cartão ${cardBank}` : "Extrato / Conta",
        dueDay: Math.max(1, Math.min(31, Number(r.day) || 10)),
        month: mode === "card" ? Number(targetMonth) : Number(r.month),
        year: mode === "card" ? Number(targetYear) : Number(r.year),
        status,
        visibility
      }));
      await onImport?.(payload);
      resetAll();
      onClose?.();
    } finally {
      setImporting(false);
    }
  }

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[75] flex items-center justify-center p-3 sm:p-5 bg-black/80 backdrop-blur-md"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose?.();
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`w-full max-w-4xl max-h-[92vh] rounded-3xl border shadow-2xl flex flex-col overflow-hidden ${
          isDark
            ? "bg-[#121916] border-[#2A3832] text-[#EAE6DC]"
            : "bg-white border-zinc-200 text-zinc-900"
        }`}
      >
        {/* Cabeçalho */}
        <div className={`px-5 py-4 border-b flex items-center justify-between gap-3 shrink-0 ${isDark ? "border-white/10" : "border-zinc-200"}`}>
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/15 border border-emerald-500/35 text-emerald-400 flex items-center justify-center shrink-0">
              <FileSpreadsheet size={20} />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm sm:text-base font-extrabold truncate">
                Importar Extrato ou Fatura (CSV / OFX)
              </h2>
              <p className="text-[11px] opacity-70 truncate">
                Nubank, Itaú, Inter, Caixa, Bradesco, BB, Santander, C6, Mercado Pago, PicPay e XP
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl text-zinc-400 hover:text-white hover:bg-white/10 transition cursor-pointer bg-transparent border-transparent shrink-0"
          >
            <X size={18} />
          </button>
        </div>

        {/* Corpo rolável */}
        <div className="px-5 py-4 overflow-y-auto flex-1 space-y-4">
          {/* Tipo + Configurações */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="sm:col-span-2 lg:col-span-2">
              <label className="text-[11px] font-semibold block mb-1.5 opacity-80">Tipo do arquivo</label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => handleModeChange("statement")}
                  className={`h-10 rounded-xl border text-xs font-bold transition cursor-pointer ${
                    mode === "statement"
                      ? "bg-emerald-500 text-[#0F1412] border-emerald-400"
                      : "hover:border-emerald-500/40"
                  }`}
                >
                  Extrato bancário
                </button>
                <button
                  type="button"
                  onClick={() => handleModeChange("card")}
                  className={`h-10 rounded-xl border text-xs font-bold transition cursor-pointer flex items-center justify-center gap-1.5 ${
                    mode === "card"
                      ? "bg-emerald-500 text-[#0F1412] border-emerald-400"
                      : "hover:border-emerald-500/40"
                  }`}
                >
                  <CreditCard size={14} />
                  <span>Fatura de cartão</span>
                </button>
              </div>
            </div>

            <div>
              <label className="text-[11px] font-semibold block mb-1.5 opacity-80">Status ao importar</label>
              <FinanSyncSelect
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                className="w-full h-10 px-3 rounded-xl border text-xs font-semibold"
              >
                <option value="paid">Pago / Recebido</option>
                <option value="pending">Pendente</option>
              </FinanSyncSelect>
            </div>

            <div>
              <label className="text-[11px] font-semibold block mb-1.5 opacity-80">Visibilidade</label>
              <FinanSyncSelect
                value={visibility}
                onChange={(e) => setVisibility(e.target.value)}
                className="w-full h-10 px-3 rounded-xl border text-xs font-semibold"
              >
                <option value="shared">Compartilhado</option>
                <option value="private">Privado</option>
              </FinanSyncSelect>
            </div>
          </div>

          {/* Opções extras para Fatura de Cartão */}
          {mode === "card" && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-3.5 rounded-2xl border border-emerald-500/25 bg-emerald-500/[0.06]">
              <div>
                <label className="text-[11px] font-semibold block mb-1.5 text-emerald-300">Cartão / Banco</label>
                <FinanSyncSelect
                  value={cardBank}
                  onChange={(e) => setCardBank(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl border text-xs font-semibold"
                >
                  {BANKS.map((b) => (
                    <option key={b} value={b}>{b}</option>
                  ))}
                </FinanSyncSelect>
              </div>
              <div>
                <label className="text-[11px] font-semibold block mb-1.5 text-emerald-300">Mês da fatura</label>
                <FinanSyncSelect
                  value={targetMonth}
                  onChange={(e) => setTargetMonth(Number(e.target.value))}
                  className="w-full h-10 px-3 rounded-xl border text-xs font-semibold"
                >
                  {FULL_MONTHS.map((m, idx) => (
                    <option key={m} value={idx}>{m}</option>
                  ))}
                </FinanSyncSelect>
              </div>
              <div>
                <label className="text-[11px] font-semibold block mb-1.5 text-emerald-300">Ano da fatura</label>
                <FinanSyncSelect
                  value={targetYear}
                  onChange={(e) => setTargetYear(Number(e.target.value))}
                  className="w-full h-10 px-3 rounded-xl border text-xs font-semibold"
                >
                  {safeYears.map((y) => (
                    <option key={y} value={y}>{y}</option>
                  ))}
                </FinanSyncSelect>
              </div>
            </div>
          )}

          {/* Área de upload */}
          <div
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              const f = e.dataTransfer.files?.[0];
              if (f) processFile(f);
            }}
            onClick={() => fileRef.current?.click()}
            className="border-2 border-dashed border-emerald-500/40 bg-emerald-500/[0.05] hover:bg-emerald-500/10 rounded-2xl p-5 text-center cursor-pointer transition space-y-1.5"
          >
            <input
              ref={fileRef}
              type="file"
              accept=".csv,.ofx,.qfx"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) processFile(f);
                e.target.value = "";
              }}
            />
            <Upload size={24} className="mx-auto text-emerald-400" />
            <p className="text-xs sm:text-sm font-bold">
              {fileName ? `Arquivo carregado: ${fileName}` : "Clique aqui ou arraste seu arquivo .CSV ou .OFX"}
            </p>
            <p className="text-[11px] opacity-65">
              Detecta automaticamente datas, valores brasileiros (1.234,56), categorias e possíveis duplicatas.
            </p>
          </div>

          {error && (
            <div className="p-3 rounded-xl border border-rose-500/30 bg-rose-500/10 text-rose-300 text-xs">
              {error}
            </div>
          )}

          {/* Resumo + Prévia */}
          {rows.length > 0 && (
            <div className="space-y-3">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
                <div className="p-3 rounded-xl border border-white/10 bg-white/[0.03]">
                  <span className="text-[10px] opacity-65 block">Selecionados</span>
                  <span className="text-sm font-extrabold">{stats.selCount} de {stats.count}</span>
                </div>
                <div className="p-3 rounded-xl border border-emerald-500/20 bg-emerald-500/10">
                  <span className="text-[10px] text-emerald-300 block">Entradas</span>
                  <span className="text-sm font-extrabold text-emerald-400">+ {fmt(stats.totalIn)}</span>
                </div>
                <div className="p-3 rounded-xl border border-rose-500/20 bg-rose-500/10">
                  <span className="text-[10px] text-rose-300 block">Saídas</span>
                  <span className="text-sm font-extrabold text-rose-400">- {fmt(stats.totalOut)}</span>
                </div>
                <div className="p-3 rounded-xl border border-amber-500/20 bg-amber-500/10">
                  <span className="text-[10px] text-amber-300 block">Possíveis duplicatas</span>
                  <span className="text-sm font-extrabold text-amber-400">{stats.dupCount}</span>
                </div>
              </div>

              <div className={`rounded-2xl border overflow-hidden ${isDark ? "border-white/10" : "border-zinc-200"}`}>
                <div className="max-h-72 overflow-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead className="sticky top-0 z-10 bg-[#17211D] text-[10px] uppercase tracking-wider text-zinc-400 border-b border-white/10">
                      <tr>
                        <th className="py-2.5 px-3 w-8">
                          <input
                            type="checkbox"
                            checked={allSelected}
                            onChange={(e) => {
                              const checked = e.target.checked;
                              setRows((prev) => prev.map((r) => ({ ...r, selected: checked })));
                            }}
                            className="accent-emerald-500 cursor-pointer"
                          />
                        </th>
                        <th className="py-2.5 px-2">Data</th>
                        <th className="py-2.5 px-2">Descrição</th>
                        <th className="py-2.5 px-2">Categoria</th>
                        <th className="py-2.5 px-3 text-right">Valor</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5">
                      {rows.map((r, idx) => (
                        <tr
                          key={r.uid + "-" + idx}
                          className={`transition ${r.selected ? "" : "opacity-45"}`}
                        >
                          <td className="py-2 px-3">
                            <input
                              type="checkbox"
                              checked={r.selected}
                              onChange={(e) => {
                                const checked = e.target.checked;
                                setRows((prev) =>
                                  prev.map((x, i) => (i === idx ? { ...x, selected: checked } : x))
                                );
                              }}
                              className="accent-emerald-500 cursor-pointer"
                            />
                          </td>
                          <td className="py-2 px-2 whitespace-nowrap text-[11px] opacity-80">
                            {String(r.day).padStart(2, "0")}/{String((mode === "card" ? targetMonth : r.month) + 1).padStart(2, "0")}/{mode === "card" ? targetYear : r.year}
                          </td>
                          <td className="py-2 px-2 max-w-[220px]">
                            <p className="font-semibold truncate">{r.description}</p>
                            {r.isDuplicate && (
                              <span className="inline-flex items-center gap-1 text-[10px] font-bold text-amber-400">
                                <AlertTriangle size={10} /> Possível duplicata
                              </span>
                            )}
                            {r.isPaymentSkip && !r.isDuplicate && (
                              <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-zinc-400">
                                Pagamento de fatura (desmarcado)
                              </span>
                            )}
                          </td>
                          <td className="py-2 px-2">
                            <FinanSyncSelect
                              value={r.category}
                              onChange={(e) => {
                                const val = e.target.value;
                                setRows((prev) =>
                                  prev.map((x, i) => (i === idx ? { ...x, category: val } : x))
                                );
                              }}
                              className="h-8 px-2 rounded-lg border text-[11px]"
                            >
                              {safeCategories.map((c) => (
                                <option key={c} value={c}>{c}</option>
                              ))}
                            </FinanSyncSelect>
                          </td>
                          <td className={`py-2 px-3 text-right font-bold whitespace-nowrap ${r.kind === "income" ? "text-emerald-400" : "text-rose-400"}`}>
                            {r.kind === "income" ? "+ " : "- "}{fmt(r.amount)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Rodapé */}
        <div className={`px-5 py-3.5 border-t flex items-center justify-between gap-3 shrink-0 ${isDark ? "border-white/10 bg-[#0E1412]/70" : "border-zinc-200 bg-zinc-50"}`}>
          <button
            type="button"
            onClick={() => {
              resetAll();
              onClose?.();
            }}
            className="h-10 px-4 rounded-xl border text-xs font-semibold cursor-pointer"
          >
            Cancelar
          </button>

          <button
            type="button"
            disabled={stats.selCount === 0 || importing}
            onClick={handleConfirmImport}
            className="h-10 px-5 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-40 disabled:cursor-not-allowed text-[#0F1412] text-xs font-extrabold flex items-center gap-1.5 transition cursor-pointer shadow-lg shadow-emerald-500/20"
          >
            <CheckCircle2 size={15} />
            <span>
              {importing
                ? "Importando..."
                : `Importar ${stats.selCount} lançamento${stats.selCount === 1 ? "" : "s"}`}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
