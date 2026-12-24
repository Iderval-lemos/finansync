const BANK_NAMES = [
  "Nubank",
  "Caixa",
  "Santander Way",
  "Santander",
  "Itaú",
  "Bradesco",
  "Banco do Brasil",
  "Inter",
  "C6 Bank",
  "Mercado Pago",
  "PicPay",
  "XP"
];

function fmtBRL(value) {
  return Math.abs(Number(value || 0)).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL"
  });
}

export function extractBankName(tx) {
  const hay = `${tx?.bank || ""} ${tx?.cardBank || ""} ${tx?.paymentMethod || ""} ${tx?.description || ""}`;
  const lower = hay.toLowerCase();
  const hit = BANK_NAMES.find((b) => lower.includes(b.toLowerCase()));
  if (hit) return hit === "Santander" ? "Santander Way" : hit;
  if (lower.includes("cart")) {
    const cleaned = String(tx?.paymentMethod || "")
      .replace(/cart[aã]o\s*(de\s*cr[eé]dito)?\s*[-–:]?\s*/i, "")
      .trim();
    return cleaned || "Cartão";
  }
  return "";
}

export function isCardTransaction(tx) {
  const pay = String(tx?.paymentMethod || "").toLowerCase();
  const cat = String(tx?.category || "").toLowerCase();
  const desc = String(tx?.description || "").toLowerCase();
  return (
    pay.includes("cart") ||
    pay.includes("créd") ||
    pay.includes("cred") ||
    cat.includes("cart") ||
    desc.includes("fatura") ||
    Boolean(extractBankName(tx))
  );
}

export function getPartnerFallbackName(members, currentUserId, explicitName) {
  if (explicitName && String(explicitName).trim()) return String(explicitName).trim();
  if (Array.isArray(members)) {
    const other = members.find((m) => String(m?.id || m?.user_id || "") !== String(currentUserId || ""));
    if (other?.name || other?.display_name) return String(other.name || other.display_name);
  }
  return "Conta compartilhada";
}

export function buildTxNotification(tx, action, actorName) {
  const who = actorName || tx?.authorName || "Conta compartilhada";
  const amount = fmtBRL(tx?.amount);
  const desc = String(tx?.description || "Lançamento").trim();
  const k = String(tx?.kind || "").toLowerCase();
  const isCard = k !== "income" && isCardTransaction(tx);
  const bank = isCard ? extractBankName(tx) : "";

  if (k === "income" || k === "receita") {
    return {
      type: "income",
      title: action === "delete" ? "Ganho excluído" : action === "update" ? "Ganho atualizado" : action === "paid" ? "Ganho recebido" : "Novo ganho",
      message: `${who} ${action === "delete" ? "excluiu" : action === "update" ? "atualizou" : action === "paid" ? "confirmou o recebimento de" : "cadastrou"} ${amount} (${desc}).`
    };
  }

  if (isCard) {
    const cardLabel = bank ? `no cartão ${bank}` : "no cartão";
    return {
      type: "card",
      title: action === "delete" ? `Cartão ${bank || ""} — exclusão`.trim() : action === "paid" ? `Fatura ${bank || ""} paga`.trim() : action === "update" ? `Cartão ${bank || ""} atualizado`.trim() : `Compra no cartão ${bank || ""}`.trim(),
      message: `${who} ${action === "delete" ? "excluiu" : action === "paid" ? "marcou como pago" : action === "update" ? "atualizou" : "cadastrou"} ${amount} ${cardLabel} (${desc}).`
    };
  }

  const isFixed = k === "fixed" || k === "fixa";
  const kindLabel = isFixed ? "despesa fixa" : "despesa variável";
  return {
    type: isFixed ? "fixed" : "variable",
    title: action === "delete" ? `${isFixed ? "Despesa fixa" : "Despesa variável"} excluída` : action === "paid" ? "Conta paga" : action === "update" ? `${isFixed ? "Despesa fixa" : "Despesa variável"} atualizada` : `Nova ${kindLabel}`,
    message: `${who} ${action === "delete" ? "excluiu" : action === "paid" ? "marcou como paga a" : action === "update" ? "atualizou a" : "lançou uma"} ${kindLabel} de ${amount} (${desc}).`
  };
}

