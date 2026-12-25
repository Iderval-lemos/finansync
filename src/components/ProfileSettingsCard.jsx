import React, { useEffect, useState } from "react";
import {
  Calendar,
  CheckCircle2,
  Coins,
  Edit3,
  Loader2,
  PiggyBank,
  Save,
  ShieldCheck,
  Target,
  TrendingUp,
  User,
  X
} from "lucide-react";

const CURRENCIES = [
  { value: "BRL", label: "Real Brasileiro (R$)" },
  { value: "USD", label: "Dólar Americano (US$)" },
  { value: "EUR", label: "Euro (€)" }
];

const GOALS = [
  "Controlar gastos do mês",
  "Montar reserva de emergência",
  "Sair das dívidas",
  "Investir e fazer o dinheiro render",
  "Planejar viagem ou grande compra"
];

function getInitials(name, email) {
  const base = String(name || email || "U").trim();
  const parts = base.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  return base.slice(0, 2).toUpperCase();
}

function currencySymbol(code) {
  if (code === "USD") return "US$";
  if (code === "EUR") return "€";
  return "R$";
}

function formatIncome(val, curr) {
  const num = Number(val);
  if (!val || Number.isNaN(num) || num <= 0) return "Não informado";
  try {
    return num.toLocaleString("pt-BR", {
      style: "currency",
      currency: curr || "BRL"
    });
  } catch {
    return `${currencySymbol(curr)} ${num.toFixed(2)}`;
  }
}

