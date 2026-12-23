import React, { useState } from "react";
import { Calendar, ChevronLeft, ChevronRight } from "lucide-react";

export function FinanSyncDatePicker({ value, onChange, placeholder = "DD/MM/AAAA" }) {
  const [open, setOpen] = useState(false);

  const MONTHS_NAMES = [
    "Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho",
    "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"
  ];

  function parseInitial() {
    if (!value) return new Date();
    if (typeof value === "string") {
      const parts = value.split("-");
      if (parts.length === 3) return new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
      const brParts = value.split("/");
      if (brParts.length === 3) return new Date(Number(brParts[2]), Number(brParts[1]) - 1, Number(brParts[0]));
    }
    const d = new Date(value);
    return isNaN(d.getTime()) ? new Date() : d;
  }

  const initialDate = parseInitial();
  const [viewYear, setViewYear] = useState(initialDate.getFullYear());
  const [viewMonth, setViewMonth] = useState(initialDate.getMonth());

  let displayValue = "";
  if (value) {
    if (typeof value === "string" && value.includes("-")) {
      const [y, m, d] = value.split("-");
      displayValue = `${d.padStart(2, "0")}/${m.padStart(2, "0")}/${y}`;
    } else if (typeof value === "string" && value.includes("/")) {
      displayValue = value;
    }
  }

  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
  const firstDayOfWeek = new Date(viewYear, viewMonth, 1).getDay();
  const prevMonthDays = new Date(viewYear, viewMonth, 0).getDate();

  function triggerChange(val) {
    if (typeof onChange === "function") {
      onChange({ target: { value: val }, currentTarget: { value: val } });
    }
    setOpen(false);
  }

  function isSelected(day) {
    if (!value) return false;
    let y = 0, m = 0, d = 0;
    if (typeof value === "string" && value.includes("-")) {
      const parts = value.split("-");
      y = Number(parts[0]);
      m = Number(parts[1]) - 1;
      d = Number(parts[2]);
    } else if (typeof value === "string" && value.includes("/")) {
      const parts = value.split("/");
      y = Number(parts[2]);
      m = Number(parts[1]) - 1;
      d = Number(parts[0]);
    }
    return y === viewYear && m === viewMonth && d === day;
  }

  const today = new Date();
  const isToday = (day) => today.getFullYear() === viewYear && today.getMonth() === viewMonth && today.getDate() === day;

  return (
    <div className="relative w-full">
      <button
        type="button"
        onClick={() => setOpen((p) => !p)}
        className={`w-full h-11 px-3.5 rounded-xl border border-white/10 bg-zinc-900/90 text-left flex items-center justify-between text-sm transition focus:outline-none focus:border-emerald-500 hover:border-white/20 ${
          open ? "border-emerald-500 shadow-sm shadow-emerald-500/20" : ""
        }`}
      >
        <span className={displayValue ? "text-white font-medium" : "text-zinc-500"}>
          {displayValue || placeholder}
        </span>
        <Calendar size={18} className="text-emerald-400 shrink-0" />
      </button>

      {open && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
          <div className="absolute left-0 bottom-full mb-2 z-50 w-full min-w-[280px] max-w-xs p-4 rounded-2xl border border-white/10 bg-zinc-950 shadow-2xl space-y-3.5 text-white select-none">
            <div className="flex items-center justify-between border-b border-white/10 pb-2.5">
              <span className="text-sm font-bold text-white">
                {MONTHS_NAMES[viewMonth]} <span className="text-emerald-400">{viewYear}</span>
              </span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => {
                    if (viewMonth === 0) { setViewMonth(11); setViewYear((y) => y - 1); }
                    else { setViewMonth((m) => m - 1); }
                  }}
                  className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-white/10 transition"
                >
                  <ChevronLeft size={16} />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (viewMonth === 11) { setViewMonth(0); setViewYear((y) => y + 1); }
                    else { setViewMonth((m) => m + 1); }
                  }}
                  className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-white/10 transition"
                >
                  <ChevronRight size={16} />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-semibold text-zinc-500">
              <span>D</span><span>S</span><span>T</span><span>Q</span><span>Q</span><span>S</span><span>S</span>
            </div>

            <div className="grid grid-cols-7 gap-1 text-center">
              {Array.from({ length: firstDayOfWeek }).map((_, i) => (
                <div key={"prev-" + i} className="h-8 flex items-center justify-center text-[11px] text-zinc-600 opacity-30">
                  {prevMonthDays - firstDayOfWeek + i + 1}
                </div>
              ))}
              {Array.from({ length: daysInMonth }).map((_, i) => {
                const day = i + 1;
                const sel = isSelected(day);
                const tod = isToday(day);

                return (
                  <button
                    key={day}
                    type="button"
                    onClick={() => {
                      const fM = String(viewMonth + 1).padStart(2, "0");
                      const fD = String(day).padStart(2, "0");
                      triggerChange(`${viewYear}-${fM}-${fD}`);
                    }}
                    className={`h-8 w-8 mx-auto rounded-xl flex items-center justify-center text-xs font-semibold transition ${
                      sel
                        ? "bg-emerald-500 text-black font-extrabold shadow-md shadow-emerald-500/30 border border-emerald-400"
                        : tod
                        ? "border border-emerald-500/50 text-emerald-400 bg-emerald-500/10 hover:bg-emerald-500/20"
                        : "text-zinc-200 hover:bg-white/10 hover:text-white"
                    }`}
                  >
                    {day}
                  </button>
                );
              })}
            </div>

            <div className="pt-2.5 border-t border-white/10 flex items-center justify-between text-xs">
              <button type="button" onClick={() => triggerChange("")} className="text-zinc-400 hover:text-rose-400 transition font-medium">
                Limpar
              </button>
              <button
                type="button"
                onClick={() => {
                  const now = new Date();
                  const fM = String(now.getMonth() + 1).padStart(2, "0");
                  const fD = String(now.getDate()).padStart(2, "0");
                  setViewYear(now.getFullYear());
                  setViewMonth(now.getMonth());
                  triggerChange(`${now.getFullYear()}-${fM}-${fD}`);
                }}
                className="text-emerald-400 hover:underline font-bold transition"
              >
                Hoje
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