export function buildPlanNotification(plan, action, actorName) {
  const who = actorName || "Conta compartilhada";
  const rawType = String(plan?.type || "goal").toLowerCase();
  const label = rawType.includes("debt") || rawType.includes("div") || rawType.includes("dív")
    ? "dívida"
    : rawType.includes("pig") || rawType.includes("cofr")
    ? "cofrinho"
    : "meta";
  const iconType = label === "dívida" ? "debt" : label === "cofrinho" ? "piggy" : "goal";
  const titleTxt = String(plan?.title || plan?.description || label).trim();
  const target = Number(plan?.target ?? plan?.targetAmount ?? 0);
  const current = Number(plan?.current ?? plan?.currentAmount ?? 0);
  const isDone = target > 0 && current >= target;

  if (action === "delete") {
    return {
      type: iconType,
      title: `${label[0].toUpperCase() + label.slice(1)} excluída`,
      message: `${who} excluiu ${label === "cofrinho" ? "o cofrinho" : `a ${label}`} "${titleTxt}".`
    };
  }
  if (action === "update" && isDone) {
    return {
      type: iconType,
      title: label === "dívida" ? "Dívida quitada! 🎉" : label === "cofrinho" ? "Cofrinho completo! 🎉" : "Meta concluída! 🎉",
      message: `${who} completou 100% de "${titleTxt}" (${fmtBRL(target)}).`
    };
  }
  if (action === "update") {
    return {
      type: iconType,
      title: `Atualização em ${label}`,
      message: `${who} atualizou "${titleTxt}": ${fmtBRL(current)} de ${fmtBRL(target)}.`
    };
  }
  return {
    type: iconType,
    title: label === "cofrinho" ? "Novo cofrinho" : `Nova ${label}`,
    message: `${who} criou ${label === "cofrinho" ? "o cofrinho" : `a ${label}`} "${titleTxt}" (${fmtBRL(target)}).`
  };
}

export function loadStoredNotifs(wsId, userId) {
  try {
    const raw = localStorage.getItem(`finansync_notifs_${wsId}_${userId}`);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveStoredNotifs(wsId, userId, list) {
  try {
    localStorage.setItem(`finansync_notifs_${wsId}_${userId}`, JSON.stringify((list || []).slice(0, 60)));
  } catch {}
}

export function loadSnapshot(wsId, userId) {
  try {
    const raw = localStorage.getItem(`finansync_snap_${wsId}_${userId}`);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function saveSnapshot(wsId, userId, txs, plans) {
  try {
    const txMap = {};
    (txs || []).forEach((x) => {
      if (!x?.id) return;
      txMap[x.id] = `${x.updatedAt || ""}|${x.amount}|${x.status}|${x.description}|${x.paymentMethod || ""}`;
    });
    const planMap = {};
    (plans || []).forEach((p) => {
      if (!p?.id) return;
      planMap[p.id] = `${p.updatedAt || ""}|${p.current}|${p.target}|${p.title}`;
    });
    localStorage.setItem(`finansync_snap_${wsId}_${userId}`, JSON.stringify({ txMap, planMap }));
  } catch {}
}

export function formatRelativeTime(iso) {
  if (!iso) return "agora";
  const diffSec = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
  if (diffSec < 60) return "agora";
  if (diffSec < 3600) return `há ${Math.floor(diffSec / 60)} min`;
  if (diffSec < 86400) return `há ${Math.floor(diffSec / 3600)} h`;
  const d = new Date(iso);
  return `${String(d.getDate()).padStart(2, "0")}/${String(d.getMonth() + 1).padStart(2, "0")} ${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}
