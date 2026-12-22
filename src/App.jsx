import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  ResponsiveContainer,
  ComposedChart,
  Bar,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  PieChart,
  Pie,
  Cell,
  Legend
} from "recharts";
import {
  LayoutDashboard,
  Receipt,
  Users,
  PiggyBank,
  FileBarChart2,
  Plus,
  TrendingUp,
  Wallet,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Lock,
  Globe,
  Bell,
  Download,
  Upload,
  Wifi,
  WifiOff,
  Copy,
  Check,
  Trash2,
  Edit3,
  History,
  ArrowUpRight,
  ArrowDownRight,
  Target,
  CreditCard,
  Sparkles,
  X,
  Share2,
  Printer
} from "lucide-react";
import {
  MONTHS,
  CATEGORIES,
  uid,
  createInitialSeed,
  loadAppState,
  saveAppState,
  loadSyncQueue,
  enqueueSyncMutation,
  flushSyncQueue
} from "./lib/syncEngine";
import { exportTransactionsToCSV, parseCSVImport } from "./lib/csvUtils";

const brl = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL"
});

const formatMoney = (v) => brl.format(Number(v || 0));

const CHART_COLORS = [
  "#10B981", "#F59E0B", "#38BDF8", "#A78BFA", "#FB7185", "#34D399", "#94A3B8"
];

function computePctDelta(current, previous) {
  if (!previous) return current > 0 ? 100 : 0;
  return ((current - previous) / Math.abs(previous)) * 100;
}

function summarizeMonth(list) {
  const incomes = list.filter((t) => t.kind === "income");
  const fixed = list.filter((t) => t.kind === "fixed");
  const variable = list.filter((t) => t.kind === "variable");

  const incomePlanned = incomes.reduce((acc, t) => acc + Number(t.amount || 0), 0);
  const incomeRealized = incomes
    .filter((t) => t.status === "Recebido")
    .reduce((acc, t) => acc + Number(t.amount || 0), 0);

  const fixedPlanned = fixed.reduce((acc, t) => acc + Number(t.amount || 0), 0);
  const fixedRealized = fixed
    .filter((t) => t.status === "Pago")
    .reduce((acc, t) => acc + Number(t.amount || 0), 0);

  const variablePlanned = variable.reduce((acc, t) => acc + Number(t.amount || 0), 0);
  const variableRealized = variable
    .filter((t) => t.status === "Pago")
    .reduce((acc, t) => acc + Number(t.amount || 0), 0);

  const balanceRealized = incomeRealized - (fixedRealized + variableRealized);
  const balanceProjected = incomePlanned - (fixedPlanned + variablePlanned);

  return {
    incomePlanned,
    incomeRealized,
    fixedPlanned,
    fixedRealized,
    variablePlanned,
    variableRealized,
    totalExpensesPlanned: fixedPlanned + variablePlanned,
    totalExpensesRealized: fixedRealized + variableRealized,
    balanceRealized,
    balanceProjected
  };
}

