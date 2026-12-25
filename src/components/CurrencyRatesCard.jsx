import { FinanSyncSelect } from "./FinanSyncSelect";
import React, { useEffect, useMemo, useState } from "react";
import { ArrowLeftRight, Coins, Loader2, RefreshCw } from "lucide-react";

const CURRENCY_META = {
  BRL: { name: "Real", symbol: "R$", flag: "BR" },
  USD: { name: "Dólar", symbol: "US$", flag: "US" },
  EUR: { name: "Euro", symbol: "€", flag: "EU" },
  GBP: { name: "Libra", symbol: "£", flag: "GB" }
};

const CACHE_KEY = "finansync_fx_rates_v1";

function loadCached() {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function CurrencyRatesCard({ isDark = true }) {
  const cached = useMemo(() => loadCached(), []);
  const [ratesInBRL, setRatesInBRL] = useState(
    cached?.ratesInBRL || { BRL: 1, USD: 5.5, EUR: 6.0, GBP: 7.0 }
  );
  const [changes, setChanges] = useState(cached?.changes || {});
  const [updatedAt, setUpdatedAt] = useState(cached?.updatedAt || null);
  const [loading, setLoading] = useState(false);
  const [isFallback, setIsFallback] = useState(!cached);

  const [amount, setAmount] = useState("1");
  const [fromCurr, setFromCurr] = useState("BRL");
  const [toCurr, setToCurr] = useState("USD");

  async function fetchRates() {
    setLoading(true);
    try {
      const res = await fetch("https://economia.awesomeapi.com.br/last/USD-BRL,EUR-BRL,GBP-BRL");
      if (!res.ok) throw new Error("awesomeapi_fail");
      const data = await res.json();
      const nextRates = {
        BRL: 1,
        USD: Number(data?.USDBRL?.bid) || 5.5,
        EUR: Number(data?.EURBRL?.bid) || 6.0,
        GBP: Number(data?.GBPBRL?.bid) || 7.0
      };
      const nextChanges = {
        USD: Number(data?.USDBRL?.pctChange || 0),
        EUR: Number(data?.EURBRL?.pctChange || 0),
        GBP: Number(data?.GBPBRL?.pctChange || 0)
      };
      const stamp = new Date().toISOString();
      setRatesInBRL(nextRates);
      setChanges(nextChanges);
      setUpdatedAt(stamp);
      setIsFallback(false);
      try {
        localStorage.setItem(CACHE_KEY, JSON.stringify({ ratesInBRL: nextRates, changes: nextChanges, updatedAt: stamp }));
      } catch {}
    } catch {
      try {
        const res2 = await fetch("https://api.frankfurter.app/latest?from=BRL&to=USD,EUR,GBP");
        if (!res2.ok) throw new Error("frankfurter_fail");
        const d2 = await res2.json();
        const nextRates = {
          BRL: 1,
          USD: d2?.rates?.USD ? 1 / Number(d2.rates.USD) : 5.5,
          EUR: d2?.rates?.EUR ? 1 / Number(d2.rates.EUR) : 6.0,
          GBP: d2?.rates?.GBP ? 1 / Number(d2.rates.GBP) : 7.0
        };
        const stamp = new Date().toISOString();
        setRatesInBRL(nextRates);
        setUpdatedAt(stamp);
        setIsFallback(false);
        try {
          localStorage.setItem(CACHE_KEY, JSON.stringify({ ratesInBRL: nextRates, changes: {}, updatedAt: stamp }));
        } catch {}
      } catch {
        setIsFallback(true);
      }
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchRates();
  }, []);

  const numAmount = Number(String(amount || "0").replace(",", ".")) || 0;
  const valueInBRL = numAmount * (ratesInBRL[fromCurr] || 1);
  const converted = valueInBRL / (ratesInBRL[toCurr] || 1);

  function fmtVal(val, curr) {
    const decimals = Math.abs(val) > 0 && Math.abs(val) < 1 ? 4 : 2;
    try {
      return Number(val || 0).toLocaleString("pt-BR", {
        style: "currency",
        currency: curr,
        minimumFractionDigits: decimals,
        maximumFractionDigits: decimals
      });
    } catch {
      return `${CURRENCY_META[curr]?.symbol || ""} ${Number(val || 0).toFixed(decimals)}`;
    }
  }

  const updatedLabel = useMemo(() => {
    if (!updatedAt) return "Estimativa offline";
    const d = new Date(updatedAt);
    return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
  }, [updatedAt]);

  return (
    <div
      className={`border rounded-2xl p-4 sm:p-5 space-y-4 w-full min-w-0 ${
        isDark
          ? "bg-[#151D1A] border-[#26342E] text-[#EAE6DC]"
          : "bg-white border-zinc-200 text-zinc-900"
      }`}
    >
      <div className="flex items-center justify-between gap-2 border-b border-white/10 pb-3">
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-8 h-8 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 flex items-center justify-center shrink-0">
            <Coins size={16} />
          </div>
          <div className="min-w-0">
            <h4 className="text-xs sm:text-sm font-bold truncate">Cotação & Conversor de Moedas</h4>
            <p className="text-[10px] opacity-65 truncate">
              {isFallback ? "Sem conexão — última referência" : `Atualizado às ${updatedLabel}`}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={fetchRates}
          disabled={loading}
          title="Atualizar cotação"
          className="h-8 px-2.5 rounded-lg border text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer shrink-0 disabled:opacity-50"
        >
          {loading ? <Loader2 size={13} className="animate-spin" /> : <RefreshCw size={13} />}
          <span className="hidden sm:inline">Atualizar</span>
        </button>
      </div>

      {/* Cards rápidos: USD, EUR, GBP */}
      <div className="grid grid-cols-3 gap-2">
        {["USD", "EUR", "GBP"].map((code) => {
          const valBRL = ratesInBRL[code] || 1;
          const oneBRLinCode = 1 / valBRL;
          const chg = Number(changes[code] || 0);
          return (
            <div
              key={code}
              className={`p-2.5 rounded-xl border min-w-0 ${
                isDark ? "bg-[#111815] border-white/10" : "bg-zinc-50 border-zinc-200"
              }`}
            >
              <div className="flex items-center justify-between gap-1">
                <span className="text-[10px] font-extrabold text-emerald-400">{code}</span>
                {chg !== 0 && (
                  <span className={`text-[9px] font-bold ${chg > 0 ? "text-emerald-400" : "text-rose-400"}`}>
                    {chg > 0 ? "+" : ""}{chg.toFixed(1)}%
                  </span>
                )}
              </div>
              <p className="text-xs font-extrabold mt-1 truncate">
                {fmtVal(valBRL, "BRL")}
              </p>
              <p className="text-[9.5px] opacity-65 truncate">
                R$ 1 = {CURRENCY_META[code].symbol} {oneBRLinCode.toFixed(2).replace(".", ",")}
              </p>
            </div>
          );
        })}
      </div>

      {/* Conversor rápido bidirecional */}
      <div className={`p-3 rounded-xl border space-y-2.5 ${isDark ? "bg-[#111815] border-white/10" : "bg-zinc-50 border-zinc-200"}`}>
        <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto_1fr] gap-2 items-end">
          <div className="min-w-0">
            <label className="text-[10px] font-semibold opacity-70 block mb-1">Valor & origem</label>
            <div className="flex gap-1.5">
              <input
                type="number"
                step="0.01"
                min="0"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="flex-1 min-w-0 h-9 px-2.5 rounded-lg border text-xs font-bold focus:outline-none"
                placeholder="1,00"
              />
              <div className="w-[88px] shrink-0"><FinanSyncSelect value={fromCurr}
                onChange={(e) => setFromCurr(e.target.value)}
                className="w-full h-9 px-2.5 rounded-lg border text-xs font-bold focus:outline-none" menuClassName="min-w-[115px] right-0 left-auto">
                {Object.keys(CURRENCY_META).map((k) => (
                  <option key={k} value={k}>{k}</option>
                ))}
              </FinanSyncSelect></div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              const tmp = fromCurr;
              setFromCurr(toCurr);
              setToCurr(tmp);
            }}
            title="Inverter moedas"
            className="h-9 px-3 rounded-lg border inline-flex items-center justify-center cursor-pointer mx-auto sm:mx-0"
          >
            <ArrowLeftRight size={14} className="text-emerald-400" />
          </button>

          <div className="min-w-0">
            <label className="text-[10px] font-semibold opacity-70 block mb-1">Converter para</label>
            <FinanSyncSelect
              value={toCurr}
              onChange={(e) => setToCurr(e.target.value)}
              className="w-full h-9 px-2.5 rounded-lg border text-xs font-bold focus:outline-none"
            >
              {Object.keys(CURRENCY_META).map((k) => (
                <option key={k} value={k}>{k} — {CURRENCY_META[k].name}</option>
              ))}
            </FinanSyncSelect>
          </div>
        </div>

        <div className="flex items-center justify-between pt-2 border-t border-white/10 gap-2">
          <span className="text-[11px] opacity-70 truncate">
            {fmtVal(numAmount, fromCurr)} equivale a:
          </span>
          <span className="text-sm sm:text-base font-extrabold text-emerald-400 whitespace-nowrap">
            {fmtVal(converted, toCurr)}
          </span>
        </div>
      </div>
    </div>
  );
}
