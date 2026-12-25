import React, { useEffect, useMemo, useRef, useState } from "react";
import { Check, ChevronDown } from "lucide-react";

function flattenOptions(children) {
  const out = [];
  React.Children.forEach(children, (child) => {
    if (!child) return;
    if (Array.isArray(child)) {
      out.push(...flattenOptions(child));
      return;
    }
    if (React.isValidElement(child) && child.type === "option") {
      const val =
        child.props.value !== undefined
          ? child.props.value
          : String(child.props.children ?? "");
      out.push({
        value: val,
        label: child.props.children ?? String(val),
        disabled: Boolean(child.props.disabled)
      });
    } else if (React.isValidElement(child) && child.props?.children) {
      out.push(...flattenOptions(child.props.children));
    }
  });
  return out;
}

export function FinanSyncSelect({
  value,
  onChange,
  options,
  children,
  className = "",
  style,
  name,
  disabled = false,
  placeholder = "Selecione...",
  menuClassName = ""
}) {
  const [open, setOpen] = useState(false);
  const [openUp, setOpenUp] = useState(false);
  const wrapRef = useRef(null);
  const activeRef = useRef(null);

  const items = useMemo(() => {
    if (Array.isArray(options) && options.length > 0) return options;
    return flattenOptions(children);
  }, [options, children]);

  const current = items.find((o) => String(o.value) === String(value));

  useEffect(() => {
    if (!open) return;
    function onOutside(e) {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) setOpen(false);
    }
    function onKey(e) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", onOutside);
    document.addEventListener("touchstart", onOutside);
    document.addEventListener("keydown", onKey);
    const t = setTimeout(() => {
      activeRef.current?.scrollIntoView({ block: "nearest" });
    }, 10);
    return () => {
      document.removeEventListener("mousedown", onOutside);
      document.removeEventListener("touchstart", onOutside);
      document.removeEventListener("keydown", onKey);
      clearTimeout(t);
    };
  }, [open]);

  function toggleOpen() {
    if (disabled) return;
    if (!open && wrapRef.current) {
      const rect = wrapRef.current.getBoundingClientRect();
      const spaceBelow = window.innerHeight - rect.bottom;
      setOpenUp(spaceBelow < 230 && rect.top > 230);
    }
    setOpen((p) => !p);
  }

  function handleSelect(val) {
    setOpen(false);
    if (typeof onChange === "function") {
      onChange({
        target: { value: val, name: name || "" },
        currentTarget: { value: val, name: name || "" }
      });
    }
  }

  const isLight =
    typeof document !== "undefined" &&
    document.documentElement.dataset.theme === "light";

  return (
    <div ref={wrapRef} className="relative w-full min-w-0">
      <button
        type="button"
        disabled={disabled}
        onClick={toggleOpen}
        style={style}
        className={`${className} flex items-center justify-between gap-2 text-left cursor-pointer transition box-border ${
          open ? "border-emerald-500 ring-1 ring-emerald-500/30" : ""
        } ${disabled ? "opacity-50 cursor-not-allowed" : ""}`}
      >
        <span className="truncate min-w-0 flex-1">
          {current ? current.label : <span className="opacity-50">{placeholder}</span>}
        </span>
        <ChevronDown
          size={14}
          className={`shrink-0 transition-transform duration-150 ${
            open ? "rotate-180 text-emerald-400" : "opacity-75"
          }`}
        />
      </button>

      {open && (
        <div
          className={`absolute left-0 right-0 z-[95] min-w-[130px] max-h-60 overflow-y-auto rounded-2xl border p-1.5 shadow-2xl space-y-0.5 ${
            openUp ? "bottom-full mb-1.5" : "top-full mt-1.5"
          } ${
            isLight
              ? "bg-white border-zinc-200 text-zinc-900"
              : "bg-[#121916] border-[#2A3832] text-[#EAE6DC]"
          } ${menuClassName}`}
        >
          {items.map((opt, idx) => {
            const active = String(opt.value) === String(value);
            return (
              <button
                key={`${String(opt.value)}-${idx}`}
                ref={active ? activeRef : null}
                type="button"
                disabled={opt.disabled}
                onClick={() => handleSelect(opt.value)}
                className={`w-full px-3 py-2 rounded-xl text-xs font-semibold flex items-center justify-between gap-2 text-left transition cursor-pointer border-0 disabled:opacity-40 ${
                  active
                    ? "bg-emerald-500/15 text-emerald-400 font-bold"
                    : isLight
                    ? "bg-transparent text-zinc-800 hover:bg-zinc-100"
                    : "bg-transparent text-[#EAE6DC] hover:bg-white/5"
                }`}
              >
                <span className="truncate">{opt.label}</span>
                {active && <Check size={14} className="text-emerald-400 shrink-0" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
