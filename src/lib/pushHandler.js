import { Capacitor } from "@capacitor/core";
import { PushNotifications } from "@capacitor/push-notifications";

let listenersAttached = false;
let currentTokenSaveFn = null;

export async function registerPushNotifications(supabase, userId) {
  if (!Capacitor.isNativePlatform() || !userId || !supabase) return;

  currentTokenSaveFn = async (token) => {
    if (!token) return;
    try {
      await supabase.from("device_tokens").upsert(
        {
          user_id: userId,
          token,
          platform: "android",
          updated_at: new Date().toISOString()
        },
        { onConflict: "user_id,token" }
      );
    } catch {}
  };

  try {
    // Cria canal de alta prioridade obrigatório no Android 8+ (sem isso o Android silencia/descarta o Push!)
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
    if (perm.receive !== "granted") return;

    if (!listenersAttached) {
      listenersAttached = true;
      PushNotifications.addListener("registration", async (tokenData) => {
        if (tokenData?.value && currentTokenSaveFn) {
          await currentTokenSaveFn(tokenData.value);
        }
      });
      PushNotifications.addListener("registrationError", () => {});
      PushNotifications.addListener("pushNotificationReceived", () => {});
    }

    await PushNotifications.register();
  } catch {}
}
