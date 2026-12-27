import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

// Gera token de autenticação Google OAuth2 usando a chave de serviço (FCM v1)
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

  const encodedHeader = b64(header);
  const encodedClaim = b64(claim);
  const signInput = `${encodedHeader}.${encodedClaim}`;

  // Importar chave privada RSA do service account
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

  const jwt = `${signInput}.${encodedSignature}`;

  // Trocar JWT por token de acesso
  const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: `grant_type=urn:ietf:params:oauth:grant-type:jwt-bearer&assertion=${jwt}`,
  });

  const tokenData = await tokenRes.json();
  return tokenData.access_token;
}

serve(async (req) => {
  try {
    const serviceAccountJson = Deno.env.get("FIREBASE_SERVICE_ACCOUNT");
    if (!serviceAccountJson) {
      return new Response(JSON.stringify({ error: "FIREBASE_SERVICE_ACCOUNT secret ausente." }), { status: 500 });
    }
    const serviceAccount = JSON.parse(serviceAccountJson);

    const supabaseUrl = Deno.env.get("SUPABASE_URL") || "";
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    const body = await req.json().catch(() => ({}));
    const { action, workspace_id, actor_id, title, message } = body;

    const accessToken = await getGoogleAccessToken(serviceAccount);
    const projectId = serviceAccount.project_id;

    // Caso 1: Disparo de Alerta Diário de Vencimentos (chamado pelo agendamento diário)
    if (action === "check_due_dates") {
      const today = new Date();
      const currentYear = today.getFullYear();
      const currentMonth = today.getMonth(); // 0 a 11
      const currentDay = today.getDate();

      // Buscar transações e faturas pendentes do mês atual
      const { data: txs } = await supabase
        .from("transactions")
        .select("id, description, amount, due_day, payment_method, workspace_id, author_id")
        .eq("year", currentYear)
        .eq("month", currentMonth)
        .eq("status", "pending")
        .gte("due_day", currentDay)
        .lte("due_day", currentDay + 3);

      let sentCount = 0;
      if (txs && txs.length > 0) {
        for (const tx of txs) {
          const daysLeft = tx.due_day - currentDay;
          const when = daysLeft === 0 ? "vence HOJE!" : daysLeft === 1 ? "vence AMANHÃ!" : `vence em ${daysLeft} dias!`;
          const alertTitle = `⚠️ Conta a vencer: ${tx.description}`;
          const alertBody = `Valor de R$ ${Number(tx.amount || 0).toFixed(2)} ${when}`;

          // Buscar tokens dos usuários deste workspace
          const { data: members } = await supabase
            .from("workspace_members")
            .select("user_id")
            .eq("workspace_id", tx.workspace_id);

          const userIds = members?.map((m) => m.user_id) || [];
          if (userIds.length > 0) {
            const { data: tokens } = await supabase
              .from("device_tokens")
              .select("token")
              .in("user_id", userIds);

            for (const t of tokens || []) {
              await sendFcm(projectId, accessToken, t.token, alertTitle, alertBody);
              sentCount++;
            }
          }
        }
      }
      return new Response(JSON.stringify({ success: true, dueAlertsSent: sentCount }), { status: 200 });
    }

    // Caso 2: Notificação da Conta Compartilhada (gastos, cartões, metas, etc.)
    if (!workspace_id || !title || !message) {
      return new Response(JSON.stringify({ error: "workspace_id, title e message são obrigatórios." }), { status: 400 });
    }

    // Buscar membros do workspace que NÃO sejam a pessoa que fez a alteração
    let query = supabase.from("workspace_members").select("user_id").eq("workspace_id", workspace_id);
    if (actor_id) {
      query = query.neq("user_id", actor_id);
    }
    const { data: members } = await query;
    const targetUserIds = members?.map((m) => m.user_id) || [];

    if (targetUserIds.length === 0) {
      return new Response(JSON.stringify({ message: "Nenhum parceiro encontrado para notificar." }), { status: 200 });
    }

    // Buscar tokens de push desses usuários
    const { data: tokenRows } = await supabase
      .from("device_tokens")
      .select("token")
      .in("user_id", targetUserIds);

    let sent = 0;
    for (const r of tokenRows || []) {
      const ok = await sendFcm(projectId, accessToken, r.token, title, message);
      if (ok) sent++;
    }

    return new Response(JSON.stringify({ success: true, delivered: sent }), { status: 200 });
  } catch (err: any) {
    return new Response(JSON.stringify({ error: err.message }), { status: 500 });
  }
});

async function sendFcm(projectId: string, token: string, deviceToken: string, title: string, body: string) {
  try {
    const res = await fetch(`https://fcm.googleapis.com/v1/projects/${projectId}/messages:send`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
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
    return res.ok;
  } catch {
    return false;
  }
}
