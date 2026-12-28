import { Capacitor } from "@capacitor/core";
import { PushNotifications } from "@capacitor/push-notifications";

let listenersAttached = false;
let currentTokenSaveFn = null;
let currentStatusCb = null;
let currentForegroundCb = null;

export async function registerPushNotifications(supabase, userId, onStatus, onForegroundPush) {
  if (typeof onStatus === "function") currentStatusCb = onStatus;
  if (typeof onForegroundPush === "function") currentForegroundCb = onForegroundPush;

  if (!Capacitor.isNativePlatform()) {
    currentStatusCb?.({ ok: false, label: "Modo navegador (use o FinanSync.apk para Push nativo)" });
    return;
  }

  if (!userId || !supabase) {
    currentStatusCb?.({ ok: false, label: "Aguardando login para registrar Push" });
    return;
  }

  currentTokenSaveFn = async (token) => {
    if (!token) {
      currentStatusCb?.({ ok: false, label: "Token FCM vazio recebido do aparelho" });
      return;
    }
    try {
      const { error: rpcErr } = await supabase.rpc("register_device_token", {
        p_token: token,
        p_platform: "android"
      });
      if (rpcErr) {
        const { error } = await supabase.from("device_tokens").upsert(
          { user_id: userId, token, platform: "android", updated_at: new Date().toISOString() },
          { onConflict: "user_id,token" }
        );
        if (error) {
          currentStatusCb?.({ ok: false, label: `Erro Supabase: ${error.message}` });
          return;
        }
      }
      currentStatusCb?.({ ok: true, label: "Push nativo ativo neste celular" });
    } catch (err) {
      currentStatusCb?.({ ok: false, label: `Falha ao salvar token: ${err?.message || "erro"}` });
    }
  };

  try {
    await PushNotifications.createChannel({
      id: "finansync_alerts",
      name: "Alertas FinanSync",
      description: "Notificações da conta compartilhada e contas a vencer",
      importance: 5,
      visibility: 1,
      sound: "default",
      vibration: true
    }).catch(() => {});

    let perm = await PushNotifications.checkPermissions();
    if (perm.receive === "prompt" || perm.receive === "prompt-with-rationale") {
      perm = await PushNotifications.requestPermissions();
    }
    if (perm.receive !== "granted") {
      currentStatusCb?.({
        ok: false,
        label: "Permissão de notificação negada — libere nas Configurações do Android"
      });
      return;
    }

    if (!listenersAttached) {
      listenersAttached = true;
      PushNotifications.addListener("registration", async (tokenData) => {
        if (tokenData?.value && currentTokenSaveFn) {
          await currentTokenSaveFn(tokenData.value);
        }
      });
      PushNotifications.addListener("registrationError", (err) => {
        currentStatusCb?.({
          ok: false,
          label: `Erro Firebase: ${err?.error || JSON.stringify(err) || "desconhecido"}`
        });
      });
      PushNotifications.addListener("pushNotificationReceived", (notif) => {
        currentForegroundCb?.(notif);
      });
      PushNotifications.addListener("pushNotificationActionPerformed", () => {});
    }

    await PushNotifications.register();
  } catch (e) {
    currentStatusCb?.({ ok: false, label: `Plugin indisponível (${e?.message || "instale o APK novo"})` });
  }
}
