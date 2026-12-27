import { Capacitor } from "@capacitor/core";
import { PushNotifications } from "@capacitor/push-notifications";

export async function registerPushNotifications(supabase, userId) {
  if (!Capacitor.isNativePlatform() || !userId || !supabase) return;

  try {
    let perm = await PushNotifications.checkPermissions();
    if (perm.receive === "prompt") {
      perm = await PushNotifications.requestPermissions();
    }
    if (perm.receive !== "granted") {
      console.log("Permissão de Push não concedida");
      return;
    }

    await PushNotifications.register();

    // Listener para capturar o token gerado pelo Firebase
    PushNotifications.addListener("registration", async (tokenData) => {
      const token = tokenData.value;
      if (!token) return;
      try {
        await supabase.from("device_tokens").upsert(
          {
            user_id: userId,
            token: token,
            platform: "android",
            updated_at: new Date().toISOString()
          },
          { onConflict: "user_id,token" }
        );
        console.log("Token de push registrado no Supabase com sucesso!");
      } catch (err) {
        console.error("Erro ao salvar token de push:", err);
      }
    });

    PushNotifications.addListener("registrationError", (err) => {
      console.error("Erro no registro do Push:", err);
    });

    PushNotifications.addListener("pushNotificationReceived", (notification) => {
      console.log("Push recebido em primeiro plano:", notification);
    });
  } catch (e) {
    console.warn("PushNotifications não inicializado:", e);
  }
}