export default function App() {
  const now = new Date();
  const [state, setState] = useState(() => loadAppState());
  const [syncQueue, setSyncQueue] = useState(() => loadSyncQueue());
  const [isOnline, setIsOnline] = useState(() =>
    typeof navigator !== "undefined" ? navigator.onLine : true
  );
  const [simulatedOffline, setSimulatedOffline] = useState(false);

  const [activeTab, setActiveTab] = useState("dashboard");
  const [selectedYear, setSelectedYear] = useState(now.getFullYear());
  const [selectedMonth, setSelectedMonth] = useState(now.getMonth());

  const [kindFilter, setKindFilter] = useState("all");
  const [onlyPartnerFilter, setOnlyPartnerFilter] = useState(false);
  const [visibilityFilter, setVisibilityFilter] = useState("all");
  const [searchTerm, setSearchTerm] = useState("");

  const [quickModalOpen, setQuickModalOpen] = useState(false);
  const [editingTx, setEditingTx] = useState(null);
  const [historyTx, setHistoryTx] = useState(null);
  const [notifOpen, setNotifOpen] = useState(false);
  const [copiedInvite, setCopiedInvite] = useState(false);
  const [toast, setToast] = useState(null);
  const fileInputRef = useRef(null);

  const [form, setForm] = useState({
    kind: "variable",
    description: "",
    amount: "",
    status: "Pago",
    category: "Mercado",
    paymentMethod: "Pix",
    installmentLabel: "",
    dueDay: String(now.getDate()),
    recurrence: "Mensal",
    visibility: "shared",
    splitMode: "50_50",
    splitAuthorPct: 50
  });

  const [planForm, setPlanForm] = useState({
    kind: "goal",
    title: "",
    target: "",
    current: "",
    dueDate: `${now.getFullYear() + 1}-12-01`
  });

  const effectiveOnline = isOnline && !simulatedOffline;

  const currentUser = useMemo(
    () => state.workspace.members.find((m) => m.id === state.currentUserId) || state.workspace.members[0],
    [state.workspace.members, state.currentUserId]
  );

  const partnerUser = useMemo(
    () => state.workspace.members.find((m) => m.id !== currentUser.id) || state.workspace.members[0],
    [state.workspace.members, currentUser.id]
  );

  useEffect(() => {
    saveAppState(state);
  }, [state]);

  useEffect(() => {
    const goOnline = () => setIsOnline(true);
    const goOffline = () => setIsOnline(false);
    window.addEventListener("online", goOnline);
    window.addEventListener("offline", goOffline);
    return () => {
      window.removeEventListener("online", goOnline);
      window.removeEventListener("offline", goOffline);
    };
  }, []);

  useEffect(() => {
    if (effectiveOnline && syncQueue.length > 0) {
      const result = flushSyncQueue();
      setSyncQueue(result.remaining);
      showToast(`${result.syncedCount} alteração(ões) offline sincronizada(s)!`);
    }
  }, [effectiveOnline, syncQueue.length]);

  function showToast(msg) {
    setToast(msg);
    setTimeout(() => setToast(null), 3200);
  }

  function sendBrowserNotification(title, body) {
    if (typeof Notification !== "undefined" && Notification.permission === "granted") {
      try {
        new Notification(title, { body });
      } catch {
        // Silencioso caso o navegador exija SW
      }
    }
  }

  function requestPushPermission() {
    if (typeof Notification === "undefined") {
      showToast("Este navegador não suporta notificações WebPush.");
      return;
    }
    Notification.requestPermission().then((perm) => {
      if (perm === "granted") {
        showToast("Notificações WebPush ativadas!");
        sendBrowserNotification("FinanSync", "Alertas da conta compartilhada ativados.");
      } else {
        showToast("Permissão de notificação negada.");
      }
    });
  }

  function registerMutation(type, payload) {
    if (!effectiveOnline) {
      const nextQueue = enqueueSyncMutation({ type, payload });
      setSyncQueue(nextQueue);
    }
  }

  const visibleTransactions = useMemo(
    () =>
      state.transactions.filter(
        (t) => t.visibility === "shared" || t.authorId === currentUser.id
      ),
    [state.transactions, currentUser.id]
  );

  const monthTransactions = useMemo(
    () =>
      visibleTransactions.filter(
        (t) => t.year === selectedYear && t.month === selectedMonth
      ),
    [visibleTransactions, selectedYear, selectedMonth]
  );

  const prevMonthInfo = useMemo(() => {
    const pm = selectedMonth === 0 ? 11 : selectedMonth - 1;
    const py = selectedMonth === 0 ? selectedYear - 1 : selectedYear;
    const list = visibleTransactions.filter((t) => t.year === py && t.month === pm);
    return { month: pm, year: py, summary: summarizeMonth(list), count: list.length };
  }, [visibleTransactions, selectedYear, selectedMonth]);

  const monthSummary = useMemo(() => summarizeMonth(monthTransactions), [monthTransactions]);

  const annualSeries = useMemo(() => {
    return MONTHS.map((label, idx) => {
      const list = visibleTransactions.filter(
        (t) => t.year === selectedYear && t.month === idx
      );
      const s = summarizeMonth(list);
      return {
        name: label,
        Ganhos: Number(s.incomePlanned.toFixed(2)),
        Fixas: Number(s.fixedPlanned.toFixed(2)),
        Variáveis: Number(s.variablePlanned.toFixed(2)),
        Balanço: Number(s.balanceProjected.toFixed(2))
      };
    });
  }, [visibleTransactions, selectedYear]);

  const categoryBreakdown = useMemo(() => {
    const map = {};
    monthTransactions
      .filter((t) => t.kind === "variable")
      .forEach((t) => {
        map[t.category] = (map[t.category] || 0) + Number(t.amount || 0);
      });
    return Object.entries(map)
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value);
  }, [monthTransactions]);

  const dueAlerts = useMemo(() => {
    const today = now.getDate();
    return monthTransactions
      .filter((t) => t.kind !== "income" && t.status !== "Pago")
      .filter((t) => t.status === "Atrasado" || (t.dueDay && t.dueDay - today <= 5))
      .sort((a, b) => (a.dueDay || 31) - (b.dueDay || 31));
  }, [monthTransactions]);

  const coupleSettlement = useMemo(() => {
    const sharedExpenses = monthTransactions.filter(
      (t) => t.kind !== "income" && t.visibility === "shared"
    );
    const stats = {};
    state.workspace.members.forEach((m) => {
      stats[m.id] = { name: m.name, paid: 0, fairShare: 0, count: 0 };
    });

    sharedExpenses.forEach((t) => {
      const val = Number(t.amount || 0);
      if (stats[t.authorId]) {
        stats[t.authorId].count += 1;
        if (t.status === "Pago") stats[t.authorId].paid += val;
      }

      const authorPct =
        t.splitMode === "author_100"
          ? 1
          : t.splitMode === "custom"
            ? Number(t.splitAuthorPct || 50) / 100
            : 0.5;
      const otherMembers = state.workspace.members.filter((m) => m.id !== t.authorId);
      const otherPct = otherMembers.length > 0 ? (1 - authorPct) / otherMembers.length : 0;

      if (stats[t.authorId]) stats[t.authorId].fairShare += val * authorPct;
      otherMembers.forEach((om) => {
        if (stats[om.id]) stats[om.id].fairShare += val * otherPct;
      });
    });

    return Object.values(stats);
  }, [monthTransactions, state.workspace.members]);

  const top5Variables = useMemo(() => {
    return [...monthTransactions]
      .filter((t) => t.kind === "variable")
      .sort((a, b) => Number(b.amount) - Number(a.amount))
      .slice(0, 5);
  }, [monthTransactions]);

  const filteredTransactions = useMemo(() => {
    return monthTransactions.filter((t) => {
      if (kindFilter !== "all" && t.kind !== kindFilter) return false;
      if (onlyPartnerFilter && t.authorId !== partnerUser.id) return false;
      if (visibilityFilter !== "all" && t.visibility !== visibilityFilter) return false;
      if (
        searchTerm &&
        !`${t.description} ${t.category} ${t.paymentMethod}`
          .toLowerCase()
          .includes(searchTerm.toLowerCase())
      ) {
        return false;
      }
      return true;
    });
  }, [monthTransactions, kindFilter, onlyPartnerFilter, visibilityFilter, searchTerm, partnerUser.id]);

  function openNewModal(defaultKind = "variable") {
    setEditingTx(null);
    setForm({
      kind: defaultKind,
      description: "",
      amount: "",
      status: defaultKind === "income" ? "Recebido" : defaultKind === "fixed" ? "Pendente" : "Pago",
      category: defaultKind === "income" ? "Renda" : defaultKind === "fixed" ? "Moradia" : "Mercado",
      paymentMethod: "Pix",
      installmentLabel: "",
      dueDay: String(now.getDate()),
      recurrence: defaultKind === "fixed" ? "Mensal" : "Única",
      visibility: "shared",
      splitMode: "50_50",
      splitAuthorPct: 50
    });
    setQuickModalOpen(true);
  }

  function openEditModal(tx) {
    setEditingTx(tx);
    setForm({
      kind: tx.kind,
      description: tx.description,
      amount: String(tx.amount),
      status: tx.status,
      category: tx.category || "Outros",
      paymentMethod: tx.paymentMethod || "Pix",
      installmentLabel: tx.installmentLabel || "",
      dueDay: String(tx.dueDay || 10),
      recurrence: tx.recurrence || "Mensal",
      visibility: tx.visibility || "shared",
      splitMode: tx.splitMode || "50_50",
      splitAuthorPct: tx.splitAuthorPct ?? 50
    });
    setQuickModalOpen(true);
  }

  function handleSaveTransaction(e) {
    e.preventDefault();
    const numericAmount = parseFloat(String(form.amount).replace(",", ".")) || 0;
    if (!form.description.trim() || numericAmount <= 0) {
      showToast("Preencha descrição e valor válido.");
      return;
    }

    const nowIso = new Date().toISOString();

    if (editingTx) {
      const updated = {
        ...editingTx,
        ...form,
        amount: numericAmount,
        dueDay: Number(form.dueDay) || 10,
        updatedAt: nowIso,
        history: [
          ...(editingTx.history || []),
          {
            at: nowIso,
            by: currentUser.name,
            action: "Editado",
            detail: `${form.description} — ${formatMoney(numericAmount)} (${form.status})`
          }
        ]
      };

      const act = {
        id: uid(),
        actorId: currentUser.id,
        actorName: currentUser.name,
        action: "editou",
        target: `${form.description} (${formatMoney(numericAmount)})`,
        at: nowIso,
        read: false
      };

      setState((prev) => ({
        ...prev,
        transactions: prev.transactions.map((t) => (t.id === editingTx.id ? updated : t)),
        activities: [act, ...prev.activities],
        notifications: [act, ...prev.notifications]
      }));
      registerMutation("UPDATE_TX", updated);
      if (form.visibility === "shared") {
        sendBrowserNotification("FinanSync — Edição", `${currentUser.name} editou ${form.description}`);
      }
      showToast("Lançamento atualizado!");
    } else {
      const created = {
        id: uid(),
        year: selectedYear,
        month: selectedMonth,
        ...form,
        amount: numericAmount,
        dueDay: Number(form.dueDay) || 10,
        authorId: currentUser.id,
        authorName: currentUser.name,
        createdAt: nowIso,
        updatedAt: nowIso,
        history: [
          {
            at: nowIso,
            by: currentUser.name,
            action: "Criado",
            detail: `${form.status} • ${form.visibility === "private" ? "Privado" : "Compartilhado"}`
          }
        ]
      };

      const act = {
        id: uid(),
        actorId: currentUser.id,
        actorName: currentUser.name,
        action: "adicionou",
        target: `${form.description} (${formatMoney(numericAmount)})`,
        at: nowIso,
        read: false
      };

      setState((prev) => ({
        ...prev,
        transactions: [created, ...prev.transactions],
        activities: form.visibility === "shared" ? [act, ...prev.activities] : prev.activities,
        notifications: form.visibility === "shared" ? [act, ...prev.notifications] : prev.notifications
      }));
      registerMutation("CREATE_TX", created);
      if (form.visibility === "shared") {
        sendBrowserNotification("FinanSync — Novo lançamento", `${currentUser.name} adicionou ${form.description}`);
      }
      showToast(effectiveOnline ? "Lançamento salvo!" : "Salvo offline — aguardando sincronização.");
    }

    setQuickModalOpen(false);
  }

  function toggleTransactionPaid(tx) {
    const nowIso = new Date().toISOString();
    const nextStatus =
      tx.kind === "income"
        ? tx.status === "Recebido" ? "Previsto" : "Recebido"
        : tx.status === "Pago" ? "Pendente" : "Pago";

    const updated = {
      ...tx,
      status: nextStatus,
      updatedAt: nowIso,
      history: [
        ...(tx.history || []),
        { at: nowIso, by: currentUser.name, action: nextStatus, detail: `Status alterado para ${nextStatus}` }
      ]
    };

    const act = {
      id: uid(),
      actorId: currentUser.id,
      actorName: currentUser.name,
      action: `marcou como ${nextStatus.toLowerCase()}`,
      target: `${tx.description} (${formatMoney(tx.amount)})`,
      at: nowIso,
      read: false
    };

    setState((prev) => ({
      ...prev,
      transactions: prev.transactions.map((item) => (item.id === tx.id ? updated : item)),
      activities: tx.visibility === "shared" ? [act, ...prev.activities] : prev.activities,
      notifications: tx.visibility === "shared" ? [act, ...prev.notifications] : prev.notifications
    }));
    registerMutation("STATUS_TX", updated);
    if (tx.visibility === "shared") {
      sendBrowserNotification("FinanSync — Status", `${currentUser.name} marcou ${tx.description} como ${nextStatus}`);
    }
  }

  function deleteTransaction(tx) {
    const nowIso = new Date().toISOString();
    const act = {
      id: uid(),
      actorId: currentUser.id,
      actorName: currentUser.name,
      action: "excluiu",
      target: `${tx.description} (${formatMoney(tx.amount)})`,
      at: nowIso,
      read: false
    };

    setState((prev) => ({
      ...prev,
      transactions: prev.transactions.filter((item) => item.id !== tx.id),
      activities: tx.visibility === "shared" ? [act, ...prev.activities] : prev.activities,
      notifications: tx.visibility === "shared" ? [act, ...prev.notifications] : prev.notifications
    }));
    registerMutation("DELETE_TX", { id: tx.id });
    showToast("Lançamento removido.");
  }

  function handleAddPlanItem(e) {
    e.preventDefault();
    const target = parseFloat(planForm.target) || 0;
    const current = parseFloat(planForm.current) || 0;
    if (!planForm.title.trim() || target <= 0) return;

    const item = {
      id: uid(),
      kind: planForm.kind,
      title: planForm.title.trim(),
      target,
      current,
      dueDate: planForm.dueDate,
      visibility: "shared",
      authorId: currentUser.id
    };

    setState((prev) => ({ ...prev, planning: [item, ...prev.planning] }));
    registerMutation("CREATE_PLAN", item);
    setPlanForm({ ...planForm, title: "", target: "", current: "" });
    showToast("Item adicionado ao Planejamento!");
  }

  function handleAllocateSurplus(itemId, amountToAdd) {
    if (amountToAdd <= 0) {
      showToast("Não há saldo positivo realizado neste mês para aportar.");
      return;
    }
    const nowIso = new Date().toISOString();
    const targetItem = state.planning.find((p) => p.id === itemId);
    if (!targetItem) return;

    const act = {
      id: uid(),
      actorId: currentUser.id,
      actorName: currentUser.name,
      action: "aportou sobra do mês em",
      target: `${targetItem.title} (+${formatMoney(amountToAdd)})`,
      at: nowIso,
      read: false
    };

    setState((prev) => ({
      ...prev,
      planning: prev.planning.map((p) =>
        p.id === itemId ? { ...p, current: Number(p.current || 0) + amountToAdd } : p
      ),
      activities: [act, ...prev.activities],
      notifications: [act, ...prev.notifications]
    }));
    showToast(`Aporte de ${formatMoney(amountToAdd)} realizado em ${targetItem.title}!`);
  }

  function handleCloseMonth() {
    const nowIso = new Date().toISOString();
    const existingIdx = state.closures.findIndex(
      (c) => c.year === selectedYear && c.month === selectedMonth
    );
    const closure = {
      id: uid(),
      year: selectedYear,
      month: selectedMonth,
      closedAt: nowIso,
      closedBy: currentUser.name,
      summary: monthSummary,
      top5: top5Variables
    };

    setState((prev) => {
      const nextClosures =
        existingIdx >= 0
          ? prev.closures.map((c, idx) => (idx === existingIdx ? closure : c))
          : [closure, ...prev.closures];
      return { ...prev, closures: nextClosures };
    });
    showToast(`Fechamento de ${MONTHS[selectedMonth]}/${selectedYear} gerado!`);
  }

  function handleImportCSV(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const imported = parseCSVImport(String(ev.target?.result || ""), selectedYear, selectedMonth, currentUser);
      if (imported.length === 0) {
        showToast("Nenhuma linha válida encontrada no CSV.");
        return;
      }
      setState((prev) => ({
        ...prev,
        transactions: [...imported, ...prev.transactions]
      }));
      showToast(`${imported.length} lançamento(s) importado(s)!`);
    };
    reader.readAsText(file, "UTF-8");
    e.target.value = "";
  }

  function resetSeed(mode) {
    const fresh = createInitialSeed(mode);
    setState(fresh);
    showToast(mode === "empty" ? "Base zerada pronta para seus lançamentos!" : "Dados de exemplo restaurados!");
  }

  const unreadCount = state.notifications.filter((n) => !n.read).length;

  const navItems = [
    { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
    { id: "transactions", label: "Lançamentos", icon: Receipt },
    { id: "shared", label: "Compartilhado", icon: Users, badge: unreadCount },
    { id: "planning", label: "Planejamento", icon: PiggyBank },
    { id: "reports", label: "Relatórios", icon: FileBarChart2 }
  ];

  const incomeDelta = computePctDelta(monthSummary.incomeRealized, prevMonthInfo.summary.incomeRealized);
  const expenseDelta = computePctDelta(monthSummary.totalExpensesRealized, prevMonthInfo.summary.totalExpensesRealized);
  const balanceDelta = computePctDelta(monthSummary.balanceRealized, prevMonthInfo.summary.balanceRealized);

  return (
    <div className="min-h-screen bg-[#0F1412] text-[#EFE3CF] pb-24 md:pb-10 selection:bg-emerald-500/30">
      {toast && (
        <div className="no-print fixed top-4 right-4 z-50 bg-[#1B2420] border border-emerald-500/30 text-[#EFE3CF] px-4 py-2.5 rounded-xl shadow-2xl flex items-center gap-2 text-sm">
          <Sparkles className="w-4 h-4 text-emerald-400" />
          <span>{toast}</span>
        </div>
      )}

      <header className="no-print sticky top-0 z-30 bg-[#0F1412]/90 backdrop-blur-md border-b border-[#EFE3CF]/10">
        <div className="max-w-7xl mx-auto px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center">
              <Wallet className="w-5 h-5 text-emerald-400" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="font-semibold tracking-tight text-base">FinanSync</h1>
                <span className="text-[11px] px-2 py-0.5 rounded-full bg-[#1B2420] border border-[#EFE3CF]/10 text-[#EFE3CF]/70">
                  {state.workspace.name}
                </span>
              </div>
              <p className="text-xs text-[#EFE3CF]/50">Controle Pessoal & Casal Offline-First</p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <button
              onClick={() => setSimulatedOffline((v) => !v)}
              title="Clique para testar modo offline e fila de sincronização"
              className={`px-2.5 py-1.5 rounded-lg border text-xs flex items-center gap-1.5 transition ${
                effectiveOnline
                  ? "bg-emerald-500/10 border-emerald-500/20 text-emerald-400"
                  : "bg-amber-500/10 border-amber-500/30 text-amber-400"
              }`}
            >
              {effectiveOnline ? <Wifi className="w-3.5 h-3.5" /> : <WifiOff className="w-3.5 h-3.5" />}
              <span>{effectiveOnline ? "Online" : "Offline"}</span>
              {syncQueue.length > 0 && (
                <span className="ml-1 px-1.5 bg-amber-500/20 rounded text-[10px] font-semibold tabular-nums">
                  {syncQueue.length} fila
                </span>
              )}
            </button>

            <div className="flex items-center bg-[#151C19] border border-[#EFE3CF]/10 rounded-lg p-0.5 text-xs">
              {state.workspace.members.map((member) => (
                <button
                  key={member.id}
                  onClick={() =>
                    setState((prev) => ({ ...prev, currentUserId: member.id }))
                  }
                  className={`px-2.5 py-1 rounded-md transition ${
                    currentUser.id === member.id
                      ? "bg-[#EFE3CF] text-[#0F1412] font-medium"
                      : "text-[#EFE3CF]/60 hover:text-[#EFE3CF]"
                  }`}
                >
                  {member.name}
                </button>
              ))}
            </div>

            <div className="relative">
              <button
                onClick={() => {
                  setNotifOpen((o) => !o);
                  setState((prev) => ({
                    ...prev,
                    notifications: prev.notifications.map((n) => ({ ...n, read: true }))
                  }));
                }}
                className="p-2 rounded-lg bg-[#151C19] border border-[#EFE3CF]/10 hover:border-[#EFE3CF]/25 relative"
              >
                <Bell className="w-4 h-4 text-[#EFE3CF]/80" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-amber-500 text-[#0F1412] text-[10px] font-bold flex items-center justify-center">
                    {unreadCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 bg-[#151C19] border border-[#EFE3CF]/15 rounded-2xl shadow-2xl p-3 z-50">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-semibold uppercase tracking-wider text-[#EFE3CF]/70">
                      Notificações
                    </span>
                    <button
                      onClick={requestPushPermission}
                      className="text-[11px] text-emerald-400 hover:underline"
                    >
                      Ativar WebPush
                    </button>
                  </div>
                  <div className="space-y-2 max-h-60 overflow-y-auto">
                    {state.activities.slice(0, 6).map((act) => (
                      <div key={act.id} className="text-xs p-2 rounded-lg bg-[#1B2420] border border-[#EFE3CF]/5">
                        <span className="font-semibold text-emerald-400">{act.actorName}</span>{" "}
                        <span className="text-[#EFE3CF]/70">{act.action}</span>{" "}
                        <span className="text-[#EFE3CF]">{act.target}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <button
              onClick={() => openNewModal("variable")}
              className="hidden md:flex items-center gap-1.5 bg-emerald-500 hover:bg-emerald-400 text-[#0F1412] font-semibold text-xs px-3.5 py-2 rounded-xl transition"
            >
              <Plus className="w-4 h-4" />
              Novo Lançamento
            </button>
          </div>
        </div>

        <div className="max-w-7xl mx-auto px-4 pb-3 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
          <nav className="hidden md:flex items-center gap-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium transition ${
                    active
                      ? "bg-[#1B2420] text-[#EFE3CF] border border-[#EFE3CF]/15"
                      : "text-[#EFE3CF]/60 hover:text-[#EFE3CF]"
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{item.label}</span>
                  {item.badge > 0 && (
                    <span className="px-1.5 rounded-full bg-amber-500/20 text-amber-400 text-[10px]">
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          <div className="flex items-center gap-1.5 overflow-x-auto">
            <select
              value={selectedYear}
              onChange={(e) => setSelectedYear(Number(e.target.value))}
              className="bg-[#151C19] border border-[#EFE3CF]/15 rounded-lg px-2 py-1 text-xs font-semibold tabular-nums"
            >
              {[now.getFullYear() - 1, now.getFullYear(), now.getFullYear() + 1].map((y) => (
                <option key={y} value={y}>{y}</option>
              ))}
            </select>
            <div className="flex items-center gap-1">
              {MONTHS.map((m, idx) => (
                <button
                  key={m}
                  onClick={() => setSelectedMonth(idx)}
                  className={`px-2 py-1 rounded-md text-[11px] font-medium transition ${
                    selectedMonth === idx
                      ? "bg-emerald-500 text-[#0F1412] font-bold"
                      : "bg-[#151C19] text-[#EFE3CF]/60 hover:text-[#EFE3CF] border border-[#EFE3CF]/5"
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 pt-6 space-y-6">
        {activeTab === "dashboard" && (
          <>
            <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <KPICard
                title="Ganhos Realizados"
                value={formatMoney(monthSummary.incomeRealized)}
                subtitle={`Previsto: ${formatMoney(monthSummary.incomePlanned)}`}
                delta={incomeDelta}
                tone="emerald"
                icon={TrendingUp}
              />
              <KPICard
                title="Despesas Fixas (Pagas)"
                value={formatMoney(monthSummary.fixedRealized)}
                subtitle={`Total mês: ${formatMoney(monthSummary.fixedPlanned)}`}
                delta={computePctDelta(monthSummary.fixedRealized, prevMonthInfo.summary.fixedRealized)}
                tone="amber"
                invertDelta
                icon={Clock}
              />
              <KPICard
                title="Despesas Variáveis"
                value={formatMoney(monthSummary.variableRealized)}
                subtitle={`Lançado: ${formatMoney(monthSummary.variablePlanned)}`}
                delta={expenseDelta}
                tone="rose"
                invertDelta
                icon={CreditCard}
              />
              <KPICard
                title="Balanço do Mês"
                value={formatMoney(monthSummary.balanceRealized)}
                subtitle={`Projeção: ${formatMoney(monthSummary.balanceProjected)}`}
                delta={balanceDelta}
                tone={monthSummary.balanceRealized >= 0 ? "emerald" : "rose"}
                icon={Wallet}
              />
            </section>

            <section className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              <div className="lg:col-span-2 bg-[#151C19] border border-[#EFE3CF]/10 rounded-2xl p-5">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <h2 className="text-sm font-semibold">Evolução Mensal ({selectedYear})</h2>
                    <p className="text-xs text-[#EFE3CF]/50">Ganhos x Fixas x Variáveis x Balanço</p>
                  </div>
                </div>
                <div className="h-72 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <ComposedChart data={annualSeries}>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(239,227,207,0.06)" />
                      <XAxis dataKey="name" stroke="#EFE3CF" opacity={0.5} fontSize={11} />
                      <YAxis stroke="#EFE3CF" opacity={0.5} fontSize={11} />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: "#151C19",
                          borderColor: "rgba(239,227,207,0.15)",
                          borderRadius: "12px",
                          color: "#EFE3CF",
                          fontSize: "12px"
                        }}
                        formatter={(value) => formatMoney(value)}
                      />
                      <Legend wrapperStyle={{ fontSize: "12px" }} />
                      <Bar dataKey="Ganhos" fill="#10B981" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="Fixas" fill="#F59E0B" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="Variáveis" fill="#FB7185" radius={[4, 4, 0, 0]} />
                      <Line type="monotone" dataKey="Balanço" stroke="#38BDF8" strokeWidth={2} dot={{ r: 3 }} />
                    </ComposedChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="bg-[#151C19] border border-[#EFE3CF]/10 rounded-2xl p-5">
                <h2 className="text-sm font-semibold mb-1">Gastos Variáveis por Categoria</h2>
                <p className="text-xs text-[#EFE3CF]/50 mb-4">{MONTHS[selectedMonth]} / {selectedYear}</p>
                {categoryBreakdown.length === 0 ? (
                  <div className="h-60 flex items-center justify-center text-xs text-[#EFE3CF]/40">
                    Sem despesas variáveis neste mês.
                  </div>
                ) : (
                  <div className="h-64 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={categoryBreakdown}
                          dataKey="value"
                          nameKey="name"
                          cx="50%"
                          cy="45%"
                          innerRadius={48}
                          outerRadius={76}
                          paddingAngle={3}
                        >
                          {categoryBreakdown.map((_, idx) => (
                            <Cell key={idx} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                          ))}
                        </Pie>
                        <Tooltip
                          contentStyle={{
                            backgroundColor: "#151C19",
                            borderColor: "rgba(239,227,207,0.15)",
                            borderRadius: "12px",
                            fontSize: "12px"
                          }}
                          formatter={(v) => formatMoney(v)}
                        />
                        <Legend wrapperStyle={{ fontSize: "11px" }} />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </div>
            </section>

            <section className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              <div className="bg-[#151C19] border border-[#EFE3CF]/10 rounded-2xl p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 text-amber-400" />
                    Vencimentos & Pendências
                  </h3>
                  <span className="text-xs text-[#EFE3CF]/50">{dueAlerts.length} alerta(s)</span>
                </div>
                {dueAlerts.length === 0 ? (
                  <p className="text-xs text-emerald-400/80 py-4">Nenhuma conta atrasada ou próxima do vencimento.</p>
                ) : (
                  <div className="space-y-2">
                    {dueAlerts.slice(0, 5).map((tx) => (
                      <div
                        key={tx.id}
                        className="flex items-center justify-between p-2.5 rounded-xl bg-[#1B2420] border border-[#EFE3CF]/5 text-xs"
                      >
                        <div>
                          <p className="font-medium">{tx.description}</p>
                          <p className="text-[11px] text-[#EFE3CF]/50">
                            Dia {tx.dueDay} •{" "}
                            <span className={tx.status === "Atrasado" ? "text-rose-400" : "text-amber-400"}>
                              {tx.status}
                            </span>
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="font-semibold tabular-nums">{formatMoney(tx.amount)}</span>
                          <button
                            onClick={() => toggleTransactionPaid(tx)}
                            className="px-2 py-1 rounded-lg bg-emerald-500/15 text-emerald-400 hover:bg-emerald-500/25"
                          >
                            Pagar
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="bg-[#151C19] border border-[#EFE3CF]/10 rounded-2xl p-5 space-y-3">
                <h3 className="text-sm font-semibold">Limites por Categoria</h3>
                <div className="space-y-3">
                  {Object.entries(state.budgets).slice(0, 5).map(([cat, limit]) => {
                    const spent = monthTransactions
                      .filter((t) => t.kind === "variable" && t.category === cat)
                      .reduce((s, t) => s + Number(t.amount || 0), 0);
                    const pct = Math.min(100, (spent / limit) * 100);
                    const over = spent > limit;
                    return (
                      <div key={cat} className="space-y-1">
                        <div className="flex justify-between text-xs">
                          <span className="text-[#EFE3CF]/80">{cat}</span>
                          <span className={`tabular-nums ${over ? "text-rose-400 font-semibold" : "text-[#EFE3CF]/60"}`}>
                            {formatMoney(spent)} / {formatMoney(limit)}
                          </span>
                        </div>
                        <div className="h-1.5 w-full rounded-full bg-[#1B2420] overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all ${
                              over ? "bg-rose-500" : pct > 80 ? "bg-amber-400" : "bg-emerald-500"
                            }`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="bg-[#151C19] border border-[#EFE3CF]/10 rounded-2xl p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold">Atualizações da Conta Compartilhada</h3>
                  <button
                    onClick={() => setActiveTab("shared")}
                    className="text-xs text-emerald-400 hover:underline"
                  >
                    Ver feed
                  </button>
                </div>
                <div className="space-y-2">
                  {state.activities
                    .filter((a) => a.actorId === partnerUser.id)
                    .slice(0, 4)
                    .map((act) => (
                      <div key={act.id} className="p-2.5 rounded-xl bg-[#1B2420] border border-[#EFE3CF]/5 text-xs">
                        <div className="flex justify-between text-[11px] text-[#EFE3CF]/40 mb-0.5">
                          <span className="text-amber-400 font-medium">{act.actorName}</span>
                          <span>{new Date(act.at).toLocaleDateString("pt-BR")}</span>
                        </div>
                        <p className="text-[#EFE3CF]/85">
                          {act.action} <span className="font-medium">{act.target}</span>
                        </p>
                      </div>
                    ))}
                  {state.activities.filter((a) => a.actorId === partnerUser.id).length === 0 && (
                    <p className="text-xs text-[#EFE3CF]/40 py-4">Sem lançamentos recentes do parceiro.</p>
                  )}
                </div>
              </div>
            </section>
          </>
        )}

        {activeTab === "transactions" && (
          <section className="space-y-4">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              <div className="bg-[#151C19] border border-[#EFE3CF]/10 rounded-xl p-4">
                <span className="text-xs text-[#EFE3CF]/50">Total Ganhos</span>
                <p className="text-lg font-bold text-emerald-400 tabular-nums">{formatMoney(monthSummary.incomeRealized)}</p>
                <span className="text-[11px] text-[#EFE3CF]/40">Previsto: {formatMoney(monthSummary.incomePlanned)}</span>
              </div>
              <div className="bg-[#151C19] border border-[#EFE3CF]/10 rounded-xl p-4">
                <span className="text-xs text-[#EFE3CF]/50">Despesas Fixas</span>
                <p className="text-lg font-bold text-amber-400 tabular-nums">{formatMoney(monthSummary.fixedRealized)}</p>
                <span className="text-[11px] text-[#EFE3CF]/40">Previsto: {formatMoney(monthSummary.fixedPlanned)}</span>
              </div>
              <div className="bg-[#151C19] border border-[#EFE3CF]/10 rounded-xl p-4">
                <span className="text-xs text-[#EFE3CF]/50">Despesas Variáveis</span>
                <p className="text-lg font-bold text-rose-400 tabular-nums">{formatMoney(monthSummary.variableRealized)}</p>
                <span className="text-[11px] text-[#EFE3CF]/40">Lançado: {formatMoney(monthSummary.variablePlanned)}</span>
              </div>
              <div className="bg-[#151C19] border border-[#EFE3CF]/10 rounded-xl p-4">
                <span className="text-xs text-[#EFE3CF]/50">Balanço ({MONTHS[selectedMonth]})</span>
                <p className={`text-lg font-bold tabular-nums ${monthSummary.balanceRealized >= 0 ? "text-emerald-400" : "text-rose-400"}`}>
                  {formatMoney(monthSummary.balanceRealized)}
                </p>
                <span className="text-[11px] text-[#EFE3CF]/40">Projeção: {formatMoney(monthSummary.balanceProjected)}</span>
              </div>
            </div>

            <div className="bg-[#151C19] border border-[#EFE3CF]/10 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                {[
                  { id: "all", label: "Todos" },
                  { id: "income", label: "Ganhos" },
                  { id: "fixed", label: "Despesas Fixas" },
                  { id: "variable", label: "Despesas Variáveis" }
                ].map((f) => (
                  <button
                    key={f.id}
                    onClick={() => setKindFilter(f.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium transition ${
                      kindFilter === f.id
                        ? "bg-[#EFE3CF] text-[#0F1412]"
                        : "bg-[#1B2420] text-[#EFE3CF]/70 hover:text-[#EFE3CF]"
                    }`}
                  >
                    {f.label}
                  </button>
                ))}

                <button
                  onClick={() => setOnlyPartnerFilter((v) => !v)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition ${
                    onlyPartnerFilter
                      ? "bg-amber-500/20 border-amber-500/40 text-amber-300"
                      : "bg-[#1B2420] border-[#EFE3CF]/10 text-[#EFE3CF]/70"
                  }`}
                >
                  Adicionado por {partnerUser.name}
                </button>

                <select
                  value={visibilityFilter}
                  onChange={(e) => setVisibilityFilter(e.target.value)}
                  className="bg-[#1B2420] border border-[#EFE3CF]/10 rounded-lg px-2.5 py-1.5 text-xs"
                >
                  <option value="all">Compartilhados + Privados</option>
                  <option value="shared">Apenas Compartilhados</option>
                  <option value="private">Apenas Privados</option>
                </select>
              </div>

              <input
                type="text"
                placeholder="Buscar descrição, categoria..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="bg-[#0F1412] border border-[#EFE3CF]/15 rounded-lg px-3 py-1.5 text-xs w-full sm:w-56 focus:outline-none focus:border-emerald-500"
              />
            </div>

            <div className="bg-[#151C19] border border-[#EFE3CF]/10 rounded-2xl overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-[#EFE3CF]/10 text-[11px] uppercase tracking-wider text-[#EFE3CF]/50 bg-[#1B2420]/50">
                      <th className="py-3 px-4">Descrição</th>
                      <th className="py-3 px-3">Bloco</th>
                      <th className="py-3 px-3">Detalhes</th>
                      <th className="py-3 px-3">Resp. / Divisão</th>
                      <th className="py-3 px-3">Status</th>
                      <th className="py-3 px-4 text-right">Valor</th>
                      <th className="py-3 px-4 text-right">Ações</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EFE3CF]/5 text-xs">
                    {filteredTransactions.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="py-10 text-center text-[#EFE3CF]/40">
                          Nenhum lançamento encontrado para {MONTHS[selectedMonth]}/{selectedYear}.
                        </td>
                      </tr>
                    ) : (
                      filteredTransactions.map((tx) => (
                        <tr key={tx.id} className="hover:bg-[#1B2420]/40 transition">
                          <td className="py-3 px-4">
                            <div className="flex items-center gap-2">
                              {tx.visibility === "private" ? (
                                <Lock className="w-3.5 h-3.5 text-[#EFE3CF]/40" title="Privado" />
                              ) : (
                                <Globe className="w-3.5 h-3.5 text-emerald-400/70" title="Compartilhado" />
                              )}
                              <div>
                                <p className="font-medium text-[#EFE3CF]">{tx.description}</p>
                                <p className="text-[11px] text-[#EFE3CF]/45">
                                  {tx.category} {tx.installmentLabel ? `• Parc. ${tx.installmentLabel}` : ""}
                                </p>
                              </div>
                            </div>
                          </td>
                          <td className="py-3 px-3">
                            <span className={`px-2 py-0.5 rounded-md text-[11px] ${
                              tx.kind === "income"
                                ? "bg-emerald-500/10 text-emerald-400"
                                : tx.kind === "fixed"
                                  ? "bg-amber-500/10 text-amber-400"
                                  : "bg-sky-500/10 text-sky-300"
                            }`}>
                              {tx.kind === "income" ? "Ganho" : tx.kind === "fixed" ? "Fixa" : "Variável"}
                            </span>
                          </td>
                          <td className="py-3 px-3 text-[#EFE3CF]/70">
                            {tx.kind === "fixed"
                              ? `Dia ${tx.dueDay} • ${tx.recurrence}`
                              : tx.paymentMethod}
                          </td>
                          <td className="py-3 px-3">
                            <div className="text-[#EFE3CF]/80">{tx.authorName}</div>
                            <div className="text-[10px] text-[#EFE3CF]/45">
                              {tx.kind === "income"
                                ? "Entrada"
                                : tx.splitMode === "author_100"
                                  ? "100% Autor"
                                  : tx.splitMode === "custom"
                                    ? `${tx.splitAuthorPct}/${100 - tx.splitAuthorPct}`
                                    : "50 / 50"}
                            </div>
                          </td>
                          <td className="py-3 px-3">
                            <button
                              onClick={() => toggleTransactionPaid(tx)}
                              className={`px-2.5 py-1 rounded-full text-[11px] font-medium transition ${
                                tx.status === "Pago" || tx.status === "Recebido"
                                  ? "bg-emerald-500/15 text-emerald-400"
                                  : tx.status === "Atrasado"
                                    ? "bg-rose-500/15 text-rose-400"
                                    : "bg-amber-500/15 text-amber-400"
                              }`}
                            >
                              {tx.status}
                            </button>
                          </td>
                          <td className={`py-3 px-4 text-right font-semibold tabular-nums ${
                            tx.kind === "income" ? "text-emerald-400" : "text-[#EFE3CF]"
                          }`}>
                            {tx.kind === "income" ? "+" : "-"}{formatMoney(tx.amount)}
                          </td>
                          <td className="py-3 px-4 text-right">
                            <div className="inline-flex items-center gap-1">
                              <button
                                onClick={() => setHistoryTx(tx)}
                                title="Histórico de alterações"
                                className="p-1.5 rounded-lg hover:bg-[#1B2420] text-[#EFE3CF]/60"
                              >
                                <History className="w-3.5 h-3.5" />
                              </button>
                              <button
                                onClick={() => openEditModal(tx)}
                                title="Editar"
                                className="p-1.5 rounded-lg hover:bg-[#1B2420] text-[#EFE3CF]/60"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                              </button>
                              <button
                                onClick={() => deleteTransaction(tx)}
                                title="Excluir"
                                className="p-1.5 rounded-lg hover:bg-rose-500/15 text-rose-400/80"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </section>
        )}

        {activeTab === "shared" && (
          <section className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <div className="space-y-4">
              <div className="bg-[#151C19] border border-[#EFE3CF]/10 rounded-2xl p-5 space-y-3">
                <h2 className="text-sm font-semibold flex items-center gap-2">
                  <Share2 className="w-4 h-4 text-emerald-400" />
                  Convite do Workspace Compartilhado
                </h2>
                <p className="text-xs text-[#EFE3CF]/60">
                  Compartilhe o código ou link abaixo para conectar outro dispositivo ou parceiro(a) ao workspace.
                </p>
                <div className="flex items-center justify-between bg-[#0F1412] border border-[#EFE3CF]/15 rounded-xl px-3 py-2">
                  <code className="text-xs font-mono text-emerald-400">{state.workspace.inviteCode}</code>
                  <button
                    onClick={() => {
                      navigator.clipboard?.writeText(
                        `${window.location.origin}${window.location.pathname}?invite=${state.workspace.inviteCode}`
                      );
                      setCopiedInvite(true);
                      setTimeout(() => setCopiedInvite(false), 2000);
                    }}
                    className="flex items-center gap-1 text-xs text-[#EFE3CF]/80 hover:text-emerald-400"
                  >
                    {copiedInvite ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                    {copiedInvite ? "Copiado" : "Copiar link"}
                  </button>
                </div>
                <button
                  onClick={requestPushPermission}
                  className="w-full py-2 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 text-xs font-medium hover:bg-emerald-500/25 transition"
                >
                  Ativar Notificações Push no Navegador
                </button>
              </div>

              <div className="bg-[#151C19] border border-[#EFE3CF]/10 rounded-2xl p-5 space-y-3">
                <h3 className="text-sm font-semibold">Acerto de Divisão ({MONTHS[selectedMonth]})</h3>
                <p className="text-xs text-[#EFE3CF]/50">
                  Cálculo automático considerando despesas compartilhadas (50/50, 100% autor ou % personalizada).
                </p>
                <div className="space-y-2.5">
                  {coupleSettlement.map((m) => {
                    const diff = m.paid - m.fairShare;
                    return (
                      <div key={m.name} className="p-3 rounded-xl bg-[#1B2420] border border-[#EFE3CF]/5 text-xs space-y-1">
                        <div className="flex justify-between font-semibold">
                          <span>{m.name}</span>
                          <span className={diff >= 0 ? "text-emerald-400" : "text-amber-400"}>
                            {diff >= 0 ? `A receber ${formatMoney(diff)}` : `Deve ${formatMoney(Math.abs(diff))}`}
                          </span>
                        </div>
                        <div className="flex justify-between text-[11px] text-[#EFE3CF]/55 tabular-nums">
                          <span>Pagou: {formatMoney(m.paid)}</span>
                          <span>Cota justa: {formatMoney(m.fairShare)}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="lg:col-span-2 bg-[#151C19] border border-[#EFE3CF]/10 rounded-2xl p-5">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h2 className="text-sm font-semibold">Feed de Atividades em Tempo Real</h2>
                  <p className="text-xs text-[#EFE3CF]/50">
                    Registro automático de inclusões, edições, baixas e exclusões compartilhadas
                  </p>
                </div>
              </div>
              <div className="space-y-2.5 max-h-[540px] overflow-y-auto pr-1">
                {state.activities.map((act) => (
                  <div
                    key={act.id}
                    className="flex items-start justify-between gap-3 p-3 rounded-xl bg-[#1B2420] border border-[#EFE3CF]/5 text-xs"
                  >
                    <div className="flex items-start gap-2.5">
                      <div className={`w-2 h-2 rounded-full mt-1.5 ${
                        act.actorId === "user-eu" ? "bg-emerald-400" : "bg-amber-400"
                      }`} />
                      <div>
                        <p>
                          <span className="font-semibold">{act.actorName}</span>{" "}
                          <span className="text-[#EFE3CF]/65">{act.action}</span>{" "}
                          <span className="font-medium text-[#EFE3CF]">{act.target}</span>
                        </p>
                        <p className="text-[11px] text-[#EFE3CF]/40 mt-0.5">
                          {new Date(act.at).toLocaleString("pt-BR")}
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>
        )}

        {activeTab === "planning" && (
          <section className="space-y-4">
            <div className="bg-[#151C19] border border-[#EFE3CF]/10 rounded-2xl p-5 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-semibold">Saldo Positivo Disponível em {MONTHS[selectedMonth]}</h2>
                <p className="text-xs text-[#EFE3CF]/50">
                  Aporte diretamente a sobra realizada do mês em suas Metas, Dívidas ou Cofrinho.
                </p>
              </div>
              <span className={`text-xl font-bold tabular-nums ${
                monthSummary.balanceRealized >= 0 ? "text-emerald-400" : "text-rose-400"
              }`}>
                {formatMoney(monthSummary.balanceRealized)}
              </span>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              <form
                onSubmit={handleAddPlanItem}
                className="bg-[#151C19] border border-[#EFE3CF]/10 rounded-2xl p-5 space-y-3 h-fit"
              >
                <h3 className="text-sm font-semibold">Novo Objetivo / Dívida / Cofrinho</h3>
                <select
                  value={planForm.kind}
                  onChange={(e) => setPlanForm({ ...planForm, kind: e.target.value })}
                  className="w-full bg-[#0F1412] border border-[#EFE3CF]/15 rounded-xl px-3 py-2 text-xs"
                >
                  <option value="goal">Meta (Objetivo de Longo Prazo)</option>
                  <option value="piggybank">Cofrinho (Reserva Rápida)</option>
                  <option value="debt">Dívida / Financiamento</option>
                </select>
                <input
                  type="text"
                  placeholder="Título (ex.: Viagem, Quitar Cartão)"
                  value={planForm.title}
                  onChange={(e) => setPlanForm({ ...planForm, title: e.target.value })}
                  className="w-full bg-[#0F1412] border border-[#EFE3CF]/15 rounded-xl px-3 py-2 text-xs"
                  required
                />
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="number"
                    step="0.01"
                    placeholder="Alvo (R$)"
                    value={planForm.target}
                    onChange={(e) => setPlanForm({ ...planForm, target: e.target.value })}
                    className="bg-[#0F1412] border border-[#EFE3CF]/15 rounded-xl px-3 py-2 text-xs"
                    required
                  />
                  <input
                    type="number"
                    step="0.01"
                    placeholder="Atual / Pago (R$)"
                    value={planForm.current}
                    onChange={(e) => setPlanForm({ ...planForm, current: e.target.value })}
                    className="bg-[#0F1412] border border-[#EFE3CF]/15 rounded-xl px-3 py-2 text-xs"
                  />
                </div>
                <input
                  type="date"
                  value={planForm.dueDate}
                  onChange={(e) => setPlanForm({ ...planForm, dueDate: e.target.value })}
                  className="w-full bg-[#0F1412] border border-[#EFE3CF]/15 rounded-xl px-3 py-2 text-xs"
                />
                <button
                  type="submit"
                  className="w-full py-2.5 rounded-xl bg-emerald-500 text-[#0F1412] font-semibold text-xs hover:bg-emerald-400 transition"
                >
                  Adicionar ao Planejamento
                </button>
              </form>

              <div className="lg:col-span-2 grid grid-cols-1 md:grid-cols-2 gap-4">
                {state.planning.map((item) => {
                  const pct = Math.min(100, (Number(item.current) / Math.max(1, Number(item.target))) * 100);
                  const isDebt = item.kind === "debt";
                  return (
                    <div key={item.id} className="bg-[#151C19] border border-[#EFE3CF]/10 rounded-2xl p-5 space-y-3">
                      <div className="flex items-start justify-between">
                        <div>
                          <span className={`text-[10px] uppercase tracking-wider px-2 py-0.5 rounded-full ${
                            isDebt
                              ? "bg-rose-500/15 text-rose-400"
                              : item.kind === "piggybank"
                                ? "bg-amber-500/15 text-amber-400"
                                : "bg-emerald-500/15 text-emerald-400"
                          }`}>
                            {isDebt ? "Dívida" : item.kind === "piggybank" ? "Cofrinho" : "Meta"}
                          </span>
                          <h4 className="font-semibold text-sm mt-1.5">{item.title}</h4>
                          <p className="text-[11px] text-[#EFE3CF]/45">Prazo: {item.dueDate}</p>
                        </div>
                        <Target className="w-4 h-4 text-[#EFE3CF]/35" />
                      </div>

                      <div className="space-y-1.5">
                        <div className="flex justify-between text-xs tabular-nums">
                          <span>{formatMoney(item.current)}</span>
                          <span className="text-[#EFE3CF]/50">Alvo: {formatMoney(item.target)}</span>
                        </div>
                        <div className="h-2 rounded-full bg-[#1B2420] overflow-hidden">
                          <div
                            className={`h-full rounded-full ${isDebt ? "bg-rose-400" : "bg-emerald-500"}`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        <p className="text-[11px] text-right text-[#EFE3CF]/50 tabular-nums">{pct.toFixed(1)}%</p>
                      </div>

                      <div className="flex gap-2 pt-1">
                        <button
                          onClick={() => handleAllocateSurplus(item.id, Math.max(0, monthSummary.balanceRealized * 0.25))}
                          className="flex-1 py-1.5 rounded-lg bg-[#1B2420] border border-emerald-500/20 text-emerald-400 text-[11px] font-medium hover:bg-emerald-500/15"
                        >
                          Aportar 25% da sobra
                        </button>
                        <button
                          onClick={() => handleAllocateSurplus(item.id, 500)}
                          className="px-3 py-1.5 rounded-lg bg-[#1B2420] border border-[#EFE3CF]/10 text-xs hover:border-[#EFE3CF]/30"
                        >
                          +R$ 500
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </section>
        )}

        {activeTab === "reports" && (
          <section className="space-y-4">
            <div className="no-print bg-[#151C19] border border-[#EFE3CF]/10 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  onClick={handleCloseMonth}
                  className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-500 text-[#0F1412] font-semibold text-xs hover:bg-emerald-400"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  Fechar Mês ({MONTHS[selectedMonth]}/{selectedYear})
                </button>
                <button
                  onClick={() => window.print()}
                  className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#1B2420] border border-[#EFE3CF]/15 text-xs hover:border-[#EFE3CF]/35"
                >
                  <Printer className="w-4 h-4" />
                  Exportar PDF
                </button>
                <button
                  onClick={() => exportTransactionsToCSV(monthTransactions, selectedYear, selectedMonth)}
                  className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#1B2420] border border-[#EFE3CF]/15 text-xs hover:border-[#EFE3CF]/35"
                >
                  <Download className="w-4 h-4" />
                  Exportar CSV (Planilha)
                </button>
                <button
                  onClick={() => fileInputRef.current?.click()}
                  className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#1B2420] border border-[#EFE3CF]/15 text-xs hover:border-[#EFE3CF]/35"
                >
                  <Upload className="w-4 h-4" />
                  Importar CSV
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".csv"
                  onChange={handleImportCSV}
                  className="hidden"
                />
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => resetSeed("empty")}
                  className="px-3 py-1.5 rounded-lg border border-[#EFE3CF]/15 text-[11px] text-[#EFE3CF]/70 hover:text-[#EFE3CF]"
                >
                  Zerar Base
                </button>
                <button
                  onClick={() => resetSeed("example")}
                  className="px-3 py-1.5 rounded-lg border border-[#EFE3CF]/15 text-[11px] text-[#EFE3CF]/70 hover:text-[#EFE3CF]"
                >
                  Restaurar Exemplo
                </button>
              </div>
            </div>

            <div className="print-card bg-[#151C19] border border-[#EFE3CF]/10 rounded-2xl p-6 space-y-6">
              <div className="flex flex-wrap items-center justify-between border-b border-[#EFE3CF]/10 pb-4">
                <div>
                  <h2 className="text-lg font-bold">
                    Relatório Mensal Consolidado — {MONTHS[selectedMonth]} / {selectedYear}
                  </h2>
                  <p className="text-xs text-[#EFE3CF]/55">
                    Workspace: {state.workspace.name} • Comparativo com {MONTHS[prevMonthInfo.month]}/{prevMonthInfo.year}
                  </p>
                </div>
                <div className="text-right">
                  <span className="text-xs text-[#EFE3CF]/50">Balanço Final Realizado</span>
                  <p className={`text-2xl font-bold tabular-nums ${
                    monthSummary.balanceRealized >= 0 ? "text-emerald-400" : "text-rose-400"
                  }`}>
                    {formatMoney(monthSummary.balanceRealized)}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                <div className="p-4 rounded-xl bg-[#1B2420] space-y-1">
                  <span className="text-[#EFE3CF]/55">Total de Ganhos</span>
                  <p className="text-base font-bold text-emerald-400 tabular-nums">{formatMoney(monthSummary.incomeRealized)}</p>
                  <p className="text-[11px] text-[#EFE3CF]/50">
                    Variação vs. mês anterior: {incomeDelta >= 0 ? "+" : ""}{incomeDelta.toFixed(1)}%
                  </p>
                </div>
                <div className="p-4 rounded-xl bg-[#1B2420] space-y-1">
                  <span className="text-[#EFE3CF]/55">Total de Saídas (Fixas + Variáveis)</span>
                  <p className="text-base font-bold text-rose-400 tabular-nums">
                    {formatMoney(monthSummary.totalExpensesRealized)}
                  </p>
                  <p className="text-[11px] text-[#EFE3CF]/50">
                    Variação vs. mês anterior: {expenseDelta >= 0 ? "+" : ""}{expenseDelta.toFixed(1)}%
                  </p>
                </div>
                <div className="p-4 rounded-xl bg-[#1B2420] space-y-1">
                  <span className="text-[#EFE3CF]/55">Taxa de Economia</span>
                  <p className="text-base font-bold text-sky-400 tabular-nums">
                    {monthSummary.incomeRealized > 0
                      ? `${((monthSummary.balanceRealized / monthSummary.incomeRealized) * 100).toFixed(1)}%`
                      : "0.0%"}
                  </p>
                  <p className="text-[11px] text-[#EFE3CF]/50">Disponível para Metas/Cofrinho</p>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div>
                  <h3 className="text-sm font-semibold mb-3">Top 5 Gastos Variáveis</h3>
                  <div className="space-y-2">
                    {top5Variables.map((tx, idx) => (
                      <div key={tx.id} className="flex items-center justify-between p-2.5 rounded-xl bg-[#1B2420] text-xs">
                        <div className="flex items-center gap-2.5">
                          <span className="w-5 h-5 rounded-md bg-[#0F1412] flex items-center justify-center text-[11px] font-bold">
                            {idx + 1}
                          </span>
                          <div>
                            <p className="font-medium">{tx.description}</p>
                            <p className="text-[11px] text-[#EFE3CF]/45">{tx.category} • {tx.paymentMethod}</p>
                          </div>
                        </div>
                        <span className="font-semibold tabular-nums">{formatMoney(tx.amount)}</span>
                      </div>
                    ))}
                    {top5Variables.length === 0 && (
                      <p className="text-xs text-[#EFE3CF]/40">Sem despesas variáveis registradas neste mês.</p>
                    )}
                  </div>
                </div>

                <div>
                  <h3 className="text-sm font-semibold mb-3">Resumo por Responsável</h3>
                  <div className="space-y-2">
                    {coupleSettlement.map((m) => (
                      <div key={m.name} className="flex items-center justify-between p-3 rounded-xl bg-[#1B2420] text-xs">
                        <div>
                          <p className="font-semibold">{m.name}</p>
                          <p className="text-[11px] text-[#EFE3CF]/50">{m.count} lançamento(s) compartilhado(s)</p>
                        </div>
                        <div className="text-right tabular-nums">
                          <p className="font-semibold">{formatMoney(m.paid)}</p>
                          <p className="text-[11px] text-[#EFE3CF]/50">Cota: {formatMoney(m.fairShare)}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {state.closures.length > 0 && (
                <div className="pt-2 border-t border-[#EFE3CF]/10">
                  <h3 className="text-sm font-semibold mb-2">Histórico de Fechamentos Salvos</h3>
                  <div className="flex flex-wrap gap-2">
                    {state.closures.map((c) => (
                      <div key={c.id} className="px-3 py-2 rounded-xl bg-[#1B2420] border border-[#EFE3CF]/10 text-xs">
                        <span className="font-semibold">{MONTHS[c.month]}/{c.year}</span> •{" "}
                        <span className="text-emerald-400 tabular-nums">{formatMoney(c.summary.balanceRealized)}</span>
                        <span className="text-[#EFE3CF]/40 ml-2">({c.closedBy})</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </section>
        )}
      </main>

      <button
        onClick={() => openNewModal("variable")}
        className="no-print fixed bottom-20 md:bottom-6 right-5 z-40 px-4 py-3.5 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-[#0F1412] font-bold shadow-2xl flex items-center gap-2 transition"
      >
        <Plus className="w-5 h-5" />
        <span className="text-xs hidden sm:inline">Lançar</span>
      </button>

      <nav className="no-print md:hidden fixed bottom-0 inset-x-0 z-30 bg-[#151C19]/95 backdrop-blur-md border-t border-[#EFE3CF]/10 flex justify-around py-2">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={`flex flex-col items-center gap-0.5 text-[10px] px-2 py-1 relative ${
                active ? "text-emerald-400 font-semibold" : "text-[#EFE3CF]/55"
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{item.label}</span>
              {item.badge > 0 && (
                <span className="absolute top-0 right-1 w-2 h-2 rounded-full bg-amber-400" />
              )}
            </button>
          );
        })}
      </nav>

      {quickModalOpen && (
        <div className="no-print fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4">
          <form
            onSubmit={handleSaveTransaction}
            className="w-full sm:max-w-lg bg-[#151C19] border border-[#EFE3CF]/15 rounded-t-3xl sm:rounded-2xl p-5 space-y-4 max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold">
                {editingTx ? "Editar Lançamento" : `Novo Lançamento (${MONTHS[selectedMonth]}/${selectedYear})`}
              </h3>
              <button type="button" onClick={() => setQuickModalOpen(false)} className="p-1 text-[#EFE3CF]/60">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-3 gap-2">
              {[
                { id: "income", label: "Ganho" },
                { id: "fixed", label: "Desp. Fixa" },
                { id: "variable", label: "Desp. Variável" }
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() =>
                    setForm({
                      ...form,
                      kind: t.id,
                      status: t.id === "income" ? "Recebido" : t.id === "fixed" ? "Pendente" : "Pago"
                    })
                  }
                  className={`py-2 rounded-xl text-xs font-semibold border transition ${
                    form.kind === t.id
                      ? "bg-[#EFE3CF] text-[#0F1412] border-[#EFE3CF]"
                      : "bg-[#0F1412] text-[#EFE3CF]/70 border-[#EFE3CF]/10"
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="sm:col-span-2">
                <label className="text-[11px] text-[#EFE3CF]/60">Descrição</label>
                <input
                  type="text"
                  placeholder="Ex.: Salário, Aluguel, Mercado..."
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  className="w-full mt-1 bg-[#0F1412] border border-[#EFE3CF]/15 rounded-xl px-3 py-2 text-xs"
                  required
                />
              </div>

              <div>
                <label className="text-[11px] text-[#EFE3CF]/60">Valor (R$)</label>
                <input
                  type="number"
                  step="0.01"
                  placeholder="0,00"
                  value={form.amount}
                  onChange={(e) => setForm({ ...form, amount: e.target.value })}
                  className="w-full mt-1 bg-[#0F1412] border border-[#EFE3CF]/15 rounded-xl px-3 py-2 text-xs tabular-nums"
                  required
                />
              </div>

              <div>
                <label className="text-[11px] text-[#EFE3CF]/60">Status</label>
                <select
                  value={form.status}
                  onChange={(e) => setForm({ ...form, status: e.target.value })}
                  className="w-full mt-1 bg-[#0F1412] border border-[#EFE3CF]/15 rounded-xl px-3 py-2 text-xs"
                >
                  {form.kind === "income" ? (
                    <>
                      <option value="Recebido">Recebido</option>
                      <option value="Previsto">Previsto</option>
                    </>
                  ) : (
                    <>
                      <option value="Pago">Pago</option>
                      <option value="Pendente">Pendente</option>
                      <option value="Atrasado">Atrasado</option>
                    </>
                  )}
                </select>
              </div>

              {form.kind !== "income" && (
                <div>
                  <label className="text-[11px] text-[#EFE3CF]/60">Categoria</label>
                  <select
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value })}
                    className="w-full mt-1 bg-[#0F1412] border border-[#EFE3CF]/15 rounded-xl px-3 py-2 text-xs"
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
              )}

              {form.kind === "variable" && (
                <>
                  <div>
                    <label className="text-[11px] text-[#EFE3CF]/60">Pagamento</label>
                    <select
                      value={form.paymentMethod}
                      onChange={(e) => setForm({ ...form, paymentMethod: e.target.value })}
                      className="w-full mt-1 bg-[#0F1412] border border-[#EFE3CF]/15 rounded-xl px-3 py-2 text-xs"
                    >
                      <option value="Pix">Pix</option>
                      <option value="Débito">Débito</option>
                      <option value="Crédito">Crédito</option>
                      <option value="Crédito Parcelado">Crédito Parcelado</option>
                    </select>
                  </div>
                  {form.paymentMethod === "Crédito Parcelado" && (
                    <div className="sm:col-span-2">
                      <label className="text-[11px] text-[#EFE3CF]/60">Parcela (ex.: 2/6)</label>
                      <input
                        type="text"
                        placeholder="1/6"
                        value={form.installmentLabel}
                        onChange={(e) => setForm({ ...form, installmentLabel: e.target.value })}
                        className="w-full mt-1 bg-[#0F1412] border border-[#EFE3CF]/15 rounded-xl px-3 py-2 text-xs"
                      />
                    </div>
                  )}
                </>
              )}

              {form.kind === "fixed" && (
                <>
                  <div>
                    <label className="text-[11px] text-[#EFE3CF]/60">Dia Vencimento</label>
                    <input
                      type="number"
                      min="1"
                      max="31"
                      value={form.dueDay}
                      onChange={(e) => setForm({ ...form, dueDay: e.target.value })}
                      className="w-full mt-1 bg-[#0F1412] border border-[#EFE3CF]/15 rounded-xl px-3 py-2 text-xs"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] text-[#EFE3CF]/60">Recorrência</label>
                    <select
                      value={form.recurrence}
                      onChange={(e) => setForm({ ...form, recurrence: e.target.value })}
                      className="w-full mt-1 bg-[#0F1412] border border-[#EFE3CF]/15 rounded-xl px-3 py-2 text-xs"
                    >
                      <option value="Mensal">Mensal</option>
                      <option value="Anual">Anual</option>
                      <option value="Única">Única</option>
                    </select>
                  </div>
                </>
              )}

              <div>
                <label className="text-[11px] text-[#EFE3CF]/60">Visibilidade</label>
                <select
                  value={form.visibility}
                  onChange={(e) => setForm({ ...form, visibility: e.target.value })}
                  className="w-full mt-1 bg-[#0F1412] border border-[#EFE3CF]/15 rounded-xl px-3 py-2 text-xs"
                >
                  <option value="shared">Compartilhado (Casal)</option>
                  <option value="private">Privado (Só {currentUser.name})</option>
                </select>
              </div>

              {form.kind !== "income" && form.visibility === "shared" && (
                <div>
                  <label className="text-[11px] text-[#EFE3CF]/60">Divisão</label>
                  <select
                    value={form.splitMode}
                    onChange={(e) => setForm({ ...form, splitMode: e.target.value })}
                    className="w-full mt-1 bg-[#0F1412] border border-[#EFE3CF]/15 rounded-xl px-3 py-2 text-xs"
                  >
                    <option value="50_50">50% / 50%</option>
                    <option value="author_100">100% {currentUser.name}</option>
                    <option value="custom">% Personalizada</option>
                  </select>
                </div>
              )}

              {form.splitMode === "custom" && form.visibility === "shared" && form.kind !== "income" && (
                <div className="sm:col-span-2">
                  <label className="text-[11px] text-[#EFE3CF]/60">
                    Porcentagem de {currentUser.name}: {form.splitAuthorPct}% (Parceiro: {100 - form.splitAuthorPct}%)
                  </label>
                  <input
                    type="range"
                    min="0"
                    max="100"
                    step="5"
                    value={form.splitAuthorPct}
                    onChange={(e) => setForm({ ...form, splitAuthorPct: Number(e.target.value) })}
                    className="w-full mt-1 accent-emerald-500"
                  />
                </div>
              )}
            </div>

            <button
              type="submit"
              className="w-full py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-[#0F1412] font-bold text-xs transition"
            >
              {editingTx ? "Salvar Alterações" : "Adicionar Lançamento"}
            </button>
          </form>
        </div>
      )}

      {historyTx && (
        <div className="no-print fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-[#151C19] border border-[#EFE3CF]/15 rounded-2xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold">Histórico — {historyTx.description}</h3>
              <button onClick={() => setHistoryTx(null)} className="text-[#EFE3CF]/60">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-2 max-h-64 overflow-y-auto">
              {(historyTx.history || []).map((h, i) => (
                <div key={i} className="p-2.5 rounded-xl bg-[#1B2420] text-xs">
                  <div className="flex justify-between text-[11px] text-[#EFE3CF]/50">
                    <span className="font-semibold text-emerald-400">{h.by} • {h.action}</span>
                    <span>{new Date(h.at).toLocaleString("pt-BR")}</span>
                  </div>
                  <p className="mt-0.5 text-[#EFE3CF]/85">{h.detail}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function KPICard({ title, value, subtitle, delta, tone, invertDelta = false, icon: Icon }) {
  const isPositive = invertDelta ? delta <= 0 : delta >= 0;
  const toneClasses = {
    emerald: "text-emerald-400 bg-emerald-500/10 border-emerald-500/20",
    amber: "text-amber-400 bg-amber-500/10 border-amber-500/20",
    rose: "text-rose-400 bg-rose-500/10 border-rose-500/20"
  }[tone];

  return (
    <div className="bg-[#151C19] border border-[#EFE3CF]/10 rounded-2xl p-5 space-y-3">
      <div className="flex items-center justify-between">
        <span className="text-xs text-[#EFE3CF]/60">{title}</span>
        <div className={`p-2 rounded-xl border ${toneClasses}`}>
          <Icon className="w-4 h-4" />
        </div>
      </div>
      <div>
        <p className="text-2xl font-bold tracking-tight tabular-nums">{value}</p>
        <div className="flex items-center justify-between mt-1.5 text-[11px]">
          <span className="text-[#EFE3CF]/45 tabular-nums">{subtitle}</span>
          <span className={`flex items-center gap-0.5 font-medium tabular-nums ${
            isPositive ? "text-emerald-400" : "text-rose-400"
          }`}>
            {delta >= 0 ? <ArrowUpRight className="w-3 h-3" /> : <ArrowDownRight className="w-3 h-3" />}
            {Math.abs(delta).toFixed(1)}%
          </span>
        </div>
      </div>
    </div>
  );
}
