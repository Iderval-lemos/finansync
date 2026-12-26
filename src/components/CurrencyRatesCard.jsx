import React, { useEffect, useMemo, useState } from "react";
import { ArrowLeftRight, ChevronDown, ChevronUp, Coins, Loader2, RefreshCw } from "lucide-react";
import { FinanSyncSelect } from "./FinanSyncSelect";

const CURRENCY_META = {
  BRL: { name: "Real Brasileiro", short: "Real", symbol: "R$" },
  USD: { name: "Dólar Americano", short: "Dólar", symbol: "US$" },
  EUR: { name: "Euro", short: "Euro", symbol: "€" },
  GBP: { name: "Libra Esterlina", short: "Libra", symbol: "£" },
  JPY: { name: "Iene Japonês", short: "Iene", symbol: "¥" },
  CHF: { name: "Franco Suíço", short: "Franco", symbol: "CHF" },
  CAD: { name: "Dólar Canadense", short: "Dól. Can.", symbol: "C$" },
  AUD: { name: "Dólar Australiano", short: "Dól. Aus.", symbol: "A$" },
  CNY: { name: "Yuan Chinês", short: "Yuan", symbol: "¥" },
  ARS: { name: "Peso Argentino", short: "Peso Arg.", symbol: "$" }
};

const FOREIGN_CODES = ["USD", "EUR", "GBP", "JPY", "CHF", "CAD", "AUD", "CNY", "ARS"];
const ALL_CODES = ["BRL", ...FOREIGN_CODES];

const DEFAULT_RATES_BRL = {
  BRL: 1,
  USD: 5.5,
  EUR: 6.0,
  GBP: 7.0,
  JPY: 0.036,
  CHF: 6.3,
  CAD: 3.9,
  AUD: 3.5,
  CNY: 0.76,
  ARS: 0.005
};

