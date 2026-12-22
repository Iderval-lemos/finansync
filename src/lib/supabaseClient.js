import { createClient } from "@supabase/supabase-js";

const SUPABASE_URL = "https://mcelaiuaqzyyefcwrtxs.supabase.co";
const SUPABASE_KEY = "sb_publishable_deKoKhx4C6WODN0JJaXyCA_5dYERo9y";

export const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

export function uuidv4() {
  if (typeof crypto !== "undefined" && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

export function translateAuthError(message = "") {
  const m = message.toLowerCase();
  if (m.includes("invalid login credentials")) return "E-mail ou senha incorretos.";
  if (m.includes("user already registered")) return "Este e-mail já está cadastrado. Tente entrar.";
  if (m.includes("password should be at least")) return "A senha precisa ter pelo menos 6 caracteres.";
  if (m.includes("unable to validate email")) return "Digite um e-mail válido.";
  if (m.includes("email not confirmed")) return "Confirme seu e-mail ou desative a confirmação no Supabase.";
  return message || "Erro ao conectar com a nuvem.";
}

export function mapTxFromDb(row) {
  return {
    id: row.id,
    year: row.year,
    month: row.month,
    kind: row.kind,
    description: row.description,
    amount: Number(row.amount || 0),
    status: row.status,
    category: row.category || "Outros",
    paymentMethod: row.payment_method || "Pix",
    installmentLabel: row.installment_label || "",
    dueDay: row.due_day || 10,
    recurrence: row.recurrence || "Mensal",
    visibility: row.visibility || "shared",
    splitMode: row.split_mode || "50_50",
    splitAuthorPct: row.split_author_pct ?? 50,
    authorId: row.author_id,
    authorName: row.author_name || "Usuário",
    history: Array.isArray(row.history) ? row.history : [],
    createdAt: row.created_at,
    updatedAt: row.updated_at
  };
}

export function mapTxToDb(tx, workspaceId, authorId) {
  return {
    id: tx.id,
    workspace_id: workspaceId,
    author_id: tx.authorId || authorId,
    author_name: tx.authorName || "Usuário",
    year: tx.year,
    month: tx.month,
    kind: tx.kind,
    description: tx.description,
    amount: Number(tx.amount || 0),
    status: tx.status,
    category: tx.category || "Outros",
    payment_method: tx.paymentMethod || "Pix",
    installment_label: tx.installmentLabel || "",
    due_day: Number(tx.dueDay) || 10,
    recurrence: tx.recurrence || "Mensal",
    visibility: tx.visibility || "shared",
    split_mode: tx.splitMode || "50_50",
    split_author_pct: tx.splitAuthorPct ?? 50,
    history: tx.history || [],
    updated_at: new Date().toISOString()
  };
}

export function mapPlanFromDb(row) {
  return {
    id: row.id,
    kind: row.kind,
    title: row.title,
    target: Number(row.target || 0),
    current: Number(row.current || 0),
    dueDate: row.due_date || "",
    authorId: row.author_id
  };
}

export function mapPlanToDb(item, workspaceId, authorId) {
  return {
    id: item.id,
    workspace_id: workspaceId,
    author_id: item.authorId || authorId,
    kind: item.kind,
    title: item.title,
    target: Number(item.target || 0),
    current: Number(item.current || 0),
    due_date: item.dueDate || ""
  };
}

export async function saveUserProfileAndPrefs(userId, workspaceId, nextSettings, budgets) {
  const { error: prefErr } = await supabase.from("user_preferences").upsert(
    {
      user_id: userId,
      theme: nextSettings.theme,
      usage_mode: nextSettings.usageMode,
      subtitle: "Gestão Financeira",
      owner_name: nextSettings.ownerName || "Meu Perfil",
      gender: nextSettings.gender || "",
      age: nextSettings.age ? Number(nextSettings.age) : null,
      budgets
    },
    { onConflict: "user_id" }
  );
  if (prefErr) throw prefErr;

  if (workspaceId && nextSettings.ownerName) {
    await supabase
      .from("workspace_members")
      .update({ display_name: nextSettings.ownerName })
      .eq("workspace_id", workspaceId)
      .eq("user_id", userId);
  }
}

export async function loadCloudWorkspace(user) {
  const displayName = user.user_metadata?.full_name || user.email?.split("@")[0] || "Meu Perfil";

  const { data: wsId, error: rpcErr } = await supabase.rpc("ensure_user_workspace", {
    p_display_name: displayName
  });
  if (rpcErr) throw rpcErr;

  const [wsRes, memRes, prefRes, txRes, planRes, closRes] = await Promise.all([
    supabase.from("workspaces").select("*").eq("id", wsId).maybeSingle(),
    supabase.from("workspace_members").select("*").eq("workspace_id", wsId),
    supabase.from("user_preferences").select("*").eq("user_id", user.id).maybeSingle(),
    supabase.from("transactions").select("*").eq("workspace_id", wsId).order("created_at", { ascending: false }),
    supabase.from("planning_items").select("*").eq("workspace_id", wsId).order("created_at", { ascending: false }),
    supabase.from("monthly_closures").select("*").eq("workspace_id", wsId).order("closed_at", { ascending: false })
  ]);

  if (wsRes.error) throw wsRes.error;
  if (txRes.error) throw txRes.error;
  if (prefRes.error) throw prefRes.error;

  const defaultBudgets = {
    Mercado: 1800,
    Restaurante: 700,
    Transporte: 650,
    Lazer: 500,
    Compras: 600,
    Saúde: 450,
    Outros: 400
  };

  const prefs = prefRes.data || {};
  const members = (memRes.data || []).map((m) => ({
    id: m.user_id,
    name: m.display_name,
    role: m.role
  }));

  return {
    workspace: {
      id: wsId,
      name: wsRes.data?.name || "Minhas Finanças",
      inviteCode: wsRes.data?.invite_code || "",
      members
    },
    settings: {
      theme: prefs.theme || "dark",
      usageMode: prefs.usage_mode || "individual",
      ownerName: prefs.owner_name || displayName,
      gender: prefs.gender || "",
      age: prefs.age ?? ""
    },
    budgets: prefs.budgets || defaultBudgets,
    transactions: (txRes.data || []).map(mapTxFromDb),
    planning: (planRes.data || []).map(mapPlanFromDb),
    closures: (closRes.data || []).map((c) => ({
      id: c.id,
      year: c.year,
      month: c.month,
      closedAt: c.closed_at,
      closedBy: c.closed_by,
      summary: c.summary
    }))
  };
}
