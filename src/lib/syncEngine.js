const STORAGE_KEY = "finansync_state_v2";
const QUEUE_KEY = "finansync_sync_queue_v2";

export const MONTHS = [
  "JAN", "FEV", "MAR", "ABR", "MAI", "JUN",
  "JUL", "AGO", "SET", "OUT", "NOV", "DEZ"
];

export const CATEGORIES = [
  "🏠 Moradia",
  "🛒 Mercado",
  "🚌 Transporte",
  "🍽️ Restaurante",
  "❤️ Saúde",
  "🎮 Lazer",
  "🛍️ Compras",
  "🎓 Educação",
  "💵 Renda",
  "💰 Renda Extra",
  "🐾 Pets",
  "📺 Assinaturas",
  "🏋️ Academia / Esportes",
  "📄 Impostos e Taxas",
  "🛡️ Seguros",
  "👕 Vestuário",
  "🎁 Presentes e Doações",
  "🔧 Manutenção e Reparos",
  "✈️ Viagens",
  "💅 Beleza e Cuidados",
  "🏷️ Outros"
];

export function uid() {
  return typeof crypto !== "undefined" && crypto.randomUUID
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

export function createInitialSeed(mode = "example") {
  const now = new Date();
  const year = now.getFullYear();
  const curMonth = now.getMonth();
  const prevMonth = curMonth === 0 ? 11 : curMonth - 1;
  const prevYear = curMonth === 0 ? year - 1 : year;
  const isoNow = now.toISOString();

  const workspace = {
    id: "ws-casal-01",
    name: "Casa & Nós",
    inviteCode: "FINAN-2026-CASAL",
    members: [
      { id: "user-eu", name: "Eu", role: "owner", color: "#10B981" },
      { id: "user-esposa", name: "Esposa", role: "partner", color: "#F59E0B" }
    ]
  };

  const budgets = {
    Mercado: 1800,
    Restaurante: 700,
    Transporte: 650,
    Lazer: 500,
    Compras: 600,
    Saúde: 450,
    Outros: 400
  };

  if (mode === "empty") {
    return {
      workspace,
      currentUserId: "user-eu",
      budgets,
      transactions: [],
      planning: [],
      activities: [],
      closures: [],
      notifications: []
    };
  }

  const seedTransactions = [
    {
      id: uid(), year, month: curMonth, kind: "income",
      description: "Salário Mensal", amount: 7200, status: "Recebido",
      category: "Renda", paymentMethod: "Pix", recurrence: "Mensal",
      dueDay: 5, visibility: "shared", splitMode: "50_50", splitAuthorPct: 50,
      authorId: "user-eu", authorName: "Eu", createdAt: isoNow, updatedAt: isoNow,
      history: [{ at: isoNow, by: "Eu", action: "Criado", detail: "Lançamento inicial" }]
    },
    {
      id: uid(), year, month: curMonth, kind: "income",
      description: "Salário Esposa", amount: 5400, status: "Recebido",
      category: "Renda", paymentMethod: "Pix", recurrence: "Mensal",
      dueDay: 5, visibility: "shared", splitMode: "50_50", splitAuthorPct: 50,
      authorId: "user-esposa", authorName: "Esposa", createdAt: isoNow, updatedAt: isoNow,
      history: [{ at: isoNow, by: "Esposa", action: "Criado", detail: "Lançamento inicial" }]
    },
    {
      id: uid(), year, month: curMonth, kind: "income",
      description: "Freelance Consultoria", amount: 1400, status: "Previsto",
      category: "Renda Extra", paymentMethod: "Pix", recurrence: "Única",
      dueDay: 28, visibility: "private", splitMode: "author_100", splitAuthorPct: 100,
      authorId: "user-eu", authorName: "Eu", createdAt: isoNow, updatedAt: isoNow,
      history: [{ at: isoNow, by: "Eu", action: "Criado", detail: "Item privado" }]
    },
    {
      id: uid(), year, month: curMonth, kind: "fixed",
      description: "Aluguel + Condomínio", amount: 2850, status: "Pago",
      category: "Moradia", paymentMethod: "Pix", recurrence: "Mensal",
      dueDay: 10, visibility: "shared", splitMode: "50_50", splitAuthorPct: 50,
      authorId: "user-eu", authorName: "Eu", createdAt: isoNow, updatedAt: isoNow,
      history: [{ at: isoNow, by: "Eu", action: "Pago", detail: "Marcado como Pago" }]
    },
    {
      id: uid(), year, month: curMonth, kind: "fixed",
      description: "Energia Elétrica (Luz)", amount: 290, status: "Pendente",
      category: "Moradia", paymentMethod: "Débito", recurrence: "Mensal",
      dueDay: Math.min(28, now.getDate() + 2), visibility: "shared", splitMode: "50_50", splitAuthorPct: 50,
      authorId: "user-esposa", authorName: "Esposa", createdAt: isoNow, updatedAt: isoNow,
      history: [{ at: isoNow, by: "Esposa", action: "Criado", detail: "Vencimento próximo" }]
    },
    {
      id: uid(), year, month: curMonth, kind: "fixed",
      description: "Internet Fibra 600MB", amount: 139.9, status: "Pago",
      category: "Moradia", paymentMethod: "Débito", recurrence: "Mensal",
      dueDay: 12, visibility: "shared", splitMode: "50_50", splitAuthorPct: 50,
      authorId: "user-eu", authorName: "Eu", createdAt: isoNow, updatedAt: isoNow,
      history: [{ at: isoNow, by: "Eu", action: "Pago", detail: "Débito automático" }]
    },
    {
      id: uid(), year, month: curMonth, kind: "fixed",
      description: "Água / Saneamento", amount: 118, status: "Atrasado",
      category: "Moradia", paymentMethod: "Pix", recurrence: "Mensal",
      dueDay: Math.max(1, now.getDate() - 3), visibility: "shared", splitMode: "50_50", splitAuthorPct: 50,
      authorId: "user-esposa", authorName: "Esposa", createdAt: isoNow, updatedAt: isoNow,
      history: [{ at: isoNow, by: "Esposa", action: "Criado", detail: "Pendente de quitação" }]
    },
    {
      id: uid(), year, month: curMonth, kind: "variable",
      description: "Supermercado Atacadão", amount: 1240, status: "Pago",
      category: "Mercado", paymentMethod: "Crédito", installmentLabel: "",
      dueDay: 8, visibility: "shared", splitMode: "50_50", splitAuthorPct: 50,
      authorId: "user-esposa", authorName: "Esposa", createdAt: isoNow, updatedAt: isoNow,
      history: [{ at: isoNow, by: "Esposa", action: "Criado", detail: "Compra do mês" }]
    },
    {
      id: uid(), year, month: curMonth, kind: "variable",
      description: "Jantar Aniversário", amount: 340, status: "Pago",
      category: "Restaurante", paymentMethod: "Crédito", installmentLabel: "",
      dueDay: 14, visibility: "shared", splitMode: "custom", splitAuthorPct: 70,
      authorId: "user-eu", authorName: "Eu", createdAt: isoNow, updatedAt: isoNow,
      history: [{ at: isoNow, by: "Eu", action: "Criado", detail: "Divisão 70/30" }]
    },
    {
      id: uid(), year, month: curMonth, kind: "variable",
      description: "Combustível & Pedágio", amount: 480, status: "Pago",
      category: "Transporte", paymentMethod: "Pix", installmentLabel: "",
      dueDay: 15, visibility: "shared", splitMode: "50_50", splitAuthorPct: 50,
      authorId: "user-eu", authorName: "Eu", createdAt: isoNow, updatedAt: isoNow,
      history: [{ at: isoNow, by: "Eu", action: "Criado", detail: "Abastecimento" }]
    },
    {
      id: uid(), year, month: curMonth, kind: "variable",
      description: "Farmácia & Vitaminas", amount: 265, status: "Pago",
      category: "Saúde", paymentMethod: "Débito", installmentLabel: "",
      dueDay: 16, visibility: "shared", splitMode: "50_50", splitAuthorPct: 50,
      authorId: "user-esposa", authorName: "Esposa", createdAt: isoNow, updatedAt: isoNow,
      history: [{ at: isoNow, by: "Esposa", action: "Criado", detail: "Despesa compartilhada" }]
    },
    {
      id: uid(), year, month: curMonth, kind: "variable",
      description: "Notebook Trabalho (Parcela)", amount: 450, status: "Pendente",
      category: "Compras", paymentMethod: "Crédito Parcelado", installmentLabel: "4/10",
      dueDay: 22, visibility: "shared", splitMode: "author_100", splitAuthorPct: 100,
      authorId: "user-eu", authorName: "Eu", createdAt: isoNow, updatedAt: isoNow,
      history: [{ at: isoNow, by: "Eu", action: "Criado", detail: "100% autor" }]
    },
    {
      id: uid(), year: prevYear, month: prevMonth, kind: "income",
      description: "Salários Consolidados", amount: 12100, status: "Recebido",
      category: "Renda", paymentMethod: "Pix", recurrence: "Mensal",
      dueDay: 5, visibility: "shared", splitMode: "50_50", splitAuthorPct: 50,
      authorId: "user-eu", authorName: "Eu", createdAt: isoNow, updatedAt: isoNow,
      history: [{ at: isoNow, by: "Eu", action: "Criado", detail: "Fechamento anterior" }]
    },
    {
      id: uid(), year: prevYear, month: prevMonth, kind: "fixed",
      description: "Moradia & Contas Fixas", amount: 3350, status: "Pago",
      category: "Moradia", paymentMethod: "Pix", recurrence: "Mensal",
      dueDay: 10, visibility: "shared", splitMode: "50_50", splitAuthorPct: 50,
      authorId: "user-eu", authorName: "Eu", createdAt: isoNow, updatedAt: isoNow,
      history: [{ at: isoNow, by: "Eu", action: "Pago", detail: "Mês anterior" }]
    },
    {
      id: uid(), year: prevYear, month: prevMonth, kind: "variable",
      description: "Variáveis Consolidados", amount: 3120, status: "Pago",
      category: "Mercado", paymentMethod: "Crédito", installmentLabel: "",
      dueDay: 20, visibility: "shared", splitMode: "50_50", splitAuthorPct: 50,
      authorId: "user-esposa", authorName: "Esposa", createdAt: isoNow, updatedAt: isoNow,
      history: [{ at: isoNow, by: "Esposa", action: "Pago", detail: "Mês anterior" }]
    }
  ];

  const planning = [
    {
      id: uid(), kind: "goal", title: "Reserva de Emergência (6 meses)",
      target: 40000, current: 24500, dueDate: `${year + 1}-06-01`,
      visibility: "shared", authorId: "user-eu"
    },
    {
      id: uid(), kind: "goal", title: "Viagem Férias Casal",
      target: 12000, current: 5800, dueDate: `${year + 1}-11-15`,
      visibility: "shared", authorId: "user-esposa"
    },
    {
      id: uid(), kind: "debt", title: "Financiamento Veículo",
      target: 28000, current: 16200, dueDate: `${year + 2}-03-10`,
      visibility: "shared", authorId: "user-eu"
    },
    {
      id: uid(), kind: "piggybank", title: "Cofrinho Reforma Cozinha",
      target: 8000, current: 3150, dueDate: `${year + 1}-04-01`,
      visibility: "shared", authorId: "user-esposa"
    }
  ];

  const activities = [
    {
      id: uid(),
      actorId: "user-esposa",
      actorName: "Esposa",
      action: "adicionou",
      target: "Supermercado Atacadão (R$ 1.240,00)",
      at: isoNow,
      read: false
    },
    {
      id: uid(),
      actorId: "user-esposa",
      actorName: "Esposa",
      action: "alertou vencimento",
      target: "Energia Elétrica (Luz) — Pendente",
      at: isoNow,
      read: false
    },
    {
      id: uid(),
      actorId: "user-eu",
      actorName: "Eu",
      action: "marcou como pago",
      target: "Aluguel + Condomínio (R$ 2.850,00)",
      at: isoNow,
      read: true
    }
  ];

  return {
    workspace,
    currentUserId: "user-eu",
    budgets,
    transactions: seedTransactions,
    planning,
    activities,
    closures: [],
    notifications: activities.filter((a) => !a.read)
  };
}

export function loadAppState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialSeed("example");
    return JSON.parse(raw);
  } catch {
    return createInitialSeed("example");
  }
}

export function saveAppState(state) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (err) {
    console.error("Erro ao salvar localmente:", err);
  }
}

export function loadSyncQueue() {
  try {
    const raw = localStorage.getItem(QUEUE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function enqueueSyncMutation(mutation) {
  const queue = loadSyncQueue();
  const next = [
...queue,
    { id: uid(), queuedAt: new Date().toISOString(), retries: 0, ...mutation }
  ];
  localStorage.setItem(QUEUE_KEY, JSON.stringify(next));
  return next;
}

export function flushSyncQueue() {
  const queue = loadSyncQueue();
  localStorage.setItem(QUEUE_KEY, JSON.stringify([]));
  return { syncedCount: queue.length, remaining: [] };
}
