import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function jsonRes(payload: unknown, status = 200) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

async function getGoogleAccessToken(serviceAccount: any) {
  const now = Math.floor(Date.now() / 1000);
  const header = { alg: "RS256", typ: "JWT" };
  const claim = {
    iss: serviceAccount.client_email,
    scope: "https://www.googleapis.com/auth/firebase.messaging",
    aud: "https://oauth2.googleapis.com/token",
    exp: now + 3600,
    iat: now,
  };

  function b64(obj: any) {
    return btoa(JSON.stringify(obj))
      .replace(/=/g, "")
      .replace(/\+/g, "-")
      .replace(/\//g, "_");
  }

  const signInput = `${b64(header)}.${b64(claim)}`;
  const pem = serviceAccount.private_key
    .replace(/-----BEGIN PRIVATE KEY-----/g, "")
    .replace(/-----END PRIVATE KEY-----/g, "")
    .replace(/\s+/g, "");
  const binaryDer = Uint8Array.from(atob(pem), (c) => c.charCodeAt(0));

  const privateKey = await crypto.subtle.importKey(
    "pkcs8",
    binaryDer,
    { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" },
    false,
    ["sign"]
  );

  const signature = await crypto.subtle.sign(
    "RSASSA-PKCS1-v1_5",
    privateKey,
    new TextEncoder().encode(signInput)
  );

  const encodedSignature = btoa(String.fromCharCode(...new Uint8Array(signature)))
    .replace(/=/g, "")
    .replace(/\+/g, "-")
    .replace(/\//g, "_");

  const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: `grant_type=urn:ietf:params:oauth:grant-type:jwt-bearer&assertion=${signInput}.${encodedSignature}`,
  });

  const tokenData = await tokenRes.json();
  if (!tokenData.access_token) {
    throw new Error("Falha OAuth Google: " + JSON.stringify(tokenData));
  }
  return tokenData.access_token;
}

async function sendFcm(projectId: string, accessToken: string, deviceToken: string, title: string, body: string) {
  try {
    const res = await fetch(`https://fcm.googleapis.com/v1/projects/${projectId}/messages:send`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        message: {
          token: deviceToken,
          notification: { title, body },
          android: {
            priority: "high",
            notification: {
              sound: "default",
              channel_id: "finansync_alerts",
            },
          },
        },
      }),
    });
    if (!res.ok) {
      const errTxt = await res.text();
      console.error("Erro FCM:", res.status, errTxt);
      return { ok: false, error: `${res.status}: ${errTxt.slice(0, 180)}` };
    }
    return { ok: true, error: "" };
  } catch (e: any) {
    return { ok: false, error: e?.message || "network_error" };
  }
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const serviceAccountJson = Deno.env.get("FIREBASE_SERVICE_ACCOUNT");
    if (!serviceAccountJson) {
      return jsonRes({ error: "FIREBASE_SERVICE_ACCOUNT ausente nos Secrets." }, 500);
    }
    const serviceAccount = JSON.parse(serviceAccountJson);
    const supabaseUrl = Deno.env.get("SUPABASE_URL") || "";
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    const body = await req.json().catch(() => ({}));
    const { action, workspace_id, actor_id, user_id, title, message } = body;

    const accessToken = await getGoogleAccessToken(serviceAccount);
    const projectId = serviceAccount.project_id;

    if ((action === "test_self" || action === "notify_user") && user_id) {
      const { data: tokens, error: tokErr } = await supabase
        .from("device_tokens")
        .select("token")
        .eq("user_id", user_id);
      if (tokErr) return jsonRes({ error: tokErr.message }, 500);
      if (!tokens || tokens.length === 0) {
        return jsonRes({ success: false, delivered: 0, errorDetail: "Nenhum token salvo para este usuário." }, 200);
      }
      const pTitle = title || "FinanSync — Teste de Push";
      const pMsg = message || "Seu aparelho está pronto para receber alertas mesmo com o app fechado!";
      let delivered = 0;
      let lastErr = "";
      for (const t of tokens) {
        const r = await sendFcm(projectId, accessToken, t.token, pTitle, pMsg);
        if (r.ok) delivered++;
        else lastErr = r.error;
      }
      return jsonRes({ success: delivered > 0, delivered, attempted: tokens.length, errorDetail: lastErr }, 200);
    }

    if (action === "check_due_dates") {
      const today = new Date();
      const currentYear = today.getFullYear();
      const currentMonth = today.getMonth();
      const currentDay = today.getDate();

      const { data: txs } = await supabase
        .from("transactions")
        .select("id, description, amount, due_day, status, kind, workspace_id")
        .eq("year", currentYear)
        .eq("month", currentMonth)
        .neq("kind", "income")
        .not("status", "in", '("Pago","Recebido","paid")')
        .gte("due_day", currentDay)
        .lte("due_day", currentDay + 5);

      let sentCount = 0;
      for (const tx of txs || []) {
        const daysLeft = tx.due_day - currentDay;
        const when = daysLeft === 0 ? "vence HOJE!" : daysLeft === 1 ? "vence AMANHÃ!" : `vence em ${daysLeft} dias!`;
        const alertTitle = `Conta a vencer: ${tx.description}`;
        const alertBody = `Valor de R$ ${Number(tx.amount || 0).toFixed(2)} ${when}`;

        const { data: members } = await supabase.from("workspace_members").select("user_id").eq("workspace_id", tx.workspace_id);
        const userIds = members?.map((m) => m.user_id) || [];
        if (userIds.length > 0) {
          const { data: tokens } = await supabase.from("device_tokens").select("token").in("user_id", userIds);
          for (const t of tokens || []) {
            const r = await sendFcm(projectId, accessToken, t.token, alertTitle, alertBody);
            if (r.ok) sentCount++;
          }
        }
      }
      return jsonRes({ success: true, dueAlertsSent: sentCount }, 200);
    }

    if (!workspace_id || !title || !message) {
      return jsonRes({ error: "workspace_id, title e message são obrigatórios." }, 400);
    }

    let query = supabase.from("workspace_members").select("user_id").eq("workspace_id", workspace_id);
    if (actor_id) query = query.neq("user_id", actor_id);
    const { data: members } = await query;
    const targetUserIds = members?.map((m) => m.user_id) || [];

    if (targetUserIds.length === 0) {
      return jsonRes({ success: true, delivered: 0, note: "Sem outros membros." }, 200);
    }

    const { data: tokenRows } = await supabase.from("device_tokens").select("token").in("user_id", targetUserIds);
    let sent = 0;
    let lastErr = "";
    for (const r of tokenRows || []) {
      const res = await sendFcm(projectId, accessToken, r.token, title, message);
      if (res.ok) sent++;
      else lastErr = res.error;
    }

    return jsonRes({ success: true, delivered: sent, attempted: (tokenRows || []).length, errorDetail: lastErr }, 200);
  } catch (err: any) {
    return jsonRes({ error: err?.message || "Erro interno" }, 500);
  }
});