export function ProfileSettingsCard({
  currentUser,
  session,
  supabase,
  isDark = true,
  showToast
}) {
  const uid = session?.user?.id || currentUser?.id || "";
  const email = session?.user?.email || currentUser?.email || "";
  const isVerified = Boolean(session?.user?.email_confirmed_at);

  const storageKey = uid ? `finansync_profile_meta_${uid}` : null;

  function loadInitialProfile() {
    const meta = session?.user?.user_metadata?.financial_profile || {};
    let local = {};
    if (storageKey) {
      try {
        local = JSON.parse(localStorage.getItem(storageKey) || "{}") || {};
      } catch {
        local = {};
      }
    }
    const merged = { ...local, ...meta };
    return {
      displayName: merged.displayName || currentUser?.name || session?.user?.user_metadata?.name || "",
      currency: merged.currency || "BRL",
      payDay: merged.payDay || "5",
      monthlyIncome: merged.monthlyIncome || "",
      savingsGoalPct: merged.savingsGoalPct ?? "20",
      financialGoal: merged.financialGoal || GOALS[0]
    };
  }

  const [profile, setProfile] = useState(loadInitialProfile);
  const [draft, setDraft] = useState(loadInitialProfile);
  const [isEditing, setIsEditing] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const fresh = loadInitialProfile();
    setProfile(fresh);
    if (!isEditing) setDraft(fresh);
  }, [uid, session?.user?.user_metadata?.financial_profile]);

  function startEditing() {
    setDraft({ ...profile });
    setIsEditing(true);
  }

  function cancelEditing() {
    setDraft({ ...profile });
    setIsEditing(false);
  }

  async function handleSave(e) {
    e?.preventDefault?.();
    const cleaned = {
      displayName: String(draft.displayName || "").trim() || currentUser?.name || "Usuário",
      currency: draft.currency || "BRL",
      payDay: String(Math.max(1, Math.min(31, Number(draft.payDay) || 5))),
      monthlyIncome: draft.monthlyIncome === "" ? "" : String(Math.max(0, Number(draft.monthlyIncome) || 0)),
      savingsGoalPct: String(Math.max(0, Math.min(90, Number(draft.savingsGoalPct) || 0))),
      financialGoal: draft.financialGoal || GOALS[0]
    };

    setSaving(true);
    try {
      if (storageKey) {
        try {
          localStorage.setItem(storageKey, JSON.stringify(cleaned));
        } catch {}
      }
      if (supabase && session?.user) {
        await supabase.auth.updateUser({
          data: {
            name: cleaned.displayName,
            financial_profile: cleaned
          }
        });
      }
      setProfile(cleaned);
      setDraft(cleaned);
      setIsEditing(false);
      showToast?.("Configurações do perfil salvas com sucesso!");
    } catch {
      showToast?.("Erro ao salvar perfil. Tente novamente.");
    } finally {
      setSaving(false);
    }
  }

  const currencyLabel = CURRENCIES.find((c) => c.value === profile.currency)?.label || "Real Brasileiro (R$)";

  return (
    <div
      className={`border rounded-2xl p-5 space-y-4 ${
        isDark
          ? "bg-[#151D1A] border-[#26342E] text-[#EAE6DC]"
          : "bg-white border-zinc-200 text-zinc-900"
      }`}
    >
      {/* Topo do Perfil */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/10 pb-4">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-12 h-12 rounded-2xl bg-emerald-500/15 border border-emerald-500/40 text-emerald-400 font-extrabold text-sm flex items-center justify-center shrink-0">
            {getInitials(profile.displayName, email)}
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-sm sm:text-base font-extrabold truncate">
                {profile.displayName || "Seu Perfil"}
              </h3>
              {isVerified && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 text-[10px] font-bold">
                  <ShieldCheck size={11} /> Verificado
                </span>
              )}
            </div>
            <p className="text-xs opacity-65 truncate">{email || "Conta FinanSync"}</p>
          </div>
        </div>

        {!isEditing && (
          <button
            type="button"
            onClick={startEditing}
            className="h-9 px-3.5 rounded-xl border border-emerald-500/40 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 text-xs font-bold inline-flex items-center justify-center gap-1.5 transition cursor-pointer shrink-0"
          >
            <Edit3 size={14} />
            <span>Editar perfil</span>
          </button>
        )}
      </div>

      {/* MODO VISUALIZAÇÃO (somente leitura — nenhuma caixinha editável exposta!) */}
      {!isEditing ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
          <div className={`p-3 rounded-xl border ${isDark ? "bg-[#111815] border-white/10" : "bg-zinc-50 border-zinc-200"}`}>
            <span className="text-[10px] uppercase tracking-wider opacity-60 flex items-center gap-1">
              <User size={11} className="text-emerald-400" /> Nome de exibição
            </span>
            <p className="font-bold mt-1 truncate">{profile.displayName || "Não informado"}</p>
          </div>

          <div className={`p-3 rounded-xl border ${isDark ? "bg-[#111815] border-white/10" : "bg-zinc-50 border-zinc-200"}`}>
            <span className="text-[10px] uppercase tracking-wider opacity-60 flex items-center gap-1">
              <Coins size={11} className="text-emerald-400" /> Moeda principal
            </span>
            <p className="font-bold mt-1 truncate">{currencyLabel}</p>
          </div>

          <div className={`p-3 rounded-xl border ${isDark ? "bg-[#111815] border-white/10" : "bg-zinc-50 border-zinc-200"}`}>
            <span className="text-[10px] uppercase tracking-wider opacity-60 flex items-center gap-1">
              <Calendar size={11} className="text-emerald-400" /> Dia de recebimento
            </span>
            <p className="font-bold mt-1">Todo dia {profile.payDay || "5"}</p>
          </div>

          <div className={`p-3 rounded-xl border ${isDark ? "bg-[#111815] border-white/10" : "bg-zinc-50 border-zinc-200"}`}>
            <span className="text-[10px] uppercase tracking-wider opacity-60 flex items-center gap-1">
              <TrendingUp size={11} className="text-emerald-400" /> Renda de referência
            </span>
            <p className="font-bold mt-1">{formatIncome(profile.monthlyIncome, profile.currency)}</p>
          </div>

          <div className={`p-3 rounded-xl border ${isDark ? "bg-[#111815] border-white/10" : "bg-zinc-50 border-zinc-200"}`}>
            <span className="text-[10px] uppercase tracking-wider opacity-60 flex items-center gap-1">
              <PiggyBank size={11} className="text-emerald-400" /> Meta de economia
            </span>
            <p className="font-bold mt-1 text-emerald-400">{profile.savingsGoalPct || "20"}% da renda/mês</p>
          </div>

          <div className={`p-3 rounded-xl border ${isDark ? "bg-[#111815] border-white/10" : "bg-zinc-50 border-zinc-200"}`}>
            <span className="text-[10px] uppercase tracking-wider opacity-60 flex items-center gap-1">
              <Target size={11} className="text-emerald-400" /> Objetivo principal
            </span>
            <p className="font-bold mt-1 truncate">{profile.financialGoal || GOALS[0]}</p>
          </div>
        </div>
      ) : (
        /* MODO EDIÇÃO (aberto apenas ao clicar em "Editar perfil") */
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            <div>
              <label className="text-xs font-semibold block mb-1.5 opacity-85">Nome de exibição</label>
              <input
                type="text"
                placeholder="Seu nome"
                value={draft.displayName}
                onChange={(e) => setDraft({ ...draft, displayName: e.target.value })}
                className="w-full h-10 px-3 rounded-xl border text-xs font-medium focus:outline-none"
                required
              />
            </div>

            <div>
              <label className="text-xs font-semibold block mb-1.5 opacity-85">Moeda principal</label>
              <select
                value={draft.currency}
                onChange={(e) => setDraft({ ...draft, currency: e.target.value })}
                className="w-full h-10 px-3 rounded-xl border text-xs font-medium focus:outline-none"
              >
                {CURRENCIES.map((c) => (
                  <option key={c.value} value={c.value}>{c.label}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-xs font-semibold block mb-1.5 opacity-85">Dia de recebimento</label>
              <input
                type="number"
                min="1"
                max="31"
                placeholder="Ex.: 5"
                value={draft.payDay}
                onChange={(e) => setDraft({ ...draft, payDay: e.target.value })}
                className="w-full h-10 px-3 rounded-xl border text-xs font-medium focus:outline-none"
              />
            </div>

            <div>
              <label className="text-xs font-semibold block mb-1.5 opacity-85">Renda mensal de referência ({currencySymbol(draft.currency)})</label>
              <input
                type="number"
                step="0.01"
                min="0"
                placeholder="Opcional"
                value={draft.monthlyIncome}
                onChange={(e) => setDraft({ ...draft, monthlyIncome: e.target.value })}
                className="w-full h-10 px-3 rounded-xl border text-xs font-medium focus:outline-none"
              />
            </div>

            <div>
              <label className="text-xs font-semibold block mb-1.5 opacity-85">Meta de economia mensal (%)</label>
              <input
                type="number"
                min="0"
                max="90"
                placeholder="Ex.: 20"
                value={draft.savingsGoalPct}
                onChange={(e) => setDraft({ ...draft, savingsGoalPct: e.target.value })}
                className="w-full h-10 px-3 rounded-xl border text-xs font-medium focus:outline-none"
              />
            </div>

            <div>
              <label className="text-xs font-semibold block mb-1.5 opacity-85">Objetivo principal</label>
              <select
                value={draft.financialGoal}
                onChange={(e) => setDraft({ ...draft, financialGoal: e.target.value })}
                className="w-full h-10 px-3 rounded-xl border text-xs font-medium focus:outline-none"
              >
                {GOALS.map((g) => (
                  <option key={g} value={g}>{g}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-white/10">
            <button
              type="button"
              onClick={cancelEditing}
              className="h-10 px-4 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <X size={14} />
              <span>Cancelar</span>
            </button>

            <button
              type="submit"
              disabled={saving}
              className="h-10 px-5 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-60 text-[#0F1412] text-xs font-extrabold inline-flex items-center gap-1.5 transition cursor-pointer shadow-md shadow-emerald-500/20"
            >
              {saving ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
              <span>Salvar configurações</span>
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
