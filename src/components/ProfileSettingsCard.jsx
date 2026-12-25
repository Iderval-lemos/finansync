import { FinanSyncSelect } from "./FinanSyncSelect";
import React, { useEffect, useRef, useState } from "react";
import {
  Calendar,
  Camera,
  Coins,
  Edit3,
  Loader2,
  PiggyBank,
  Save,
  ShieldCheck,
  Target,
  Trash2,
  TrendingUp,
  User,
  X
} from "lucide-react";

const CURRENCIES = [
  { value: "BRL", label: "Real Brasileiro (R$)" },
  { value: "USD", label: "Dólar Americano (US$)" },
  { value: "EUR", label: "Euro (€)" }
];

const GENDERS = [
  "Masculino",
  "Feminino",
  "Outro",
  "Prefiro não informar"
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

// Corta centralizado em quadrado 256x256 e comprime leve (estilo WhatsApp)
function compressAvatarImage(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = reject;
    reader.onload = () => {
      const img = new Image();
      img.onerror = reject;
      img.onload = () => {
        const size = 256;
        const canvas = document.createElement("canvas");
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext("2d");
        const minSide = Math.min(img.width, img.height);
        const sx = (img.width - minSide) / 2;
        const sy = (img.height - minSide) / 2;
        ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
        resolve(canvas.toDataURL("image/jpeg", 0.82));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export function ProfileSettingsCard({
  currentUser,
  session,
  supabase,
  settings = {},
  isDark = true,
  showToast
}) {
  const uid = session?.user?.id || currentUser?.id || "";
  const email = session?.user?.email || currentUser?.email || "";
  const isVerified = Boolean(session?.user?.email_confirmed_at);

  const storageKey = uid ? `finansync_profile_meta_${uid}` : null;
  const avatarKey = uid ? `finansync_avatar_${uid}` : null;
  const fileInputRef = useRef(null);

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
      displayName:
        merged.displayName ||
        currentUser?.name ||
        session?.user?.user_metadata?.name ||
        "",
      gender:
        merged.gender ||
        session?.user?.user_metadata?.gender ||
        settings?.gender ||
        "Masculino",
      age:
        merged.age ??
        session?.user?.user_metadata?.age ??
        settings?.age ??
        "",
      currency: merged.currency || "BRL",
      payDay: merged.payDay || "5",
      monthlyIncome: merged.monthlyIncome || "",
      savingsGoalPct: merged.savingsGoalPct ?? "20",
      financialGoal: merged.financialGoal || GOALS[0]
    };
  }

  function loadInitialAvatar() {
    if (avatarKey) {
      try {
        const localAv = localStorage.getItem(avatarKey);
        if (localAv) return localAv;
      } catch {}
    }
    return session?.user?.user_metadata?.avatar_url || "";
  }

  const [profile, setProfile] = useState(loadInitialProfile);
  const [draft, setDraft] = useState(loadInitialProfile);
  const [avatarUrl, setAvatarUrl] = useState(loadInitialAvatar);
  const [isEditing, setIsEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);

  useEffect(() => {
    const fresh = loadInitialProfile();
    setProfile(fresh);
    if (!isEditing) setDraft(fresh);
    setAvatarUrl(loadInitialAvatar());
  }, [uid, session?.user?.user_metadata?.financial_profile]);

  async function handleAvatarChange(e) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      showToast?.("Selecione uma imagem válida (JPG, PNG ou WebP).");
      return;
    }

    setUploadingPhoto(true);
    try {
      const dataUrl = await compressAvatarImage(file);
      setAvatarUrl(dataUrl);
      if (avatarKey) {
        try {
          localStorage.setItem(avatarKey, dataUrl);
        } catch {}
      }

      // Tenta salvar também no Supabase Storage (bucket email-assets ou avatars) se permitido
      if (supabase && uid) {
        try {
          const blob = await (await fetch(dataUrl)).blob();
          const path = `avatars/${uid}.jpg`;
          const { error: upErr } = await supabase.storage
            .from("email-assets")
            .upload(path, blob, { upsert: true, contentType: "image/jpeg" });
          if (!upErr) {
            const { data: pub } = supabase.storage.from("email-assets").getPublicUrl(path);
            if (pub?.publicUrl) {
              const busted = `${pub.publicUrl}?t=${Date.now()}`;
              setAvatarUrl(busted);
              try { localStorage.setItem(avatarKey, busted); } catch {}
              await supabase.auth.updateUser({ data: { avatar_url: busted } });
            }
          }
        } catch {}
      }

      showToast?.("Foto de perfil atualizada!");
    } catch {
      showToast?.("Não foi possível carregar essa imagem.");
    } finally {
      setUploadingPhoto(false);
    }
  }

  async function handleRemoveAvatar() {
    setAvatarUrl("");
    if (avatarKey) {
      try { localStorage.removeItem(avatarKey); } catch {}
    }
    if (supabase && session?.user) {
      try { await supabase.auth.updateUser({ data: { avatar_url: "" } }); } catch {}
    }
    showToast?.("Foto de perfil removida.");
  }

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
      gender: draft.gender || "Masculino",
      age: draft.age === "" ? "" : String(Math.max(10, Math.min(120, Number(draft.age) || 0))),
      currency: draft.currency || "BRL",
      payDay: String(Math.max(1, Math.min(31, Number(draft.payDay) || 5))),
      monthlyIncome: draft.monthlyIncome === "" ? "" : String(Math.max(0, Number(draft.monthlyIncome) || 0)),
      savingsGoalPct: String(Math.max(0, Math.min(90, Number(draft.savingsGoalPct) || 0))),
      financialGoal: draft.financialGoal || GOALS[0]
    };

    setSaving(true);
    try {
      if (storageKey) {
        try { localStorage.setItem(storageKey, JSON.stringify(cleaned)); } catch {}
      }
      if (supabase && session?.user) {
        await supabase.auth.updateUser({
          data: {
            name: cleaned.displayName,
            gender: cleaned.gender,
            age: cleaned.age,
            financial_profile: cleaned
          }
        });
      }
      setProfile(cleaned);
      setDraft(cleaned);
      setIsEditing(false);
      showToast?.("Perfil salvo com sucesso!");
    } catch {
      showToast?.("Erro ao salvar perfil. Tente novamente.");
    } finally {
      setSaving(false);
    }
  }

  const currencyLabel = CURRENCIES.find((c) => c.value === profile.currency)?.label || "Real Brasileiro (R$)";

  return (
    <div
      className={`border rounded-2xl p-4 sm:p-5 space-y-4 w-full min-w-0 ${
        isDark
          ? "bg-[#151D1A] border-[#26342E] text-[#EAE6DC]"
          : "bg-white border-zinc-200 text-zinc-900"
      }`}
    >
      {/* Topo com Avatar estilo WhatsApp + Nome + E-mail + Editar perfil */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/10 pb-4">
        <div className="flex items-center gap-3.5 min-w-0">
          {/* Avatar redondo com botão de câmera */}
          <div className="relative shrink-0">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleAvatarChange}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              title="Alterar foto de perfil"
              className="relative w-14 h-14 rounded-full overflow-hidden border-2 border-emerald-500/50 bg-emerald-500/15 text-emerald-400 font-extrabold text-base flex items-center justify-center cursor-pointer transition hover:border-emerald-400"
              style={{ padding: 0 }}
            >
              {avatarUrl ? (
                <img
                  src={avatarUrl}
                  alt={profile.displayName || "Avatar"}
                  className="w-full h-full object-cover"
                />
              ) : (
                <span>{getInitials(profile.displayName, email)}</span>
              )}
              {uploadingPhoto && (
                <span className="absolute inset-0 bg-black/60 flex items-center justify-center">
                  <Loader2 size={18} className="animate-spin text-emerald-400" />
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              title="Trocar foto"
              className="absolute -bottom-0.5 -right-0.5 w-6 h-6 rounded-full bg-emerald-500 hover:bg-emerald-400 text-[#0F1412] flex items-center justify-center border-2 border-[#151D1A] shadow-md cursor-pointer transition"
            >
              <Camera size={12} />
            </button>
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
            <p className="text-[10px] text-emerald-400/80 mt-0.5">Toque na foto para alterar</p>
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

      {/* MODO VISUALIZAÇÃO (tudo unificado: nome, sexo, idade + dados financeiros) */}
      {!isEditing ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <div className={`p-3 rounded-xl border ${isDark ? "bg-[#111815] border-white/10" : "bg-zinc-50 border-zinc-200"}`}>
            <span className="text-[10px] uppercase tracking-wider opacity-60 flex items-center gap-1">
              <User size={11} className="text-emerald-400" /> Nome de exibição
            </span>
            <p className="font-bold mt-1 truncate">{profile.displayName || "Não informado"}</p>
          </div>

          <div className={`p-3 rounded-xl border ${isDark ? "bg-[#111815] border-white/10" : "bg-zinc-50 border-zinc-200"}`}>
            <span className="text-[10px] uppercase tracking-wider opacity-60 flex items-center gap-1">
              <User size={11} className="text-emerald-400" /> Sexo e idade
            </span>
            <p className="font-bold mt-1 truncate">
              {profile.gender || "Não informado"}
              {profile.age ? ` • ${profile.age} anos` : ""}
            </p>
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

          <div className={`sm:col-span-2 p-3 rounded-xl border ${isDark ? "bg-[#111815] border-white/10" : "bg-zinc-50 border-zinc-200"}`}>
            <span className="text-[10px] uppercase tracking-wider opacity-60 flex items-center gap-1">
              <Target size={11} className="text-emerald-400" /> Objetivo financeiro principal
            </span>
            <p className="font-bold mt-1 truncate">{profile.financialGoal || GOALS[0]}</p>
          </div>
        </div>
      ) : (
        /* MODO EDIÇÃO */
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="sm:col-span-2">
              <label className="text-xs font-semibold block mb-1.5 opacity-85">Nome de exibição</label>
              <input
                type="text"
                placeholder="Seu nome completo"
                value={draft.displayName}
                onChange={(e) => setDraft({ ...draft, displayName: e.target.value })}
                className="w-full h-10 px-3 rounded-xl border text-xs font-medium focus:outline-none"
                required
              />
            </div>

            <div>
              <label className="text-xs font-semibold block mb-1.5 opacity-85">Sexo</label>
              <FinanSyncSelect
                value={draft.gender}
                onChange={(e) => setDraft({ ...draft, gender: e.target.value })}
                className="w-full h-10 px-3 rounded-xl border text-xs font-medium focus:outline-none"
              >
                {GENDERS.map((g) => (
                  <option key={g} value={g}>{g}</option>
                ))}
              </FinanSyncSelect>
            </div>

            <div>
              <label className="text-xs font-semibold block mb-1.5 opacity-85">Idade</label>
              <input
                type="number"
                min="10"
                max="120"
                placeholder="Ex.: 28"
                value={draft.age}
                onChange={(e) => setDraft({ ...draft, age: e.target.value })}
                className="w-full h-10 px-3 rounded-xl border text-xs font-medium focus:outline-none"
              />
            </div>

            <div>
              <label className="text-xs font-semibold block mb-1.5 opacity-85">Moeda principal</label>
              <FinanSyncSelect
                value={draft.currency}
                onChange={(e) => setDraft({ ...draft, currency: e.target.value })}
                className="w-full h-10 px-3 rounded-xl border text-xs font-medium focus:outline-none"
              >
                {CURRENCIES.map((c) => (
                  <option key={c.value} value={c.value}>{c.label}</option>
                ))}
              </FinanSyncSelect>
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

            <div className="sm:col-span-2">
              <label className="text-xs font-semibold block mb-1.5 opacity-85">Objetivo financeiro principal</label>
              <FinanSyncSelect
                value={draft.financialGoal}
                onChange={(e) => setDraft({ ...draft, financialGoal: e.target.value })}
                className="w-full h-10 px-3 rounded-xl border text-xs font-medium focus:outline-none"
              >
                {GOALS.map((g) => (
                  <option key={g} value={g}>{g}</option>
                ))}
              </FinanSyncSelect>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-white/10">
            <div>
              {avatarUrl && (
                <button
                  type="button"
                  onClick={handleRemoveAvatar}
                  className="h-9 px-3 rounded-xl border border-rose-500/30 bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Trash2 size={13} />
                  <span>Remover foto</span>
                </button>
              )}
            </div>

            <div className="flex items-center gap-2">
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
          </div>
        </form>
      )}
    </div>
  );
}