const CACHE_KEY = "finansync_fx_rates_v2";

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
  const [ratesInBRL, setRatesInBRL] = useState({ ...DEFAULT_RATES_BRL, ...(cached?.ratesInBRL || {}) });
  const [changes, setChanges] = useState(cached?.changes || {});
  const [updatedAt, setUpdatedAt] = useState(cached?.updatedAt || null);
  const [loading, setLoading] = useState(false);
  const [isFallback, setIsFallback] = useState(!cached);
  const [showAll, setShowAll] = useState(false);

  const [amount, setAmount] = useState("1");
  const [fromCurr, setFromCurr] = useState("BRL");
  const [toCurr, setToCurr] = useState("USD");

  async function fetchRates(silent = false) {
    if (!silent) setLoading(true);
    try {
      const pairs = FOREIGN_CODES.map((c) => `${c}-BRL`).join(",");
      const res = await fetch(`https://economia.awesomeapi.com.br/last/${pairs}`);
      if (!res.ok) throw new Error("awesomeapi_fail");
      const data = await res.json();

      const nextRates = { ...DEFAULT_RATES_BRL, ...ratesInBRL, BRL: 1 };
      const nextChanges = { ...changes };
      for (const code of FOREIGN_CODES) {
        const entry = data?.[`${code}BRL`];
        if (entry?.bid && Number(entry.bid) > 0) {
          nextRates[code] = Number(entry.bid);
          nextChanges[code] = Number(entry.pctChange || 0);
        }
      }
      const stamp = new Date().toISOString();
      setRatesInBRL(nextRates);
      setChanges(nextChanges);
      setUpdatedAt(stamp);
      setIsFallback(false);
      try {
        localStorage.setItem(
          CACHE_KEY,
          JSON.stringify({ ratesInBRL: nextRates, changes: nextChanges, updatedAt: stamp })
        );
      } catch {}
    } catch {
      try {
        const res2 = await fetch(
          "https://api.frankfurter.app/latest?from=BRL&to=USD,EUR,GBP,JPY,CHF,CAD,AUD,CNY"
        );
        if (!res2.ok) throw new Error("frankfurter_fail");
        const d2 = await res2.json();
        const nextRates = { ...DEFAULT_RATES_BRL, ...ratesInBRL, BRL: 1 };
        for (const [k, v] of Object.entries(d2?.rates || {})) {
          if (Number(v) > 0) nextRates[k] = 1 / Number(v);
        }
        const stamp = new Date().toISOString();
        setRatesInBRL(nextRates);
        setUpdatedAt(stamp);
        setIsFallback(false);
        try {
          localStorage.setItem(
            CACHE_KEY,
            JSON.stringify({ ratesInBRL: nextRates, changes: {}, updatedAt: stamp })
          );
        } catch {}
      } catch {
        setIsFallback(true);
      }
    } finally {
      if (!silent) setLoading(false);
    }
  }

  useEffect(() => {
    fetchRates(false);
    const intervalId = setInterval(() => {
      if (!document.hidden && navigator.onLine) {
        fetchRates(true);
      }
    }, 60000);
    const onOnline = () => fetchRates(true);
    window.addEventListener("online", onOnline);
    return () => {
      clearInterval(intervalId);
      window.removeEventListener("online", onOnline);
    };
  }, []);

  const numAmount = Number(String(amount || "0").replace(",", ".")) || 0;
  const valueInBRL = numAmount * (ratesInBRL[fromCurr] || 1);
  const converted = valueInBRL / (ratesInBRL[toCurr] || 1);

  function fmtVal(val, curr) {
    const abs = Math.abs(Number(val || 0));
    const decimals = abs > 0 && abs < 0.05 ? 4 : abs > 0 && abs < 0.5 ? 3 : 2;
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

  function fmtRateShort(val) {
    if (val >= 10) return val.toFixed(1).replace(".", ",");
    if (val >= 0.5) return val.toFixed(2).replace(".", ",");
    if (val >= 0.05) return val.toFixed(3).replace(".", ",");
    return val.toFixed(4).replace(".", ",");
  }

  const updatedLabel = useMemo(() => {
    if (!updatedAt) return "Estimativa offline";
    const d = new Date(updatedAt);
    return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
  }, [updatedAt]);

  const visibleCards = showAll ? FOREIGN_CODES : ["USD", "EUR", "GBP"];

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
            <h4 className="text-xs sm:text-sm font-bold truncate">
              Cotação & Conversor (10 moedas)
            </h4>
            <p className="text-[10px] opacity-65 truncate">
              {isFallback ? "Sem conexão — última referência" : `Auto 1 min • Atualizado às ${updatedLabel}`}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => fetchRates(false)}
          disabled={loading}
          title="Atualizar cotação"
          className="h-8 px-2.5 rounded-lg border text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer shrink-0 disabled:opacity-50"
        >
          {loading ? <Loader2 size={13} className="animate-spin" /> : <RefreshCw size={13} />}
          <span className="hidden sm:inline">Atualizar</span>
        </button>
      </div>

      {/* Cards de cotação (USD, EUR, GBP por padrão ou todas as 9 moedas estrangeiras) */}
      <div className="space-y-2">
        <div className="grid grid-cols-3 gap-2">
          {visibleCards.map((code) => {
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
                <p className="text-xs font-extrabold mt-0.5 truncate">
                  {fmtVal(valBRL, "BRL")}
                </p>
                <p className="text-[9.5px] opacity-65 truncate">
                  R$ 1 = {CURRENCY_META[code].symbol} {fmtRateShort(oneBRLinCode)}
                </p>
              </div>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => setShowAll((p) => !p)}
          className="w-full h-8 rounded-lg border text-[11px] font-semibold inline-flex items-center justify-center gap-1 cursor-pointer transition"
        >
          {showAll ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
          <span>{showAll ? "Mostrar menos" : "Ver todas as 9 cotações"}</span>
        </button>
      </div>

      {/* Conversor rápido bidirecional com as 10 moedas (incluindo BRL) */}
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
              <div className="w-[88px] shrink-0">
                <FinanSyncSelect
                  value={fromCurr}
                  onChange={(e) => setFromCurr(e.target.value)}
                  className="w-full h-9 px-2.5 rounded-lg border text-xs font-bold focus:outline-none"
                  menuClassName="min-w-[140px] right-0 left-auto"
                >
                  {ALL_CODES.map((k) => (
                    <option key={k} value={k}>
                      {k} — {CURRENCY_META[k].short}
                    </option>
                  ))}
                </FinanSyncSelect>
              </div>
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
              {ALL_CODES.map((k) => (
                <option key={k} value={k}>
                  {k} — {CURRENCY_META[k].name}
                </option>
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
