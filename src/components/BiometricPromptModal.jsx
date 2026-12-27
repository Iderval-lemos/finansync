import React, { useEffect, useState } from "react";
import { Fingerprint, Loader2, ShieldCheck, X } from "lucide-react";

export function BiometricEnrollModal({ open, email, loading, error, onEnable, onDismiss }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[92] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
      <div className="w-full max-w-[360px] rounded-3xl border border-[#2A3832] bg-[#121916] p-6 shadow-2xl text-center space-y-4 text-[#EAE6DC]">
        <div className="flex justify-end -mt-2 -mr-2">
          <button
            type="button"
            onClick={onDismiss}
            className="p-1.5 rounded-lg text-zinc-400 hover:text-white cursor-pointer bg-transparent border-0"
          >
            <X size={16} />
          </button>
        </div>
        <div className="w-16 h-16 rounded-2xl mx-auto bg-emerald-500/15 border border-emerald-500/40 text-emerald-400 flex items-center justify-center shadow-lg shadow-emerald-500/20 -mt-3">
          <Fingerprint size={34} />
        </div>
        <div className="space-y-1.5">
          <h3 className="text-base font-extrabold">Habilitar acesso por digital?</h3>
          <p className="text-xs opacity-75 leading-relaxed">
            Da próxima vez, entre no FinanSync apenas tocando sua digital — sem precisar digitar e-mail e senha de{" "}
            <strong className="text-emerald-300">{email}</strong>.
          </p>
        </div>
        {error && (
          <div className="p-2.5 rounded-xl border border-rose-500/30 bg-rose-500/10 text-xs text-rose-300">
            {error}
          </div>
        )}
        <div className="space-y-2 pt-1">
          <button
            type="button"
            disabled={loading}
            onClick={onEnable}
            className="w-full h-11 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-[#0F1412] font-extrabold text-sm flex items-center justify-center gap-2 transition cursor-pointer disabled:opacity-60"
          >
            {loading ? <Loader2 size={16} className="animate-spin" /> : <Fingerprint size={17} />}
            <span>{loading ? "Validando..." : "Habilitar digital"}</span>
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={onDismiss}
            className="w-full h-10 rounded-xl border text-xs font-semibold opacity-80 hover:opacity-100 cursor-pointer"
          >
            Agora não
          </button>
        </div>
      </div>
    </div>
  );
}

export function BiometricAppLock({ open, email, onUnlock, onUsePassword }) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  async function tryUnlock() {
    if (busy) return;
    setErr("");
    setBusy(true);
    try {
      await onUnlock?.();
    } catch {
      setErr("Digital não reconhecida. Tente novamente ou entre com e-mail e senha.");
    } finally {
      setBusy(false);
    }
  }

  useEffect(() => {
    if (open) {
      const t = setTimeout(() => { tryUnlock(); }, 350);
      return () => clearTimeout(t);
    }
  }, [open]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[98] flex flex-col items-center justify-center p-6 select-none"
      style={{ backgroundColor: "#0F1412", color: "#EAE6DC" }}
    >
      <div className="w-full max-w-xs text-center space-y-6">
        <img
          src={`${import.meta.env.BASE_URL}logo-finansync.png?v=5`}
          alt="FinanSync"
          className="w-20 h-20 rounded-3xl mx-auto object-cover border border-emerald-500/40 shadow-xl shadow-emerald-500/25"
        />
        <div className="space-y-1">
          <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-emerald-400 flex items-center justify-center gap-1">
            <ShieldCheck size={13} /> Acesso protegido
          </p>
          <h2 className="text-xl font-extrabold">FinanSync</h2>
          {email && <p className="text-xs opacity-65 truncate">{email}</p>}
        </div>

        {err && (
          <div className="p-2.5 rounded-xl border border-rose-500/30 bg-rose-500/10 text-xs text-rose-300">
            {err}
          </div>
        )}

        <div className="space-y-2.5">
          <button
            type="button"
            disabled={busy}
            onClick={tryUnlock}
            className="w-full h-12 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-[#0F1412] font-extrabold text-sm flex items-center justify-center gap-2 transition cursor-pointer shadow-lg shadow-emerald-500/25 disabled:opacity-60"
          >
            {busy ? <Loader2 size={18} className="animate-spin" /> : <Fingerprint size={20} />}
            <span>{busy ? "Verificando..." : "Entrar com digital"}</span>
          </button>

          <button
            type="button"
            disabled={busy}
            onClick={onUsePassword}
            className="w-full h-10 rounded-xl border text-xs font-semibold opacity-85 hover:opacity-100 cursor-pointer"
          >
            Usar e-mail e senha
          </button>
        </div>
      </div>
    </div>
  );
}
