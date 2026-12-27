import { Capacitor } from "@capacitor/core";
import { NativeBiometric } from "@capgo/capacitor-native-biometric";

const BIO_SERVER = "finansync.iderval";
const BIO_EMAIL_KEY = "finansync_bio_email";
const BIO_DISMISSED_PREFIX = "finansync_bio_dismissed_";

export async function checkBiometricHardware() {
  try {
    if (!Capacitor.isNativePlatform()) return { supported: false };
    const res = await NativeBiometric.isAvailable({ useFallback: true });
    return { supported: Boolean(res?.isAvailable), biometryType: res?.biometryType };
  } catch {
    return { supported: false };
  }
}

export function getSavedBiometricEmail() {
  try {
    return localStorage.getItem(BIO_EMAIL_KEY) || "";
  } catch {
    return "";
  }
}

export function wasBiometricDismissed(uid) {
  if (!uid) return false;
  try {
    return localStorage.getItem(BIO_DISMISSED_PREFIX + uid) === "1";
  } catch {
    return false;
  }
}

export function markBiometricDismissed(uid) {
  if (!uid) return;
  try {
    localStorage.setItem(BIO_DISMISSED_PREFIX + uid, "1");
  } catch {}
}

export async function verifyBiometricPrompt(reason = "Confirme sua digital para entrar no FinanSync") {
  await NativeBiometric.verifyIdentity({
    reason,
    title: "FinanSync",
    subtitle: "Autenticação biométrica",
    description: "Toque no sensor de digital para acessar sua conta"
  });
}

export async function enableBiometricLogin(email, password) {
  await verifyBiometricPrompt("Confirme sua digital para habilitar o acesso rápido");
  await NativeBiometric.setCredentials({
    username: String(email).trim(),
    password: String(password),
    server: BIO_SERVER
  });
  try {
    localStorage.setItem(BIO_EMAIL_KEY, String(email).trim());
  } catch {}
}

export async function unlockAndGetBiometricCreds() {
  await verifyBiometricPrompt("Use sua digital para abrir o FinanSync");
  const creds = await NativeBiometric.getCredentials({ server: BIO_SERVER });
  if (!creds?.username || !creds?.password) {
    throw new Error("Credenciais biométricas não encontradas.");
  }
  return creds;
}

export async function disableBiometricLogin() {
  try {
    await NativeBiometric.deleteCredentials({ server: BIO_SERVER });
  } catch {}
  try {
    localStorage.removeItem(BIO_EMAIL_KEY);
  } catch {}
}
