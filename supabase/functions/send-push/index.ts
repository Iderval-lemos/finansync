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
    return btoa(JSON.stringify(obj)).replace(/=/g, "").replace(/\+/g, "-").replace(/\//g, "_");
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
  const signature = await crypto.subtle.sign("RSASSA-PKCS1-v1_5", privateKey, new TextEncoder().encode(signInput));
  const encodedSignature = btoa(String.fromCharCode(...new Uint8Array(signature)))
    .replace(/=/g, "").replace(/\+/g, "-").replace(/\//g, "_");
  const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: `grant_type=urn:ietf:params:oauth:grant-type:jwt-bearer&assertion=${signInput}.${encodedSignature}`,
  });
  const tokenData = await tokenRes.json();
  if (!tokenData.access_token) throw new Error("Falha OAuth Google: " + JSON.stringify(tokenData));
  return tokenData.access_token;
}

async function sendFcm(supabase: any, projectId: string, accessToken: string, deviceToken: string, title: string, body: string) {
  try {
    const res = await fetch(`https://fcm.googleapis.com/v1/projects/${projectId}/messages:send`, {
      method: "POST",
      headers: { Authorization: `Bearer ${accessToken}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        message: {
          token: deviceToken,
          notification: { title, body },
          android: {
            priority: "high",
            notification: { sound: "default", channel_id: "finansync_alerts" },
          },
        },
      }),
    });
    if (!res.ok) {
      const errTxt = await res.text();
      console.error("Erro FCM:", res.status, errTxt);
      if (res.status === 404 || errTxt.includes("UNREGISTERED") || errTxt.includes("Requested entity was not found")) {
        await supabase.from("device_tokens").delete().eq("token", deviceToken);
      }
      return { ok: false, error: `${res.status}: ${errTxt.slice(0, 180)}` };
    }
    return { ok: true, error: "" };
  } catch (e: any) {
    return { ok: false, error: e?.message || "network_error" };
  }
}

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  try {
    const serviceAccountJson = Deno.env.get("FIREBASE_SERVICE_ACCOUNT");
    if (!serviceAccountJson) return jsonRes({ error: "FIREBASE_SERVICE_ACCOUNT ausente." }, 500);
    const serviceAccount = JSON.parse(serviceAccountJson);
    const supabaseUrl = Deno.env.get("SUPABASE_URL") || "";
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || Deno.env.get("SUPABASE_ANON_KEY") || "";
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    const body = await req.json().catch(() => ({}));
    const { action, workspace_id, actor_id, user_id, title, message, delay_seconds } = body;

    if (delay_seconds && Number(delay_seconds) > 0) {
      await new Promise((r) => setTimeout(r, Math.min(15000, Number(delay_seconds) * 1000)));
    }

    const accessToken = await getGoogleAccessToken(serviceAccount);
    const projectId = serviceAccount.project_id;

    if ((action === "test_self" || action === "notify_user") && user_id) {
      const { data: tokens, error: tokErr } = await supabase.from("device_tokens").select("token").eq("user_id", user_id);
      if (tokErr) return jsonRes({ error: tokErr.message }, 500);
      if (!tokens || tokens.length === 0) {
        return jsonRes({ success: false, delivered: 0, errorDetail: "Nenhum token salvo para este usuário." }, 200);
      }
      let delivered = 0;
      let lastErr = "";
      for (const t of tokens) {
        const r = await sendFcm(supabase, projectId, accessToken, t.token, title || "FinanSync", message || "Push de teste!");
        if (r.ok) delivered++;
        else lastErr = r.error;
      }
      return jsonRes({ success: delivered > 0, delivered, attempted: tokens.length, errorDetail: lastErr }, 200);
    }

    if (action === "check_due_dates") {
      const today = new Date();
      const { data: txs } = await supabase
        .from("transactions")
        .select("id, description, amount, due_day, status, kind, workspace_id")
        .eq("year", today.getFullYear())
        .eq("month", today.getMonth())
        .neq("kind", "income")
        .not("status", "in", '("Pago","Recebido","paid")')
        .gte("due_day", today.getDate())
        .lte("due_day", today.getDate() + 5);

      let sentCount = 0;
      for (const tx of txs || []) {
        const daysLeft = tx.due_day - today.getDate();
        const when = daysLeft === 0 ? "vence HOJE!" : daysLeft === 1 ? "vence AMANHÃ!" : `vence em ${daysLeft} dias!`;
        const { data: tokens } = await supabase.rpc("get_push_tokens_for_workspace", {
          p_workspace_id: tx.workspace_id,
          p_actor_id: null
        });
        for (const t of tokens || []) {
          const r = await sendFcm(supabase, projectId, accessToken, t.token, `Conta a vencer: ${tx.description}`, `Valor de R$ ${Number(tx.amount || 0).toFixed(2)} ${when}`);
          if (r.ok) sentCount++;
        }
      }
      return jsonRes({ success: true, dueAlertsSent: sentCount }, 200);
    }

    if (!workspace_id || !title || !message) return jsonRes({ error: "Dados incompletos." }, 400);

    // Consulta de tokens blindada via RPC (sem bloqueio de RLS!)
    const { data: tokenRows, error: tokErr } = await supabase.rpc("get_push_tokens_for_workspace", {
      p_workspace_id: workspace_id,
      p_actor_id: actor_id || null
    });

    if (tokErr) {
      console.error("Erro ao buscar tokens via RPC:", tokErr);
      return jsonRes({ error: tokErr.message }, 500);
    }

    if (!tokenRows || tokenRows.length === 0) {
      return jsonRes({ success: true, delivered: 0, note: "Nenhum token encontrado para o parceiro." }, 200);
    }

    let sent = 0;
    let lastErr = "";
    for (const r of tokenRows) {
      const res = await sendFcm(supabase, projectId, accessToken, r.token, title, message);
      if (res.ok) sent++;
      else lastErr = res.error;
    }

    return jsonRes({
      success: sent > 0,
      delivered: sent,
      attempted: tokenRows.length,
      errorDetail: lastErr
    }, 200);
  } catch (err: any) {
    return jsonRes({ error: err?.message || "Erro interno" }, 500);
  }
});
