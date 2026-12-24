import React, { useEffect, useState } from "react";
import { ArrowLeft, CheckCircle2, Eye, EyeOff, KeyRound, Loader2, Lock, Mail, X } from "lucide-react";

export function ForgotPasswordModal({
  open,
  step = "email",
  setStep,
  initialEmail = "",
  supabase,
  onClose,
  onSuccess
}) {
  const [email, setEmail] = useState(initialEmail || "");
  const [code, setCode] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [cooldown, setCooldown] = useState(0);

  useEffect(() => {
    if (open && initialEmail && !email) {
      setEmail(initialEmail);
    }
  }, [open, initialEmail]);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);

  if (!open) return null;

  function clearFeedback() {
    setError("");
    setInfo("");
  }

  async function handleSendCode(e) {
    e?.preventDefault?.();
    clearFeedback();
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !cleanEmail.includes("@")) {
      setError("Digite o e-mail cadastrado válido.");
      return;
    }
    setLoading(true);
    try {
      const { error: err } = await supabase.auth.resetPasswordForEmail(cleanEmail, {
        redirectTo: window.location.origin + window.location.pathname
      });
      if (err) {
        setError(err.message || "Não foi possível enviar o código.");
      } else {
        setInfo(`Enviamos um código para ${cleanEmail}. Confira sua caixa de entrada e spam.`);
        setCooldown(45);
        setStep("code");
      }
    } catch {
      setError("Erro de conexão ao enviar o código.");
    } finally {
      setLoading(false);
    }
  }

  async function handleVerifyCode(e) {
    e?.preventDefault?.();
    clearFeedback();
    const cleanEmail = email.trim().toLowerCase();
    const cleanCode = code.trim();
    if (!cleanCode || cleanCode.length < 4) {
      setError("Digite o código recebido no seu e-mail.");
      return;
    }
    setLoading(true);
    try {
      const { error: err } = await supabase.auth.verifyOtp({
        email: cleanEmail,
        token: cleanCode,
        type: "recovery"
      });
      if (err) {
        setError("Código inválido ou expirado. Confira os dígitos ou peça um novo código.");
      } else {
        setInfo("");
        setStep("new_password");
      }
    } catch {
      setError("Erro ao validar o código.");
    } finally {
      setLoading(false);
    }
  }

  async function handleChangePassword(e) {
    e?.preventDefault?.();
    clearFeedback();
    if (newPassword.length < 6) {
      setError("A nova senha deve ter pelo menos 6 caracteres.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setError("As senhas não coincidem. Repita exatamente a mesma senha.");
      return;
    }
    setLoading(true);
    try {
      const { error: err } = await supabase.auth.updateUser({ password: newPassword });
      if (err) {
        setError(err.message || "Não foi possível alterar a senha.");
      } else {
        setCode("");
        setNewPassword("");
        setConfirmPassword("");
        onSuccess?.("Senha alterada com sucesso!");
      }
    } catch {
      setError("Erro de conexão ao alterar a senha.");
    } finally {
      setLoading(false);
    }
  }

  const passwordsMatch = confirmPassword.length > 0 && newPassword === confirmPassword;

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
      onClick={(e) => {
        if (e.target === e.currentTarget && step !== "new_password") onClose?.();
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[380px] rounded-2xl border border-[#2A3832] bg-[#121916] p-5 shadow-2xl space-y-4 text-[#EAE6DC]"
      >
        <div className="flex items-center justify-between border-b border-white/10 pb-3">
          <div className="flex items-center gap-2">
            {step === "code" && (
              <button
                type="button"
                onClick={() => {
                  clearFeedback();
                  setStep("email");
                }}
                className="p-1 rounded-lg text-zinc-400 hover:text-white cursor-pointer"
                title="Voltar"
              >
                <ArrowLeft size={16} />
              </button>
            )}
            <h3 className="text-sm font-bold flex items-center gap-2">
              {step === "email" && <Mail size={16} className="text-emerald-400" />}
              {step === "code" && <KeyRound size={16} className="text-emerald-400" />}
              {step === "new_password" && <Lock size={16} className="text-emerald-400" />}
              <span>
                {step === "email" && "Recuperar senha"}
                {step === "code" && "Digite o código"}
                {step === "new_password" && "Nova senha"}
              </span>
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-zinc-400 hover:text-white cursor-pointer"
          >
            <X size={16} />
          </button>
        </div>

        {info && (
          <div className="p-2.5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 text-xs text-emerald-300">
            {info}
          </div>
        )}

        {error && (
          <div className="p-2.5 rounded-xl border border-rose-500/30 bg-rose-500/10 text-xs text-rose-300">
            {error}
          </div>
        )}

        {step === "email" && (
          <form onSubmit={handleSendCode} className="space-y-3">
            <p className="text-xs text-zinc-400 leading-relaxed">
              Digite o e-mail que você cadastrou na sua conta. Enviaremos um código para você redefinir sua senha.
            </p>
            <div>
              <label className="text-xs font-semibold block mb-1.5">E-mail cadastrado</label>
              <input
                type="email"
                placeholder="seu@email.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full h-11 px-3.5 rounded-xl border text-sm focus:outline-none"
                required
                autoFocus
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full h-11 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-60 text-[#0F1412] font-bold text-sm transition flex items-center justify-center gap-2 cursor-pointer"
            >
              {loading ? <Loader2 size={16} className="animate-spin" /> : "Enviar código"}
            </button>
          </form>
        )}

        {step === "code" && (
          <form onSubmit={handleVerifyCode} className="space-y-3">
            <p className="text-xs text-zinc-400 leading-relaxed">
              Insira abaixo o código enviado para <strong className="text-emerald-300">{email}</strong>.
            </p>
            <div>
              <label className="text-xs font-semibold block mb-1.5">Código de verificação</label>
              <input
                type="text"
                inputMode="numeric"
                placeholder="000000"
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\s+/g, ""))}
                className="w-full h-12 px-4 rounded-xl border text-center text-lg font-extrabold tracking-[0.3em] focus:outline-none"
                required
                autoFocus
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full h-11 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-60 text-[#0F1412] font-bold text-sm transition flex items-center justify-center gap-2 cursor-pointer"
            >
              {loading ? <Loader2 size={16} className="animate-spin" /> : "Confirmar código"}
            </button>
            <button
              type="button"
              disabled={cooldown > 0 || loading}
              onClick={handleSendCode}
              className="w-full text-xs text-emerald-400 hover:underline disabled:text-zinc-500 disabled:no-underline cursor-pointer pt-1"
            >
              {cooldown > 0 ? `Reenviar código em ${cooldown}s` : "Reenviar código"}
            </button>
          </form>
        )}

        {step === "new_password" && (
          <form onSubmit={handleChangePassword} className="space-y-3">
            <p className="text-xs text-zinc-400 leading-relaxed">
              Código confirmado! Agora crie sua nova senha abaixo.
            </p>
            <div>
              <label className="text-xs font-semibold block mb-1.5">Nova senha</label>
              <div className="relative">
                <input
                  type={showPass ? "text" : "password"}
                  placeholder="Mínimo 6 caracteres"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="w-full h-11 px-3.5 pr-10 rounded-xl border text-sm focus:outline-none"
                  required
                  minLength={6}
                  autoFocus
                />
                <button
                  type="button"
                  onClick={() => setShowPass((p) => !p)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-white cursor-pointer"
                >
                  {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>
            <div>
              <label className="text-xs font-semibold block mb-1.5">Confirmar nova senha</label>
              <input
                type={showPass ? "text" : "password"}
                placeholder="Repita a nova senha"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="w-full h-11 px-3.5 rounded-xl border text-sm focus:outline-none"
                required
                minLength={6}
              />
              {confirmPassword.length > 0 && (
                <p className={`text-[11px] font-semibold mt-1 flex items-center gap-1 ${passwordsMatch ? "text-emerald-400" : "text-rose-400"}`}>
                  {passwordsMatch && <CheckCircle2 size={12} />}
                  {passwordsMatch ? "As senhas conferem!" : "As senhas não coincidem."}
                </p>
              )}
            </div>
            <button
              type="submit"
              disabled={loading || !passwordsMatch || newPassword.length < 6}
              className="w-full h-11 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-[#0F1412] font-bold text-sm transition flex items-center justify-center gap-2 cursor-pointer"
            >
              {loading ? <Loader2 size={16} className="animate-spin" /> : "Alterar senha"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
