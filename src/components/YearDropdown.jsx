import React, { useEffect, useMemo, useRef, useState } from "react";
import { Check, ChevronDown } from "lucide-react";

export function YearDropdown({ value, onChange, isDark = true }) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef(null);
  const activeItemRef = useRef(null);

  const years = useMemo(() => {
    const start = Math.min(2024, Number(value) || 2024);
    const list = [];
    for (let y = start; y <= 2100; y++) list.push(y);
    return list;
  }, [value]);

  useEffect(() => {
    if (!open) return;
    function handleOutside(e) {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("touchstart", handleOutside);
    const t = setTimeout(() => {
      activeItemRef.current?.scrollIntoView({ block: "center" });
    }, 10);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("touchstart", handleOutside);
      clearTimeout(t);
    };
  }, [open]);

  return (
    <div ref={wrapRef} className="relative shrink-0">
      <button
        type="button"
        onClick={() => setOpen((p) => !p)}
        aria-label="Ano de referência"
        style={{ height: "32px", minHeight: "32px", maxHeight: "32px" }}
        className={`shrink-0 h-8 w-[76px] px-2.5 rounded-lg border text-[11px] sm:text-xs font-bold leading-none inline-flex items-center justify-between gap-1 cursor-pointer transition box-border ${
          open ? "border-emerald-500 ring-1 ring-emerald-500/30" : ""
        }`}
      >
        <span>{value}</span>
        <ChevronDown
          size={13}
          className={`shrink-0 transition-transform ${open ? "rotate-180 text-emerald-400" : "opacity-75"}`}
        />
      </button>

      {open && (
        <div
          className={`absolute right-0 top-full mt-1.5 z-[70] w-28 max-h-64 overflow-y-auto rounded-2xl border p-1.5 shadow-2xl space-y-0.5 ${
            isDark
              ? "bg-[#121916] border-[#2A3832] text-[#EAE6DC]"
              : "bg-white border-zinc-200 text-zinc-900"
          }`}
        >
          {years.map((yr) => {
            const active = Number(yr) === Number(value);
            return (
              <button
                key={yr}
                ref={active ? activeItemRef : null}
                type="button"
                onClick={() => {
                  onChange(yr);
                  setOpen(false);
                }}
                className={`w-full px-3 py-2 rounded-xl text-xs font-bold flex items-center justify-between transition cursor-pointer border-0 ${
                  active
                    ? "bg-emerald-500/15 text-emerald-400"
                    : isDark
                    ? "bg-transparent text-[#EAE6DC] hover:bg-white/5"
                    : "bg-transparent text-zinc-800 hover:bg-zinc-100"
                }`}
              >
                <span>{yr}</span>
                {active && <Check size={14} className="text-emerald-400 shrink-0" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
