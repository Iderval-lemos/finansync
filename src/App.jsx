import { QuickTxModalBody } from "./components/QuickTxModalBody";
import { QuickCardPurchaseFields } from "./components/QuickCardPurchaseFields";
import { App as CapApp } from "@capacitor/app";
import { Capacitor } from "@capacitor/core";
import { registerPushNotifications } from "./lib/pushHandler";
import { checkBiometricHardware, getSavedBiometricEmail, wasBiometricDismissed, markBiometricDismissed, verifyBiometricPrompt, enableBiometricLogin, unlockAndGetBiometricCreds, disableBiometricLogin } from "./lib/biometricAuth";
import { BiometricEnrollModal, BiometricAppLock } from "./components/BiometricPromptModal";
import { FinanSyncSelect } from "./components/FinanSyncSelect";
import { YearDropdown } from "./components/YearDropdown";
import { CurrencyRatesCard } from "./components/CurrencyRatesCard";
import { ProfileSettingsCard } from "./components/ProfileSettingsCard";
import { ImportStatementModal } from "./components/ImportStatementModal";
import { OnboardingTutorial } from "./components/OnboardingTutorial";
import { buildTxNotification, buildPlanNotification, getPartnerFallbackName, loadStoredNotifs, saveStoredNotifs, loadSnapshot, saveSnapshot, formatRelativeTime } from "./lib/sharedNotifications";
import { ForgotPasswordModal } from "./components/ForgotPasswordModal";
import { LoginAnimatedBackground } from "./components/LoginAnimatedBackground";
import { CardFireworks } from "./components/CardFireworks";
import { FinanSyncDatePicker } from "./components/FinanSyncDatePicker";
import React, { Suspense, useEffect, useMemo, useRef, useState } from "react";
import {  ResponsiveContainer, ComposedChart, Bar, Line, XAxis, YAxis, CartesianGrid, Tooltip, PieChart, Pie, Cell, Legend
, Sector } from "recharts";
import {
  LayoutDashboard, Receipt, Users, PiggyBank, FileBarChart2, Plus, TrendingUp, Wallet, AlertTriangle, CheckCircle2, Clock, Lock, Globe, Bell, CalendarDays, Download, Upload, Copy, Check, Trash2, Edit3, History, ArrowUpRight, ArrowDownRight, CreditCard, Sparkles, X, Share2, Printer, Settings, Sun, Moon, Monitor, ShieldCheck, LogOut, Cloud, WifiOff, Loader2, FileSpreadsheet, Eye, EyeOff, Fingerprint, Unlink , Target } from "lucide-react";
import { MONTHS, CATEGORIES, loadSyncQueue, enqueueSyncMutation } from "./lib/syncEngine";
import { exportTransactionsToCSV, parseCSVImport } from "./lib/csvUtils";
import {
  supabase,
  uuidv4,
  translateAuthError,
  mapTxFromDb,
  mapTxToDb,
  mapPlanFromDb,
  mapPlanToDb,
  saveUserProfileAndPrefs,
  loadCloudWorkspace
} from "./lib/supabaseClient";
import { BankLogo, CategoryIcon, NiceSelect, YearPicker, FireworksOverlay, GlobalStyles, CREDIT_CARDS } from "./components/UiKit";
import { CalendarModal } from "./components/CalendarModal";
import { AnnualSummaryCard, CategoryLimitsModal, SeriesDeleteModal } from "./components/ModalsAndWidgets";
const CardsTab = React.lazy(() => import("./components/CardsTab"));

const brl = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
const formatMoney = (v) => brl.format(Number(v || 0));
const CHART_COLORS = ["#10B981", "#F59E0B", "#38BDF8", "#A78BFA", "#FB7185", "#34D399", "#94A3B8"];

const NAV_ICON_COLORS = {
  dashboard: "text-emerald-400",
  transactions: "text-sky-400",
  shared: "text-violet-400",
  cards: "text-amber-400",
  planning: "text-orange-400",
  reports: "text-cyan-400"
};

function computePctDelta(current, previous) {
  if (!previous) return current > 0 ? 100 : 0;
  return ((current - previous) / Math.abs(previous)) * 100;
}

function summarizeMonth(list) {
  const isCard = (t) => (t.paymentMethod || "").startsWith("Cartão:") || (t.paymentMethod || "").includes("Cartão");
  const incomes = list.filter((t) => t.kind === "income");
  const fixed = list.filter((t) => t.kind === "fixed");
  const variable = list.filter((t) => t.kind === "variable" && !isCard(t));
  const cards = list.filter((t) => t.kind !== "income" && isCard(t));

  const incomePlanned = incomes.reduce((a, t) => a + Number(t.amount || 0), 0);
  const incomeRealized = incomes.filter((t) => t.status === "Recebido").reduce((a, t) => a + Number(t.amount || 0), 0);
  const fixedPlanned = fixed.reduce((a, t) => a + Number(t.amount || 0), 0);
  const fixedRealized = fixed.filter((t) => t.status === "Pago").reduce((a, t) => a + Number(t.amount || 0), 0);
  const variablePlanned = variable.reduce((a, t) => a + Number(t.amount || 0), 0);
  const variableRealized = variable.filter((t) => t.status === "Pago").reduce((a, t) => a + Number(t.amount || 0), 0);

  return {
    incomePlanned,
    incomeRealized,
    fixedPlanned,
    fixedRealized,
    variablePlanned,
    variableRealized,
    cardsPlanned: cards.reduce((a, t) => a + Number(t.amount || 0), 0),
    cardsRealized: cards.filter((t) => t.status === "Pago").reduce((a, t) => a + Number(t.amount || 0), 0),
    totalExpensesPlanned: fixedPlanned + variablePlanned + cards.reduce((a, t) => a + Number(t.amount || 0), 0),
    totalExpensesRealized: fixedRealized + variableRealized + cards.filter((t) => t.status === "Pago").reduce((a, t) => a + Number(t.amount || 0), 0),
    balanceRealized: incomeRealized - (fixedRealized + variableRealized + cards.filter((t) => t.status === "Pago").reduce((a, t) => a + Number(t.amount || 0), 0)),
    balanceProjected: incomePlanned - (fixedPlanned + variablePlanned + cards.reduce((a, t) => a + Number(t.amount || 0), 0))
  };
}

function getThemeTokens(isDark) {
  return isDark
    ? {
        page: "bg-[#0F1412] text-[#EFE3CF]",
        header: "bg-[#0F1412]/90 border-[#EFE3CF]/10",
        card: "bg-[#151C19]/60 backdrop-blur-md border-[#EFE3CF]/12 shadow-lg shadow-black/20",
        surface: "bg-[#1B2420]/75 backdrop-blur-sm border-[#EFE3CF]/10",
        input: "bg-[#0F1412] border-[#EFE3CF]/15 text-[#EFE3CF] placeholder:text-[#EFE3CF]/35",
        muted: "text-[#EFE3CF]/70",
        faint: "text-[#EFE3CF]/55",
        divider: "border-[#EFE3CF]/10 divide-[#EFE3CF]/5",
        pillInactive: "bg-[#151C19] text-[#EFE3CF]/65 hover:text-[#EFE3CF] border-[#EFE3CF]/10",
        pillActive: "bg-emerald-500 text-[#0F1412] border-emerald-500 font-semibold shadow-sm",
        navActive: "bg-[#1B2420] text-[#EFE3CF] border border-[#EFE3CF]/15",
        navIdle: "text-[#EFE3CF]/70 hover:text-[#EFE3CF]",
        navMobile: "bg-[#151C19]/95 border-[#EFE3CF]/10",
        emeraldText: "text-emerald-400",
        amberText: "text-amber-400",
        roseText: "text-rose-400",
        skyText: "text-sky-400",
        chartGrid: "rgba(239,227,207,0.06)",
        axisStroke: "#EFE3CF",
        tooltipBg: "#151C19",
        tooltipBorder: "rgba(239,227,207,0.15)",
        tooltipText: "#EFE3CF"
      }
    : {
        page: "bg-[#F4F6F5] text-slate-900",
        header: "bg-white/90 border-slate-200",
        card: "bg-white/65 backdrop-blur-md border-slate-200/80 shadow-sm",
        surface: "bg-slate-50/75 backdrop-blur-sm border-slate-200/80",
        input: "bg-white border-slate-300 text-slate-900 placeholder:text-slate-400",
        muted: "text-slate-600",
        faint: "text-slate-400",
        divider: "border-slate-200 divide-slate-100",
        pillInactive: "bg-white text-slate-600 hover:text-slate-900 border-slate-200",
        pillActive: "bg-emerald-500 text-[#0F1412] border-emerald-500 font-semibold shadow-sm",
        navActive: "bg-slate-900 text-white border border-slate-900",
        navIdle: "text-slate-500 hover:text-slate-900",
        navMobile: "bg-white/95 border-slate-200",
        emeraldText: "text-emerald-600",
        amberText: "text-amber-600",
        roseText: "text-rose-600",
        skyText: "text-sky-600",
        chartGrid: "rgba(15,23,42,0.08)",
        axisStroke: "#475569",
        tooltipBg: "#FFFFFF",
        tooltipBorder: "#E2E8F0",
        tooltipText: "#0F172A"
      };
}

async function sendAppNotification(title, body) {
  if (typeof Notification === "undefined" || Notification.permission !== "granted") return;
  try {
    if (navigator.serviceWorker) {
      const reg = await navigator.serviceWorker.ready;
      if (reg && reg.showNotification) {
        await reg.showNotification(title, { body, tag: "finansync-due" });
        return;
      }
    }
    new Notification(title, { body });
  } catch {
    // Silencioso caso bloqueado
  }
}


const FinancialMarketBackground = React.memo(function FinancialMarketBackground() {
  return (
    <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden select-none">
      {/* Brilho esmeralda suave no topo */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_80%_80%_at_50%_-20%,rgba(16,185,129,0.12),rgba(255,255,255,0))]" />
      
      {/* Gráficos de Projeção e Candles Financeiros */}
      <svg className="absolute inset-0 w-full h-full opacity-[0.18]" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <pattern id="fin-grid-pattern" width="48" height="48" patternUnits="userSpaceOnUse">
            <path d="M 48 0 L 0 0 0 48" fill="none" stroke="currentColor" strokeWidth="0.8" className="text-emerald-500" />
            <circle cx="48" cy="0" r="1.2" fill="currentColor" className="text-emerald-400" />
          </pattern>
          <linearGradient id="fin-chart-glow" x1="0" y1="1" x2="1" y2="0">
            <stop offset="0%" stopColor="#10b981" stopOpacity="0.1" />
            <stop offset="65%" stopColor="#10b981" stopOpacity="0.8" />
            <stop offset="100%" stopColor="#34d399" stopOpacity="1" />
          </linearGradient>
          <linearGradient id="fin-chart-fill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#10b981" stopOpacity="0.28" />
            <stop offset="100%" stopColor="#10b981" stopOpacity="0" />
          </linearGradient>
        </defs>

        {/* Grade de coordenadas financeiras */}
        <rect width="100%" height="100%" fill="url(#fin-grid-pattern)" />
        
        {/* Curva de projeção de alta (Bullish Projection Curve) */}
        <path d="M0,720 Q350,690 550,560 T950,420 T1350,260 T1850,110 L1850,900 L0,900 Z" fill="url(#fin-chart-fill)" />
        <path d="M0,720 Q350,690 550,560 T950,420 T1350,260 T1850,110" fill="none" stroke="url(#fin-chart-glow)" strokeWidth="2.5" strokeDasharray="6 4" />
        <path d="M0,800 Q400,760 700,630 T1250,470 T1650,330 T2050,160" fill="none" stroke="#10b981" strokeWidth="1.5" strokeOpacity="0.35" />

        {/* Velas de mercado financeiro (Candlesticks) */}
        <g className="text-emerald-400" stroke="currentColor" fill="currentColor" opacity="0.45">
          <line x1="220" y1="640" x2="220" y2="690" strokeWidth="1.2" />
          <rect x="216" y="650" width="8" height="26" rx="1.5" />

          <line x1="420" y1="540" x2="420" y2="600" strokeWidth="1.2" />
          <rect x="416" y="555" width="8" height="32" rx="1.5" />

          <line x1="680" y1="430" x2="680" y2="500" strokeWidth="1.2" />
          <rect x="676" y="445" width="8" height="36" rx="1.5" />

          <line x1="1020" y1="300" x2="1020" y2="370" strokeWidth="1.2" />
          <rect x="1016" y="315" width="8" height="38" rx="1.5" />

          <line x1="1380" y1="180" x2="1380" y2="250" strokeWidth="1.2" />
          <rect x="1376" y="195" width="8" height="36" rx="1.5" />
        </g>
      </svg>
    </div>
  );
});


export default function App() {
  const now = new Date();
  const [session, setSession] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [cloudLoading, setCloudLoading] = useState(false);

  const [authMode, setAuthMode] = useState("login");
  const [loginFailCount, setLoginFailCount] = useState(0);
  const [showAuthPass, setShowAuthPass] = useState(false);
  const [bioSupported, setBioSupported] = useState(false);
  const [bioChecked, setBioChecked] = useState(false);
  const isPromptingBioRef = useRef(false);
  const bioAwayAtRef = useRef(0);
  const [bioEnabledEmail, setBioEnabledEmail] = useState(() => getSavedBiometricEmail());
  const [bioEnrollOpen, setBioEnrollOpen] = useState(false);
  const [bioEnrollBusy, setBioEnrollBusy] = useState(false);
  const [bioEnrollErr, setBioEnrollErr] = useState("");
  const [bioLocked, setBioLocked] = useState(() => Boolean(getSavedBiometricEmail()));
  const [bioLoginBusy, setBioLoginBusy] = useState(false);
  const pendingBioCredsRef = useRef(null);
  const coldLockCheckedRef = useRef(false);
  const [authConfirmPassword, setAuthConfirmPassword] = useState("");
  const [nativePushStatus, setNativePushStatus] = useState(null);
  const [notifPerm, setNotifPerm] = useState(() =>
    typeof Notification !== "undefined" ? Notification.permission : "unsupported"
  );
  const [forgotOpen, setForgotOpen] = useState(false);
  const [forgotStep, setForgotStep] = useState("email");
  const [sharedNotifs, setSharedNotifs] = useState([]);
  const [notifDropdownOpen, setNotifDropdownOpen] = useState(false);
  const notifDropdownRef = useRef(null);
  const sharedChannelRef = useRef(null);
  const snapReadyRef = useRef(false);
  const latestTxsRef = useRef([]);
  const latestPlansRef = useRef([]);
  const [authName, setAuthName] = useState("");
  const [authEmail, setAuthEmail] = useState("");
  const [authPassword, setAuthPassword] = useState("");
  const [authError, setAuthError] = useState("");
  const [authBusy, setAuthBusy] = useState(false);

  const [workspace, setWorkspace] = useState({ id: null, name: "Minhas Finanças", inviteCode: "", members: [] });
  const [transactions, setTransactions] = useState([]);
  const [planning, setPlanning] = useState([]);
  const [planDeposits, setPlanDeposits] = useState({});
  const [fireworksKey, setFireworksKey] = useState(0);
  const [closures, setClosures] = useState([]);
  const [activities, setActivities] = useState([]);
  const [budgets, setBudgets] = useState({
    "🏠 Moradia": 1800,
    "🛒 Mercado": 1800,
    "🚌 Transporte": 650,
    "🍽️ Restaurante": 700,
    "❤️ Saúde": 450,
    "🎮 Lazer": 500,
    "🛍️ Compras": 600,
    "🎓 Educação": 0,
    "💵 Renda": 0,
    "💰 Renda Extra": 0,
    "🐾 Pets": 0,
    "📺 Assinaturas": 0,
    "🏋️ Academia / Esportes": 0,
    "📄 Impostos e Taxas": 0,
    "🛡️ Seguros": 0,
    "👕 Vestuário": 0,
    "🎁 Presentes e Doações": 0,
    "🔧 Manutenção e Reparos": 0,
    "✈️ Viagens": 0,
    "💅 Beleza e Cuidados": 0,
    "🏷️ Outros": 400
  });
  const [settings, setSettings] = useState(() => ({
    theme: localStorage.getItem("finansync_theme") || "dark",
    usageMode: "individual",
    ownerName: "Meu Perfil",
    gender: "",
    age: ""
  }));

  const [profileDraft, setProfileDraft] = useState(settings);
  const [savingProfile, setSavingProfile] = useState(false);

  const [syncQueue, setSyncQueue] = useState(() => loadSyncQueue());
  const [isOnline, setIsOnline] = useState(() => (typeof navigator !== "undefined" ? navigator.onLine : true));
  const [systemPrefersDark, setSystemPrefersDark] = useState(() =>
    typeof window !== "undefined" && window.matchMedia ? window.matchMedia("(prefers-color-scheme: dark)").matches : true
  );

  const [activeTab, setActiveTab] = useState("dashboard");
  const [tabDir, setTabDir] = useState("right");
  const [calendarOpen, setCalendarOpen] = useState(false);
  const [leaveWorkspaceOpen, setLeaveWorkspaceOpen] = useState(false);
  const [incomingJoinReq, setIncomingJoinReq] = useState(null);
  const [outgoingJoinReq, setOutgoingJoinReq] = useState(null);
  const [respondingJoin, setRespondingJoin] = useState(false);
  const [leavingWorkspace, setLeavingWorkspace] = useState(false);
  const [deleteAccountOpen, setDeleteAccountOpen] = useState(false);



  const [deleteAccountChecked, setDeleteAccountChecked] = useState(false);
  const [deletingAccount, setDeletingAccount] = useState(false);
  const monthsStripRef = useRef(null);
  const [dueAlertDays, setDueAlertDays] = useState(() => {
    try { return localStorage.getItem("finansync_due_alert_days") || "3"; } catch { return "3"; }
  });
  const [importOpen, setImportOpen] = useState(false);
  const [tutorialOpen, setTutorialOpen] = useState(false);
  const [catLimitsOpen, setCatLimitsOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleteConfirmTx, setDeleteConfirmTx] = useState(null);
  const [applyEditToSeries, setApplyEditToSeries] = useState(false);
  const backupInputRef = useRef(null);
  const [navPill, setNavPill] = useState({ left: 0, width: 0, ready: false });
  const navRefs = useRef({});
  const [selectedYear, setSelectedYear] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem("finansync_last_period") || "null");
      if (saved && Number.isFinite(Number(saved.year))) return Number(saved.year);
    } catch {}
    return new Date().getFullYear();
  });
  const [selectedMonth, setSelectedMonth] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem("finansync_last_period") || "null");
      if (saved && Number.isFinite(Number(saved.month)) && Number(saved.month) >= 0 && Number(saved.month) <= 11) return Number(saved.month);
    } catch {}
    return new Date().getMonth();
  });
  useEffect(() => {
    try {
      localStorage.setItem("finansync_last_period", JSON.stringify({ year: selectedYear, month: selectedMonth }));
    } catch {}
  }, [selectedYear, selectedMonth]);
  const [kindFilter, setKindFilter] = useState("all");
  const [onlyPartnerFilter, setOnlyPartnerFilter] = useState(false);
  const [visibilityFilter, setVisibilityFilter] = useState("all");
  const [searchTerm, setSearchTerm] = useState("");
  const [globalSearch, setGlobalSearch] = useState("");
  const [activePeriodShortcut, setActivePeriodShortcut] = useState(null);
  const [globalSearchOpen, setGlobalSearchOpen] = useState(false);
  const [reportChartFilter, setReportChartFilter] = useState("all");
  const [selectedPieIndex, setSelectedPieIndex] = useState(-1);

  useEffect(() => {
    setSelectedPieIndex(-1);
  }, [reportChartFilter, selectedMonth, selectedYear]);
  const [highlightTxId, setHighlightTxId] = useState(null);




  const [quickModalOpen, setQuickModalOpen] = useState(false);
  const [quickMode, setQuickMode] = useState("tx");
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);
  const [lastBackupAt, setLastBackupAt] = useState(() => {
    try { return localStorage.getItem("finansync_last_backup_at") || ""; } catch { return ""; }
  });
  const [pushHelpOpen, setPushHelpOpen] = useState(false);
  const [editingTx, setEditingTx] = useState(null);
  const [historyTx, setHistoryTx] = useState(null);
  const [notifOpen, setNotifOpen] = useState(false);
  const [copiedInvite, setCopiedInvite] = useState(false);
  const [copiedAppLink, setCopiedAppLink] = useState(false);
  const [joinCodeInput, setJoinCodeInput] = useState("");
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
    splitAuthorPct: 50,
    startMonth: now.getMonth(),
    startYear: now.getFullYear(),
    repeatMonths: 1,
    repeatForever: false
  });

  const [cardFilter, setCardFilter] = useState("all");
  const [cardForm, setCardForm] = useState({
    cardName: "Nubank", description: "", amount: "", amountMode: "total",
    installments: 1, category: "Compras", startMonth: now.getMonth(),
    startYear: now.getFullYear(), dueDay: String(now.getDate())
  });

  const [planForm, setPlanForm] = useState({
    kind: "goal", title: "", target: "", current: "", dueDate: `${now.getFullYear() + 1}-12-01`
  });

  useEffect(() => {
    const anyModalOpen = Boolean(
      quickModalOpen || settingsOpen || confirmClearOpen || pushHelpOpen || tutorialOpen ||
      importOpen || calendarOpen || catLimitsOpen || deleteTarget || editingTx || historyTx ||
      notifDropdownOpen || forgotOpen || leaveWorkspaceOpen || deleteAccountOpen
    );
    if (anyModalOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => { document.body.style.overflow = ""; };
  }, [quickModalOpen, settingsOpen, confirmClearOpen, pushHelpOpen, tutorialOpen, importOpen, calendarOpen, catLimitsOpen, deleteTarget, editingTx, historyTx, notifDropdownOpen, forgotOpen, leaveWorkspaceOpen, deleteAccountOpen]);


  const activeTheme = settingsOpen ? profileDraft.theme : settings.theme;
  const isDark = activeTheme === "dark" || (activeTheme === "system" && systemPrefersDark);
  useEffect(() => { document.documentElement.dataset.theme = isDark ? "dark" : "light"; }, [isDark]);
  const t = useMemo(() => getThemeTokens(isDark), [isDark]);
  const isSharedMode = settings.usageMode === "shared";

  const availableYears = useMemo(() => {
    const base = now.getFullYear();
    const set = new Set([base - 1, base, base + 1, base + 2, base + 3, base + 4, base + 5]);
    transactions.forEach((tx) => set.add(Number(tx.year)));
    return Array.from(set).sort((a, b) => a - b);
  }, [transactions]);

  function showToast(msg) {
    /* silent-cloud-toasts */
    const __toastTxt = String(msg || "");
    if (
!/erro|inválid|falha|não foi|não coincidem|🔔|copiad|baixado|restaurad|importado|excluídos permanentemente|senha alterada|notificações ativadas|permissão bloqueada|offline|já possui/i.test(__toastTxt) &&
      /salvo|salva|salvos|atualizad|lançamento|excluído|excluída|adicionad|pago|recebido|configurad/i.test(__toastTxt)
    ) {
      return;
    }
    setToast(msg);
    setTimeout(() => setToast(null), 3500);
  }

  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return;
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const listener = (e) => setSystemPrefersDark(e.matches);
    mq.addEventListener("change", listener);
    return () => mq.removeEventListener("change", listener);
  }, []);

  useEffect(() => {
    localStorage.setItem("finansync_theme", activeTheme);
    const meta = document.querySelector('meta[name="theme-color"]');
    const color = isDark ? "#0F1412" : "#F4F6F5";
    if (meta) meta.setAttribute("content", color);
    document.body.style.backgroundColor = color;
  }, [isDark, activeTheme]);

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
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session || null);
      setAuthLoading(false);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (_event === "PASSWORD_RECOVERY") { setForgotStep("new_password"); setForgotOpen(true); }
      setSession(nextSession || null);
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!session?.user?.id || !workspace.id) return;
    try {
      localStorage.setItem(
        `finansync_cloud_cache_${session.user.id}`,
        JSON.stringify({ workspace, transactions, planning, closures, budgets, settings })
      );
    } catch {
      // Ignora erro de quota
    }
  }, [session?.user?.id, workspace, transactions, planning, closures, budgets, settings]);

  async function syncFromCloud(user) {
    setCloudLoading(true);
    const cacheKey = `finansync_cloud_cache_${user.id}`;
    try {
      const data = await loadCloudWorkspace(user);
      setWorkspace(data.workspace);
      setSettings(data.settings);
      setProfileDraft(data.settings);
      setBudgets((prev) => {
        const merged = { ...prev };
        if (data.budgets && typeof data.budgets === "object") {
          Object.entries(data.budgets).forEach(([k, v]) => { merged[k] = v; });
        }
        // Limpa chaves antigas (sem emoji) que possam ter vindo da nuvem, mantendo só as oficiais
        const validKeys = new Set([
          "🏠 Moradia","🛒 Mercado","🚌 Transporte","🍽️ Restaurante","❤️ Saúde","🎮 Lazer",
          "🛍️ Compras","🎓 Educação","💵 Renda","💰 Renda Extra","🐾 Pets","📺 Assinaturas",
          "🏋️ Academia / Esportes","📄 Impostos e Taxas","🛡️ Seguros","👕 Vestuário",
          "🎁 Presentes e Doações","🔧 Manutenção e Reparos","✈️ Viagens","💅 Beleza e Cuidados","🏷️ Outros","__cardLimits"
        ]);
        Object.keys(merged).forEach((k) => {
          if (!validKeys.has(k)) delete merged[k];
        });
        return merged;
      });
      setTransactions(data.transactions);
      setPlanning(data.planning);
      setClosures(data.closures);
    } catch (err) {
      const cached = localStorage.getItem(cacheKey);
      if (cached) {
        const parsed = JSON.parse(cached);
        if (parsed.workspace) setWorkspace(parsed.workspace);
        if (parsed.settings) {
          setSettings(parsed.settings);
          setProfileDraft(parsed.settings);
        }
        if (parsed.budgets) setBudgets((prev) => {
          const merged = { ...prev, ...parsed.budgets };
          const validKeys = new Set([
            "🏠 Moradia","🛒 Mercado","🚌 Transporte","🍽️ Restaurante","❤️ Saúde","🎮 Lazer",
            "🛍️ Compras","🎓 Educação","💵 Renda","💰 Renda Extra","🐾 Pets","📺 Assinaturas",
            "🏋️ Academia / Esportes","📄 Impostos e Taxas","🛡️ Seguros","👕 Vestuário",
            "🎁 Presentes e Doações","🔧 Manutenção e Reparos","✈️ Viagens","💅 Beleza e Cuidados","🏷️ Outros"
          ]);
          Object.keys(merged).forEach((k) => { if (!validKeys.has(k)) delete merged[k]; });
          return merged;
        });
        setTransactions(parsed.transactions || []);
        setPlanning(parsed.planning || []);
        setClosures(parsed.closures || []);
      }
      showToast("Erro ao carregar: " + (err.message || "tente novamente"));
    } finally {
      setCloudLoading(false);
    }
  }

  useEffect(() => {
    if (session?.user) syncFromCloud(session.user);
  }, [session?.user?.id]);

  useEffect(() => {
    async function replayQueue() {
      if (!isOnline || !session?.user || !workspace.id || syncQueue.length === 0) return;
      for (const item of syncQueue) {
        try {
          if (item.type === "UPSERT_TX") await supabase.from("transactions").upsert(item.payload);
          else if (item.type === "DELETE_TX") await supabase.from("transactions").delete().eq("id", item.payload.id);
        } catch {
          // Segue fila
        }
      }
      localStorage.setItem("finansync_sync_queue_v2", JSON.stringify([]));
      setSyncQueue([]);
      showToast(`${syncQueue.length} alteração(ões) sincronizada(s)!`);
      syncFromCloud(session.user);
    }
    replayQueue();
  }, [isOnline, session?.user?.id, workspace.id, syncQueue.length]);

  

  useEffect(() => {
    const syncPill = () => {
      const el = navRefs.current[activeTab];
      if (el) setNavPill({ left: el.offsetLeft, width: el.offsetWidth, ready: true });
    };
    const timer = setTimeout(syncPill, 30);
    window.addEventListener("resize", syncPill);
    return () => { clearTimeout(timer); window.removeEventListener("resize", syncPill); };
  }, [activeTab, isSharedMode, session?.user?.id, cloudLoading]);

  useEffect(() => {
    if (!isSharedMode && activeTab === "shared") setActiveTab("dashboard");
  }, [isSharedMode, activeTab]);

  const upcomingBills = useMemo(() => {
    const todayDate = new Date();
    const curY = todayDate.getFullYear();
    const curM = todayDate.getMonth();
    const curD = todayDate.getDate();

    return transactions
.filter((tx) => tx.year === curY && tx.month === curM && tx.kind !== "income" && tx.status !== "Pago")
.filter((tx) => !isSharedMode || tx.visibility === "shared" || tx.authorId === session?.user?.id)
.map((tx) => {
        const diff = Number(tx.dueDay || 31) - curD;
        let urgency = "";
        if (tx.status === "Atrasado" || diff < 0) {
          const atrasoDias = Math.abs(diff);
          urgency = atrasoDias === 1
            ? `Atrasada há 1 dia, dia ${tx.dueDay}`
            : `Atrasada há ${atrasoDias} dias, dia ${tx.dueDay}`;
        }
        else if (diff === 0) urgency = "Vence hoje";
        else if (diff === 1) urgency = "Vence amanhã";
        else urgency = `Vence em ${diff} dias, dia ${tx.dueDay}`;
        return { ...tx, daysLeft: diff, urgency };
      })
.filter((tx) => tx.status === "Atrasado" || tx.daysLeft <= (Number(dueAlertDays) || 3))
.sort((a, b) => a.daysLeft - b.daysLeft);
  }, [transactions, isSharedMode, session?.user?.id]);

  useEffect(() => {
    if (upcomingBills.length === 0 || typeof Notification === "undefined" || Notification.permission !== "granted") return;
    const todayKey = new Date().toISOString().slice(0, 10);
    const storageKey = `finansync_bill_alert_${todayKey}`;
    if (localStorage.getItem(storageKey)) return;

    const first = upcomingBills[0];
    const body =
      upcomingBills.length === 1
        ? `${first.description} (${formatMoney(first.amount)}) — ${first.urgency}`
        : `Você tem ${upcomingBills.length} contas vencendo em breve ou atrasadas (${first.description} e outras).`;

    sendAppNotification("FinanSync — Aviso de Vencimento", body);
    localStorage.setItem(storageKey, "1");
  }, [upcomingBills]);

  async function requestPushPermission() {
    if (typeof Notification === "undefined") {
      setPushHelpOpen(true);
      return;
    }
    if (Notification.permission === "denied") {
      setPushHelpOpen(true);
      return;
    }
    if (Notification.permission === "granted") {
      await sendAppNotification("FinanSync", "Os avisos já estão ativos neste aparelho!");
      showToast("Avisos já estão ativados neste aparelho!");
      return;
    }
    try {
      const perm = await Notification.requestPermission();
      if (perm === "granted") {
        await sendAppNotification("FinanSync", "Avisos de vencimento ativados!");
        showToast("Avisos ativados com sucesso!");
      } else {
        setPushHelpOpen(true);
      }
    } catch {
      setPushHelpOpen(true);
    }
  }

  async function handleAuthSubmit(e) {
    e.preventDefault();
    setAuthError("");
    setAuthBusy(true);
    try {
      if (authMode === "signup") {
        if (authPassword !== authConfirmPassword) {
          setAuthError("As senhas não coincidem. Repita exatamente a mesma senha.");
          return;
        }
        if ((authPassword || "").length < 8) {
          setAuthError("A senha deve ter pelo menos 8 caracteres.");
          return;
        }
        if (!/[A-Z]/.test(authPassword || "")) {
          setAuthError("A senha deve conter pelo menos 1 letra maiúscula (A-Z).");
          return;
        }
        if (!/[^A-Za-z0-9]/.test(authPassword || "")) {
          setAuthError("A senha deve conter pelo menos 1 caractere especial (ex.: !@#$%&*).");
          return;
        }
        const { data, error } = await supabase.auth.signUp({
          email: authEmail.trim(),
          password: authPassword,
          options: { emailRedirectTo: "https://iderval-lemos.github.io/finansync/", data: { full_name: authName.trim() || authEmail.split("@")[0] } }
        });
        if (error) throw error;
        if (!data.session) setAuthError("Conta criada com sucesso! ⚠️ Verifique seu e-mail (inclusive na caixa de Spam ou Lixo Eletrônico) para ativar e poder acessar o aplicativo.");
      } else {
        const { data: loginData, error } = await supabase.auth.signInWithPassword({ email: authEmail.trim(), password: authPassword });
        if (error) {
          const msgLower = String(error.message || error.code || "").toLowerCase();
          if (msgLower.includes("email not confirmed") || msgLower.includes("email_not_confirmed")) {
            setAuthError("Você ainda não confirmou seu e-mail. Verifique sua caixa de entrada (e o spam) e clique no link de ativação antes de entrar.");
            return;
          }
        }
        if (!error && loginData?.user && !loginData.user.email_confirmed_at) {
          setBioLocked(false); await supabase.auth.signOut();
          setAuthError("Você ainda não confirmou seu e-mail. Verifique sua caixa de entrada (e o spam) e clique no link de ativação antes de entrar.");
          return;
        }
        if (error) { setLoginFailCount((c) => c + 1); throw error; }
      }
    } catch (err) {
      setAuthError(translateAuthError(err.message));
    } finally {
      setAuthBusy(false);
    }
  }

  async function handleLogout() {
    setBioLocked(false); await supabase.auth.signOut();
    setTransactions([]);
    setPlanning([]);
    setClosures([]);
    setWorkspace({ id: null, name: "Minhas Finanças", inviteCode: "", members: [] });
    setSettingsOpen(false);
  }

  async function handleSaveSettings(e) {
    e.preventDefault();
    if (!session?.user) return;
    setSavingProfile(true);
    try {
      const cleaned = {
...profileDraft,
        ownerName: profileDraft.ownerName.trim() || "Meu Perfil"
      };
      await saveUserProfileAndPrefs(session.user.id, workspace.id, cleaned, budgets);
      setSettings(cleaned);
      setProfileDraft(cleaned);
      setWorkspace((prev) => ({
...prev,
        members: prev.members.map((m) => (m.id === session.user.id ? { ...m, name: cleaned.ownerName } : m))
      }));
      showToast("Perfil e configurações salvos!");
      setSettingsOpen(false);
    } catch (err) {
      showToast("Erro ao salvar perfil: " + (err.message || "verifique a conexão"));
    } finally {
      setSavingProfile(false);
    }
  }

  const currentUser = useMemo(() => ({
    id: session?.user?.id || "local",
    name: settings.ownerName || session?.user?.email?.split("@")[0] || "Meu Perfil"
  }), [session?.user, settings.ownerName]);

  const partnerUser = useMemo(() => {
    const other = workspace.members.find((m) => m.id !== currentUser.id);
    return other || { id: "partner", name: "Parceiro(a)" };
  }, [workspace.members, currentUser.id]);

  const visibleTransactions = useMemo(
    () => transactions.filter((tx) => !isSharedMode || tx.visibility === "shared" || tx.authorId === currentUser.id),
    [transactions, currentUser.id, isSharedMode]
  );

  const monthTransactions = useMemo(
    () => visibleTransactions.filter((tx) => tx.year === selectedYear && tx.month === selectedMonth),
    [visibleTransactions, selectedYear, selectedMonth]
  );

  const monthBills = useMemo(() => monthTransactions.filter((tx) => tx.kind !== "income").sort((a, b) => (a.status === "Pago" && b.status !== "Pago" ? 1 : a.status !== "Pago" && b.status === "Pago" ? -1 : Number(a.dueDay || 31) - Number(b.dueDay || 31))), [monthTransactions]);

  const cardTransactions = useMemo(
    () => monthTransactions.filter((tx) => tx.kind === "variable" && ((tx.paymentMethod || "").startsWith("Cartão:") || (tx.paymentMethod || "").includes("Crédito"))),
    [monthTransactions]
  );

  const cardSummaryByBank = useMemo(() => {
    const map = {};
    cardTransactions.forEach((tx) => {
      const label = (tx.paymentMethod || "Cartão").replace("Cartão: ", "");
      if (!map[label]) map[label] = { name: label, total: 0, paid: 0, pending: 0, count: 0 };
      const val = Number(tx.amount || 0);
      map[label].total += val;
      map[label].count += 1;
      if (tx.status === "Pago") map[label].paid += val;
      else map[label].pending += val;
    });
    return Object.values(map).sort((a, b) => b.total - a.total);
  }, [cardTransactions]);

  const prevMonthInfo = useMemo(() => {
    const pm = selectedMonth === 0 ? 11 : selectedMonth - 1;
    const py = selectedMonth === 0 ? selectedYear - 1 : selectedYear;
    const list = visibleTransactions.filter((tx) => tx.year === py && tx.month === pm);
    return { month: pm, year: py, summary: summarizeMonth(list) };
  }, [visibleTransactions, selectedYear, selectedMonth]);

  const monthSummary = useMemo(() => summarizeMonth(monthTransactions), [monthTransactions]);

  function formatUpcomingBillText(b, formatMoneyFn) {
    const diff = Number(b.daysLeft);
    const amt = formatMoneyFn(Math.abs(Number(b.amount || 0)));
    let when = "";
    if (diff === 0) when = "vence hoje";
    else if (diff === 1) when = "vence amanhã";
    else if (diff < 0) when = `atrasada, vencimento dia ${b.dueDay}`;
    else when = `vence em ${diff} dias, dia ${b.dueDay}`;
    return `${b.description} - ${when} - ${amt}`;
  }

  // Verificação dedicada e blindada de pedidos de conexão Casal (a cada 4s + ao abrir/focar)
  useEffect(() => {
    const uid = session?.user?.id;
    if (!uid || !supabase) return;
    let active = true;

    async function checkJoinRequests() {
      if (!active || document.hidden || !navigator.onLine) return;
      try {
        const { data, error } = await supabase.rpc("get_my_join_requests");
        if (error || !data || !active) return;

        const inArr = Array.isArray(data.incoming) ? data.incoming : [];
        setIncomingJoinReq(inArr[0] || null);

        const out = data.outgoing || null;
        if (out) {
          const seenKey = `finansync_join_handled_${out.id}`;
          const alreadyHandled = (() => { try { return localStorage.getItem(seenKey) === out.status; } catch { return false; } })();

          if (out.status === "pending") {
            setOutgoingJoinReq(out);
          } else if (out.status === "approved" && workspace?.id && out.target_workspace_id !== workspace.id) {
            try { localStorage.setItem(seenKey, "approved"); } catch {}
            setOutgoingJoinReq(null);
            await syncFromCloud(session.user);
            if (!alreadyHandled) showToast?.("Conexão aceita! Modo Casal ativado.");
          } else if (out.status === "rejected") {
            setOutgoingJoinReq(null);
            if (!alreadyHandled) {
              try { localStorage.setItem(seenKey, "rejected"); } catch {}
              const ageMs = out.created_at ? Date.now() - new Date(out.created_at).getTime() : 0;
              if (ageMs < 5 * 60 * 1000) {
                showToast?.("O pedido de conexão foi recusado.");
              }
            }
          } else {
            setOutgoingJoinReq(null);
          }
        }
      } catch {}
    }

    checkJoinRequests();
    const id = setInterval(checkJoinRequests, 4000);
    const onVis = () => { if (!document.hidden) checkJoinRequests(); };
    document.addEventListener("visibilitychange", onVis);
    window.addEventListener("focus", checkJoinRequests);
    return () => {
      active = false;
      clearInterval(id);
      document.removeEventListener("visibilitychange", onVis);
      window.removeEventListener("focus", checkJoinRequests);
    };
  }, [session?.user?.id, workspace?.id]);

  async function handleLeaveWorkspace() {
    if (!workspace?.id || !currentUser?.id || leavingWorkspace) return;
    setLeavingWorkspace(true);
    try {
      // Avisa o parceiro(a) antes de sair
      if (typeof notifyPartnerAction === "function") {
        notifyPartnerAction({
          type: "variable",
          title: "Conta compartilhada desconectada",
          message: `${currentUser?.name || "Parceiro(a)"} desconectou da conta compartilhada.`,
          targetId: `leave-${Date.now()}`
        });
      }

      // Usa a função segura RPC (ou fallback delete direto)
      let errMsg = "";
      const { error: rpcErr } = await supabase.rpc("leave_shared_workspace", {
        p_workspace_id: workspace.id
      });
      if (rpcErr) {
        const { error: delErr } = await supabase
.from("workspace_members")
.delete()
.eq("workspace_id", workspace.id)
.eq("user_id", currentUser.id);
        if (delErr) errMsg = delErr.message || "Erro ao desconectar.";
      }

      if (errMsg) {
        showToast?.("Não foi possível desconectar: " + errMsg);
        setLeavingWorkspace(false);
        return;
      }

      // Limpar notificações e snapshot locais do workspace antigo
      try {
        localStorage.removeItem(`finansync_notifs_${workspace.id}_${currentUser.id}`);
        localStorage.removeItem(`finansync_snap_${workspace.id}_${currentUser.id}`);
      } catch {}

      // Garante criação imediata de um novo espaço individual exclusivo
      try { await supabase.rpc("ensure_user_workspace"); } catch {}

      setLeaveWorkspaceOpen(false);
      showToast?.("Conta compartilhada desconectada! Você voltou ao seu espaço individual.");
      setTimeout(() => window.location.reload(), 350);
    } catch {
      showToast?.("Erro de conexão ao desconectar.");
      setLeavingWorkspace(false);
    }
  }

  // Gerenciador inteligente do botão Voltar do celular (fecha modais -> volta abas -> só sai no Dashboard)
  const tabHistoryRef = useRef(["dashboard"]);
  const hasHistoryGuardRef = useRef(false);
  const silentBackRef = useRef(false);
  const backHandlerRef = useRef(null);

  useEffect(() => {
    const hist = tabHistoryRef.current;
    if (activeTab && hist[hist.length - 1] !== activeTab) {
      hist.push(activeTab);
      if (hist.length > 20) hist.shift();
    }
  }, [activeTab]);

  const canGoBackInApp = Boolean(quickModalOpen || historyTx || Boolean(deleteAccountOpen) || Boolean(forgotOpen) || Boolean(tutorialOpen) || Boolean(importOpen) || Boolean(calendarOpen) || Boolean(settingsOpen) || Boolean(notifDropdownOpen) || Boolean(catLimitsOpen) || Boolean(confirmClearOpen) || Boolean(deleteTarget) || (activeTab && activeTab !== "dashboard"));

  useEffect(() => {
    if (!session?.user) return;
    if (canGoBackInApp && !hasHistoryGuardRef.current) {
      try {
        window.history.pushState({ fsGuard: true }, "");
        hasHistoryGuardRef.current = true;
      } catch {}
    } else if (!canGoBackInApp && hasHistoryGuardRef.current) {
      hasHistoryGuardRef.current = false;
      if (window.history.state?.fsGuard) {
        silentBackRef.current = true;
        try { window.history.back(); } catch { silentBackRef.current = false; }
      }
    }
  }, [canGoBackInApp, session?.user?.id]);

  backHandlerRef.current = () => {
    if (silentBackRef.current) {
      silentBackRef.current = false;
      return;
    }
    hasHistoryGuardRef.current = false;

    if (deleteAccountOpen) { setDeleteAccountOpen(false); return; }
    if (forgotOpen) { setForgotOpen(false); return; }
    if (tutorialOpen) { closeTutorial(); return; }
    if (importOpen) { setImportOpen(false); return; }
    if (calendarOpen) { setCalendarOpen(false); return; }
    if (settingsOpen) { setSettingsOpen(false); return; }
    if (notifDropdownOpen) { setNotifDropdownOpen(false); return; }
    if (catLimitsOpen) { setCatLimitsOpen(false); return; }
    if (confirmClearOpen) { setConfirmClearOpen(false); return; }
    if (historyTx) { setHistoryTx(null); return; }
    if (quickModalOpen) { setQuickModalOpen(false); return; }
    if (deleteTarget) { setDeleteTarget(null); return; }

    if (activeTab && activeTab !== "dashboard") {
      const hist = tabHistoryRef.current;
      if (hist.length > 1) {
        hist.pop();
        setActiveTab(hist[hist.length - 1] || "dashboard");
      } else {
        setActiveTab("dashboard");
      }
    }
  };

  useEffect(() => {
    const onPop = () => backHandlerRef.current?.();
    window.addEventListener("popstate", onPop);
    let capBackHandle = null;
    if (Capacitor.isNativePlatform()) {
      CapApp.addListener("backButton", () => {
        if (quickModalOpen || historyTx || canGoBackInApp) {
          backHandlerRef.current?.();
        } else {
          CapApp.exitApp();
        }
      }).then((h) => { capBackHandle = h; }).catch(() => {});
    }
    return () => {
      window.removeEventListener("popstate", onPop);
      capBackHandle?.remove?.();
    };
  }, []);

  useEffect(() => {
    checkBiometricHardware().then((res) => {
      setBioSupported(res.supported);
      setBioChecked(true);
      if (!res.supported) setBioLocked(false);
    });
  }, []);

  // Bloqueio biométrico automático na abertura do app e ao voltar do segundo plano (>15s)
  useEffect(() => {
    if (!bioChecked) return;
    if (!session?.user) {
      coldLockCheckedRef.current = false;
      setBioLocked(false);
      return;
    }
    if (coldLockCheckedRef.current) return;
    coldLockCheckedRef.current = true;
    const savedEmail = getSavedBiometricEmail();
    if (
      bioSupported &&
      savedEmail &&
      savedEmail.toLowerCase() === String(session.user.email || "").toLowerCase()
    ) {
      setBioLocked(true);
    } else {
      setBioLocked(false);
    }
  }, [session?.user?.id, bioChecked, bioSupported]);

  useEffect(() => {
    if (!bioChecked || !bioSupported || !bioEnabledEmail || !session?.user) return;
    function onVis() {
      if (document.hidden) {
        bioAwayAtRef.current = Date.now();
      } else {
        const awayMs = bioAwayAtRef.current ? Date.now() - bioAwayAtRef.current : 0;
        bioAwayAtRef.current = 0;
        if (!isPromptingBioRef.current && awayMs > 15000) {
          const saved = getSavedBiometricEmail();
          if (saved && saved.toLowerCase() === String(session.user.email || "").toLowerCase()) {
            setBioLocked(true);
          }
        }
      }
    }
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, [bioChecked, bioSupported, bioEnabledEmail, session?.user?.id]);

  // Convidar usuário a habilitar digital após entrar com e-mail e senha (em aparelho compatível)
  useEffect(() => {
    const uid = session?.user?.id;
    const email = session?.user?.email;
    if (!uid || !email || !bioSupported) return;
    if (getSavedBiometricEmail() || wasBiometricDismissed(uid)) return;
    if (pendingBioCredsRef.current?.email && pendingBioCredsRef.current?.password) {
      const t = setTimeout(() => setBioEnrollOpen(true), 600);
      return () => clearTimeout(t);
    }
  }, [session?.user?.id, bioSupported]);

  async function handleEnrollBiometrics() {
    const creds = pendingBioCredsRef.current || {
      email: session?.user?.email || authEmail,
      password: authPassword
    };
    if (!creds?.email || !creds?.password) {
      setBioEnrollErr("Entre com e-mail e senha para vincular sua digital.");
      return;
    }
    setBioEnrollErr("");
    setBioEnrollBusy(true);
    try {
      await enableBiometricLogin(creds.email, creds.password);
      setBioEnabledEmail(creds.email);
      pendingBioCredsRef.current = null;
      setBioEnrollOpen(false);
      showToast?.("Digital habilitada! Na próxima vez você já entra com a digital.");
    } catch {
      setBioEnrollErr("Não foi possível confirmar sua digital. Tente novamente.");
    } finally {
      setBioEnrollBusy(false);
    }
  }

  async function handleBiometricSignIn() {
    if (bioLoginBusy) return;
    setBioLoginBusy(true);
    setAuthError("");
    try {
      const creds = await unlockAndGetBiometricCreds();
      const { error } = await supabase.auth.signInWithPassword({
        email: creds.username,
        password: creds.password
      });
      if (error) {
        setAuthError("Sua senha mudou. Entre uma vez com e-mail e senha para atualizar a digital.");
        await disableBiometricLogin();
        setBioEnabledEmail("");
      } else {
        coldLockCheckedRef.current = true;
        setBioLocked(false);
        setLoginFailCount(0);
      }
    } catch {
      // Usuário cancelou ou digital não reconhecida — mantém e-mail/senha disponível
    } finally {
      setBioLoginBusy(false);
    }
  }

  async function handleUnlockAppWithBiometrics() {
    isPromptingBioRef.current = true;
    try {
      await verifyBiometricPrompt("Confirme sua digital para abrir o FinanSync");
      setBioLocked(false);
    } finally {
      setTimeout(() => { isPromptingBioRef.current = false; }, 1000);
    }
  }

  async function handleDeleteAccount() {
    if (!session?.user || deletingAccount) return;
    setDeletingAccount(true);
    try {
      const { error } = await supabase.rpc("delete_my_account");
      if (error) {
        showToast?.("Erro ao excluir conta: " + (error.message || "tente novamente."));
        setDeletingAccount(false);
        return;
      }

      // Limpar todos os vestígios locais deste usuário
      try {
        const keysToRemove = [];
        for (let i = 0; i < localStorage.length; i++) {
          const k = localStorage.key(i);
          if (k && (k.startsWith("finansync") || k.startsWith("sb-"))) {
            keysToRemove.push(k);
          }
        }
        keysToRemove.forEach((k) => localStorage.removeItem(k));
      } catch {}

      try { setBioLocked(false); await supabase.auth.signOut(); } catch {}

      setDeleteAccountOpen(false);
      setDeleteAccountChecked(false);
      setSettingsOpen?.(false);
      setTransactions?.([]);
      setPlanning?.([]);
      setClosures?.([]);
      setSession?.(null);
      showToast?.("Sua conta e todos os seus dados foram excluídos permanentemente.");
    } catch {
      showToast?.("Erro de conexão ao excluir conta.");
    } finally {
      setDeletingAccount(false);
    }
  }

  useEffect(() => {
    const metaDays = session?.user?.user_metadata?.due_alert_days;
    if (metaDays !== undefined && metaDays !== null && String(metaDays) !== "") {
      const val = String(metaDays);
      setDueAlertDays(val);
      try { localStorage.setItem("finansync_due_alert_days", val); } catch {}
    }
  }, [session?.user?.id, session?.user?.user_metadata?.due_alert_days]);

  function checkAndNotifyUpcomingDueBills(force = false) {
    if (!session?.user?.id || !transactions || transactions.length === 0) return 0;
    const today = new Date();
    const curY = today.getFullYear();
    const curM = today.getMonth();
    const curD = today.getDate();
    const todayStr = `${curY}-${curM}-${curD}`;
    const alertDays = Math.max(0, Number(dueAlertDays) || 3);

    const pendingBills = transactions.filter((tx) => {
      if (tx.kind === "income") return false;
      const st = String(tx.status || "").toLowerCase();
      if (st === "pago" || st === "recebido" || st === "paid") return false;
      return Number(tx.year) === curY && Number(tx.month) === curM;
    });

    let triggeredCount = 0;
    pendingBills.forEach((tx) => {
      const dDay = Number(tx.dueDay) || 10;
      const diff = dDay - curD;

      const isDueSoon = diff >= 0 && diff <= alertDays;
      const isLate = diff < 0 && diff >= -3;
      if (!isDueSoon && !isLate) return;

      const notifKey = `finansync_due_alert_${session.user.id}_${tx.id}_${todayStr}`;
      if (!force) {
        try {
          if (localStorage.getItem(notifKey) === "1") return;
          localStorage.setItem(notifKey, "1");
        } catch {}
      }

      triggeredCount++;
      const amtFmt = formatMoney(Math.abs(Number(tx.amount || 0)));
      let whenText = "";
      if (diff === 0) whenText = "vence hoje";
      else if (diff === 1) whenText = "vence amanhã";
      else if (diff > 1) whenText = `vence em ${diff} dias (dia ${dDay})`;
      else whenText = `está atrasada (vencimento dia ${dDay})`;

      const notifTitle = diff < 0 ? "Conta atrasada" : "Conta a vencer";
      const notifMsg = `${tx.description}: ${whenText} — ${amtFmt}`;

      pushSharedNotif({
        id: `due-${tx.id}-${todayStr}-${Date.now()}`,
        type: diff < 0 ? "debt" : "bill",
        title: notifTitle,
        message: notifMsg
      });

      if (typeof triggerSystemNotification === "function") {
        triggerSystemNotification(notifTitle, notifMsg);
      }
    });

    return triggeredCount;
  }

  // Disparo automático diário ao abrir o app e quando os dados mudam
  useEffect(() => {
    checkAndNotifyUpcomingDueBills(false);
  }, [transactions, dueAlertDays, session?.user?.id]);

  function handleChangeDueAlertDays(nextVal) {
    const clean = String(nextVal);
    setDueAlertDays(clean);
    try { localStorage.setItem("finansync_due_alert_days", clean); } catch {}
    if (supabase && session?.user) {
      supabase.auth.updateUser({ data: { due_alert_days: Number(clean) } }).catch(() => {});
    }
    showToast?.(
      clean === "0"
        ? "Aviso configurado para o dia do vencimento!"
        : `Aviso configurado para ${clean} dia(s) antes do vencimento!`
    );
  }

  // Rola automaticamente a barra de meses até o mês ativo (ex.: DEZ)
  useEffect(() => {
    const strip = monthsStripRef.current;
    if (!strip) return;
    const timer = setTimeout(() => {
      const activeBtn = strip.querySelector('[data-month-active="true"]');
      if (activeBtn) {
        activeBtn.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
      }
    }, 120);
    return () => clearTimeout(timer);
  }, [selectedMonth, selectedYear]);

  // Tutorial abre SOMENTE no primeiro acesso de NOVOS usuários (salvo!)
  useEffect(() => {
    const user = session?.user;
    if (!user?.id || forgotOpen) return;

    const localKey = `finansync_tutorial_done_${user.id}`;
    const localDone = (() => { try { return localStorage.getItem(localKey) === "1"; } catch { return false; } })();
    const cloudDone = user.user_metadata?.tutorial_done === true;

    // Se já viu (na ou neste aparelho), nunca mais abre sozinho
    if (cloudDone || localDone) {
      if (!localDone) {
        try { localStorage.setItem(localKey, "1"); } catch {}
      }
      if (!cloudDone) {
        supabase.auth.updateUser({ data: { tutorial_done: true } }).catch(() => {});
      }
      return;
    }

    // Se for conta antiga (criada há mais de 24h), marca como já vista e NÃO exibe sozinho
    const createdMs = user.created_at ? new Date(user.created_at).getTime() : 0;
    const isExistingAccount = createdMs > 0 && Date.now() - createdMs > 24 * 60 * 60 * 1000;
    if (isExistingAccount) {
      try { localStorage.setItem(localKey, "1"); } catch {}
      supabase.auth.updateUser({ data: { tutorial_done: true } }).catch(() => {});
      return;
    }

    // Primeiro acesso de conta nova: marca como visto IMEDIATAMENTE e exibe 1 única vez
    try { localStorage.setItem(localKey, "1"); } catch {}
    supabase.auth.updateUser({ data: { tutorial_done: true } }).catch(() => {});
    const timer = setTimeout(() => setTutorialOpen(true), 450);
    return () => clearTimeout(timer);
  }, [session?.user?.id, forgotOpen]);

  function closeTutorial() {
    const uid = session?.user?.id;
    if (uid) {
      try { localStorage.setItem(`finansync_tutorial_done_${uid}`, "1"); } catch {}
      supabase.auth.updateUser({ data: { tutorial_done: true } }).catch(() => {});
    }
    setTutorialOpen(false);
  }

  // Manter refs atualizadas para identificar exclusões e evitar notificar a própria pessoa
  useEffect(() => { latestTxsRef.current = Array.isArray(transactions) ? transactions : []; }, [transactions]);
  useEffect(() => { latestPlansRef.current = Array.isArray(planning) ? planning : []; }, [planning]);

  async function requestSystemNotifPermission() {
    if (Capacitor.isNativePlatform() && session?.user?.id) {
      await registerPushNotifications(supabase, session.user.id, setNativePushStatus, (n) => {
        if (n?.body || n?.title) showToast?.(`🔔 ${n.body || n.title}`);
      });
      return;
    }
    if (typeof Notification === "undefined") {
      showToast?.("Seu navegador não suporta notificações do sistema.");
      return;
    }
    try {
      const perm = await Notification.requestPermission();
      setNotifPerm(perm);
      if (perm === "granted") {
        showToast?.("Notificações ativadas na barra do celular!");
      } else if (perm === "denied") {
        showToast?.("Permissão bloqueada. Libere nas configurações do navegador.");
      }
    } catch {}
  }

  function triggerSystemNotification(title, body) {
    try {
      if (typeof Notification === "undefined" || Notification.permission !== "granted") return;
      const opts = {
        body,
        icon: "./logo-finansync.png?v=5",
        badge: "./logo-finansync.png?v=5",
        vibrate: [120, 60, 120],
        tag: "finansync-shared-" + Date.now()
      };
      if (navigator.serviceWorker?.ready) {
        navigator.serviceWorker.ready
.then((reg) => reg.showNotification(title || "FinanSync", opts))
.catch(() => {
            try { new Notification(title || "FinanSync", opts); } catch {}
          });
      } else {
        new Notification(title || "FinanSync", opts);
      }
    } catch {}
  }

  useEffect(() => {
    if (!session?.user?.id || typeof Notification === "undefined") return;
    setNotifPerm(Notification.permission);
    const askedKey = `finansync_notif_asked_${session.user.id}`;
    const isStandalone = window.matchMedia?.("(display-mode: standalone)")?.matches || window.navigator?.standalone === true;
    if (isStandalone && Notification.permission === "default") {
      try {
        if (localStorage.getItem(askedKey) !== "1") {
          localStorage.setItem(askedKey, "1");
          Notification.requestPermission().then((p) => setNotifPerm(p)).catch(() => {});
        }
      } catch {}
    }
  }, [session?.user?.id]);

  const recentLocalIdsRef = useRef(new Map());
  const recentBroadcastRef = useRef(new Map());

  function markLocalAction(id) {
    if (!id) return;
    recentLocalIdsRef.current.set(String(id), Date.now());
  }

  function wasLocalAction(id) {
    if (!id) return false;
    const t = recentLocalIdsRef.current.get(String(id));
    if (!t) return false;
    if (Date.now() - t > 25000) {
      recentLocalIdsRef.current.delete(String(id));
      return false;
    }
    return true;
  }

  function markBroadcastSeen(key) {
    if (!key) return;
    recentBroadcastRef.current.set(key, Date.now());
  }

  function wasBroadcastSeen(key) {
    if (!key) return false;
    const t = recentBroadcastRef.current.get(key);
    if (!t) return false;
    if (Date.now() - t > 25000) {
      recentBroadcastRef.current.delete(key);
      return false;
    }
    return true;
  }

  // Envia Broadcast ao vivo + Push FCM real (SOMENTE para a outra pessoa!)
  function notifyPartnerAction({ type = "variable", title, message, targetId = "" }) {
    if (!workspace?.id || !currentUser?.id || !message) return;
    if (targetId) markLocalAction(targetId);

    const eventId = `ev-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

    try {
      sharedChannelRef.current?.send({
        type: "broadcast",
        event: "shared_action",
        payload: {
          id: eventId,
          actorId: currentUser.id,
          actorName: currentUser.name || "Parceiro(a)",
          targetId: targetId ? String(targetId) : "",
          type,
          title: title || "Atualização financeira",
          message,
          createdAt: new Date().toISOString()
        }
      });
    } catch {}

    try {
      supabase.functions
.invoke("send-push", {
          body: {
            action: "notify",
            workspace_id: workspace.id,
            actor_id: currentUser.id,
            title: title || "FinanSync",
            message
          }
        })
.then(({ data, error }) => {
          if (error) console.warn("Aviso send-push invoke:", error);
          else if (data && !data.success && data.errorDetail) console.warn("Aviso entrega Push:", data.errorDetail);
        })
.catch(() => {});
    } catch {}
  }
  // Registrar token FCM sempre que um usuário real estiver logado (corrige bug do session null!)
  useEffect(() => {
    if (session?.user?.id) {
      registerPushNotifications(supabase, session.user.id, setNativePushStatus);
    }
  }, [session?.user?.id]);

  // Timeout de inatividade estilo banco (15 min -> volta para tela de login mesmo vindo do segundo plano)
  useEffect(() => {
    const uid = session?.user?.id;
    if (!uid) return;
    const IDLE_MS = 15 * 60 * 1000;
    const key = `finansync_last_active_${uid}`;
    let lastWrite = 0;

    function touch(force = false) {
      const now = Date.now();
      if (!force && now - lastWrite < 15000) return;
      lastWrite = now;
      try { localStorage.setItem(key, String(now)); } catch {}
    }

    async function checkExpired() {
      try {
        const saved = Number(localStorage.getItem(key) || 0);
        if (saved > 0 && Date.now() - saved > IDLE_MS) {
          localStorage.removeItem(key);
          setBioLocked?.(false);
          await supabase.auth.signOut().catch(() => {});
          setSession?.(null);
          showToast?.("Sessão encerrada por inatividade.");
        }
      } catch {}
    }

    checkExpired();
    touch(true);

    const onAct = () => touch(false);
    const onVis = () => {
      if (document.hidden) touch(true);
      else checkExpired();
    };
    const interval = setInterval(checkExpired, 30000);

    window.addEventListener("pointerdown", onAct, { passive: true });
    window.addEventListener("keydown", onAct, { passive: true });
    window.addEventListener("touchstart", onAct, { passive: true });
    document.addEventListener("visibilitychange", onVis);

    return () => {
      clearInterval(interval);
      window.removeEventListener("pointerdown", onAct);
      window.removeEventListener("keydown", onAct);
      window.removeEventListener("touchstart", onAct);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [session?.user?.id]);

  function pushSharedNotif(item) {
    if (String(item?.message || "").includes("R$ 0,00 (Lançamento)")) return;
    if (!workspace?.id || !currentUser?.id || !item?.message) return;
    setSharedNotifs((prev) => {
        // Descarta notificações duplicadas idênticas recebidas em menos de 30 segundos
        const now = Date.now();
        const isDup = prev.some((n) => {
          if (item.id && n.id === item.id) return true;
          if (n.title === item.title && n.message === item.message) {
            const diff = Math.abs(now - new Date(n.createdAt || now).getTime());
            if (diff < 30000) return true;
          }
          return false;
        });
        if (isDup) return prev;
      const next = [
        {
          id: item.id || `nf-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          type: item.type || "variable",
          title: item.title || "Atualização financeira",
          message: item.message,
          createdAt: item.createdAt || new Date().toISOString(),
          read: false
        },
...prev
      ].slice(0, 60);
      saveStoredNotifs(workspace.id, currentUser.id, next);
      return next;
    });
    if (typeof showToast === "function") {
      showToast(`🔔 ${item.message}`);
      triggerSystemNotification(item.title || "FinanSync", item.message);
    }
  }

  // Carregar histórico de notificações salvas por usuário
  useEffect(() => {
    if (!workspace?.id || !currentUser?.id) return;
    setSharedNotifs(loadStoredNotifs(workspace.id, currentUser.id));
    snapReadyRef.current = false;
  }, [workspace?.id, currentUser?.id]);

  // Detectar alterações feitas pela outra pessoa enquanto este usuário estava offline
  useEffect(() => {
    if (!session?.user || !workspace?.id || !currentUser?.id) return;
    const txs = Array.isArray(transactions) ? transactions : [];
    const plans = Array.isArray(planning) ? planning : [];
    if (txs.length === 0 && plans.length === 0) return;

    const prevSnap = loadSnapshot(workspace.id, currentUser.id);
    if (!snapReadyRef.current) {
      snapReadyRef.current = true;
      if (prevSnap && prevSnap.txMap && prevSnap.planMap) {
        const partnerName = getPartnerFallbackName(workspace.members, currentUser.id);
        txs.forEach((tx) => {
          if (!tx?.id || tx.visibility === "private") return;
          if (String(tx.authorId || "") === String(currentUser.id)) return;
          const sig = `${tx.updatedAt || ""}|${tx.amount}|${tx.status}|${tx.description}|${tx.paymentMethod || ""}`;
          if (!(tx.id in prevSnap.txMap)) {
            pushSharedNotif(buildTxNotification(tx, "create", getPartnerFallbackName(workspace.members, currentUser.id, tx.authorName)));
          } else if (prevSnap.txMap[tx.id] !== sig) {
            const prevStatus = String(prevSnap.txMap[tx.id]).split("|")[2];
            const act = prevStatus !== tx.status && tx.status === "paid" ? "paid" : "update";
            pushSharedNotif(buildTxNotification(tx, act, getPartnerFallbackName(workspace.members, currentUser.id, tx.authorName)));
          }
        });
        plans.forEach((p) => {
          if (!p?.id) return;
          if (p.authorId && String(p.authorId) === String(currentUser.id)) return;
          const sig = `${p.updatedAt || ""}|${p.current}|${p.target}|${p.title}`;
          if (!(p.id in prevSnap.planMap)) {
            pushSharedNotif(buildPlanNotification(p, "create", partnerName));
          } else if (prevSnap.planMap[p.id] !== sig) {
            pushSharedNotif(buildPlanNotification(p, "update", partnerName));
          }
        });
      }
      saveSnapshot(workspace.id, currentUser.id, txs, plans);
      return;
    }
    saveSnapshot(workspace.id, currentUser.id, txs, plans);
  }, [transactions, planning, session?.user, workspace?.id, currentUser?.id]);

  // Escutar alterações financeiras em tempo real (NUNCA notifica quem fez, NUNCA notifica configurações/tema)
  useEffect(() => {
    if (!session?.user || !workspace?.id || !currentUser?.id || !supabase) return;
    const ch = supabase
.channel(`finansync-shared-${workspace.id}`)
.on(
        "postgres_changes",
        { event: "*", schema: "public", table: "transactions", filter: `workspace_id=eq.${workspace.id}` },
        (payload) => {
          const ev = payload.eventType;
          const row = ev === "DELETE" ? payload.old : payload.new;
          if (!row) return;
          if (row.visibility === "private") return;
          // Nunca notificar a própria pessoa que criou/alterou
          const actorId = row.updated_by || row.author_id || "";
          if (actorId && String(actorId) === String(currentUser.id)) return;
          const prevLocal = latestTxsRef.current.find((x) => x.id === row.id);
          const txLike = {
            id: row.id,
            kind: row.kind || prevLocal?.kind || "variable",
            description: row.description || prevLocal?.description || "Lançamento",
            amount: row.amount ?? prevLocal?.amount ?? 0,
            category: row.category || prevLocal?.category || "",
            paymentMethod: row.payment_method || row.paymentMethod || prevLocal?.paymentMethod || "",
            status: row.status || prevLocal?.status || "pending",
            authorName: getPartnerFallbackName(workspace.members, currentUser.id, row.author_name || prevLocal?.authorName)
          };
          if (ev !== "INSERT") return;
          const act = "create";
          pushSharedNotif(buildTxNotification(txLike, act, txLike.authorName));
        }
      )
.on(
        "postgres_changes",
        { event: "*", schema: "public", table: "planning_items", filter: `workspace_id=eq.${workspace.id}` },
        (payload) => {
          if (payload.eventType !== "INSERT") return;
          const ev = payload.eventType;
          const row = ev === "DELETE" ? payload.old : payload.new;
          if (!row) return;
          const actorId = row.updated_by || row.author_id || "";
          if (actorId && String(actorId) === String(currentUser.id)) return;
          const prevLocal = latestPlansRef.current.find((p) => p.id === row.id);
          const planLike = {
            id: row.id,
            type: row.type || row.kind || prevLocal?.type || "goal",
            title: row.title || row.description || prevLocal?.title || "Planejamento",
            target: row.target ?? row.target_amount ?? prevLocal?.target ?? 0,
            current: row.current ?? row.current_amount ?? prevLocal?.current ?? 0
          };
          const partnerName = getPartnerFallbackName(workspace.members, currentUser.id, row.author_name);
          if (ev !== "INSERT") return;
          const act = "create";
          pushSharedNotif(buildPlanNotification(planLike, act, partnerName));
        }
      )
.subscribe();

    sharedChannelRef.current = ch;
    return () => {
      try { supabase.removeChannel(ch); } catch {}
      sharedChannelRef.current = null;
    };
  }, [session?.user, workspace?.id, currentUser?.id]);

  // Fechar dropdown de notificações ao clicar fora
  useEffect(() => {
    if (!notifDropdownOpen) return;
    function onOut(e) {
      if (notifDropdownRef.current && !notifDropdownRef.current.contains(e.target)) {
        setNotifDropdownOpen(false);
      }
    }
    document.addEventListener("mousedown", onOut);
    return () => document.removeEventListener("mousedown", onOut);
  }, [notifDropdownOpen]);

  const unreadNotifsCount = useMemo(() => sharedNotifs.filter((n) => !n.read).length, [sharedNotifs]);

  // Sincronização silenciosa em segundo plano (a cada 8s + ao reabrir tela)
  // Garante recebimento de TODOS os lançamentos e notificações do parceiro SEM fechar/reabrir o app
  const liveSyncTxMapRef = useRef(new Map());
  const liveSyncPlanMapRef = useRef(new Map());
  const liveSyncInitRef = useRef("");
  const liveSyncBusyRef = useRef(false);

  useEffect(() => {
    if (!session?.user || !workspace?.id || !currentUser?.id || !supabase) return;
    const wsKey = `${workspace.id}:${currentUser.id}`;
    if (liveSyncInitRef.current !== wsKey) {
      liveSyncInitRef.current = "";
      liveSyncTxMapRef.current = new Map();
      liveSyncPlanMapRef.current = new Map();
    }

    function txSig(r) {
      return `${r.updated_at || ""}|${r.amount}|${r.status}|${r.description}|${r.payment_method || ""}`;
    }
    function planSig(p) {
      return `${p.updated_at || ""}|${p.current ?? p.current_amount ?? 0}|${p.target ?? p.target_amount ?? 0}|${p.title || ""}`;
    }

    async function pollSharedUpdates() {
      if (liveSyncBusyRef.current || document.hidden || !navigator.onLine) return;
      liveSyncBusyRef.current = true;
      try {
        const [txRes, planRes, memRes] = await Promise.all([
          supabase
.from("transactions")
.select("*")
.eq("workspace_id", workspace.id)
.order("created_at", { ascending: false }),
          supabase
.from("planning_items")
.select("*")
.eq("workspace_id", workspace.id)
.order("created_at", { ascending: false }),
          supabase
.from("workspace_members")
.select("*")
.eq("workspace_id", workspace.id)
        ]);

        const rawTxs = Array.isArray(txRes?.data) ? txRes.data : [];
        const rawPlans = Array.isArray(planRes?.data) ? planRes.data : [];
        const rawMems = Array.isArray(memRes?.data) ? memRes.data : [];
        if (rawMems.length > 0) {
          const nextMems = rawMems.map((m) => ({ id: m.user_id, name: m.display_name, role: m.role }));
          const curSig = (workspace.members || []).map((m) => `${m.id}:${m.name}`).sort().join("|");
          const nextSig = nextMems.map((m) => `${m.id}:${m.name}`).sort().join("|");
          if (curSig !== nextSig) {
            setWorkspace((prev) => ({ ...prev, members: nextMems }));
            if (nextMems.length > 1 && settings.usageMode !== "shared") {
              setSettings((prev) => ({ ...prev, usageMode: "shared" }));
            }
          }
        }

        if (liveSyncInitRef.current !== wsKey) {
          rawTxs.forEach((r) => r?.id && liveSyncTxMapRef.current.set(String(r.id), { row: r, sig: txSig(r) }));
          rawPlans.forEach((p) => p?.id && liveSyncPlanMapRef.current.set(String(p.id), { row: p, sig: planSig(p) }));
          liveSyncInitRef.current = wsKey;
          return;
        }

        const isCoupleShared = (workspace.members || []).length > 1;
        const nextTxIds = new Set();
        let txChanged = false;

        rawTxs.forEach((row) => {
          if (!row?.id) return;
          const rid = String(row.id);
          nextTxIds.add(rid);
          const curSig = txSig(row);
          const prevEntry = liveSyncTxMapRef.current.get(rid);

          if (!prevEntry) {
            liveSyncTxMapRef.current.set(rid, { row, sig: curSig });
            txChanged = true;

            if (
              isCoupleShared &&
              row.visibility !== "private" &&
!(typeof wasLocalAction === "function" && wasLocalAction(rid)) &&
!(typeof wasBroadcastSeen === "function" && wasBroadcastSeen(rid)) &&
              (!row.author_id || String(row.author_id) !== String(currentUser.id))
            ) {
              if (typeof markBroadcastSeen === "function") markBroadcastSeen(rid);
              const partnerName = getPartnerFallbackName(workspace.members, currentUser.id, row.author_name);
              const txLike = {
                id: row.id,
                kind: row.kind || "variable",
                description: row.description || "Lançamento",
                amount: Math.abs(Number(row.amount || 0)),
                category: row.category || "",
                paymentMethod: row.payment_method || row.paymentMethod || "",
                status: row.status || "pending",
                authorName: partnerName
              };
              pushSharedNotif(buildTxNotification(txLike, "create", partnerName));
            }
          } else if (prevEntry.sig !== curSig) {
            const oldStatus = prevEntry.row?.status;
            liveSyncTxMapRef.current.set(rid, { row, sig: curSig });
            txChanged = true;

            if (
              isCoupleShared &&
              row.visibility !== "private" &&
!(typeof wasLocalAction === "function" && wasLocalAction(rid)) &&
!(typeof wasBroadcastSeen === "function" && wasBroadcastSeen(rid))
            ) {
              if (typeof markBroadcastSeen === "function") markBroadcastSeen(rid);
              const partnerName = getPartnerFallbackName(workspace.members, currentUser.id, row.author_name);
              const act = oldStatus !== row.status && row.status === "paid" ? "paid" : "update";
              const txLike = {
                id: row.id,
                kind: row.kind || "variable",
                description: row.description || "Lançamento",
                amount: Math.abs(Number(row.amount || 0)),
                category: row.category || "",
                paymentMethod: row.payment_method || row.paymentMethod || "",
                status: row.status || "pending",
                authorName: partnerName
              };
              pushSharedNotif(buildTxNotification(txLike, act, partnerName));
            }
          }
        });

        for (const [oldId, oldEntry] of liveSyncTxMapRef.current.entries()) {
          if (!nextTxIds.has(oldId)) {
            liveSyncTxMapRef.current.delete(oldId);
            txChanged = true;
            const r = oldEntry.row;
            if (
              isCoupleShared &&
              r &&
              r.visibility !== "private" &&
!(typeof wasLocalAction === "function" && wasLocalAction(oldId)) &&
!(typeof wasBroadcastSeen === "function" && wasBroadcastSeen(oldId))
            ) {
              if (typeof markBroadcastSeen === "function") markBroadcastSeen(oldId);
              const partnerName = getPartnerFallbackName(workspace.members, currentUser.id);
              const origAuthor = r.author_name ? ` feito por ${r.author_name}` : "";
              pushSharedNotif({
                id: `del-${oldId}-${Date.now()}`,
                type: r.kind === "income" ? "income" : "variable",
                title: "Lançamento excluído",
                message: `${partnerName} excluiu o lançamento de ${formatMoney(Math.abs(Number(r.amount || 0)))}${origAuthor} (${r.description || "Lançamento"}).`,
                createdAt: new Date().toISOString()
              });
            }
          }
        }

        const nextPlanIds = new Set();
        let planChanged = false;

        rawPlans.forEach((row) => {
          if (!row?.id) return;
          const rid = String(row.id);
          nextPlanIds.add(rid);
          const curSig = planSig(row);
          const prevEntry = liveSyncPlanMapRef.current.get(rid);

          if (!prevEntry || prevEntry.sig !== curSig) {
            const isNew = !prevEntry;
            liveSyncPlanMapRef.current.set(rid, { row, sig: curSig });
            planChanged = true;

            if (
              isCoupleShared &&
!(typeof wasLocalAction === "function" && wasLocalAction(rid)) &&
!(typeof wasBroadcastSeen === "function" && wasBroadcastSeen(rid)) &&
              (!isNew || !row.author_id || String(row.author_id) !== String(currentUser.id))
            ) {
              if (typeof markBroadcastSeen === "function") markBroadcastSeen(rid);
              const partnerName = getPartnerFallbackName(workspace.members, currentUser.id, row.author_name);
              const planLike = {
                id: row.id,
                type: row.type || row.kind || "goal",
                title: row.title || row.description || "Planejamento",
                target: Number(row.target ?? row.target_amount ?? 0),
                current: Number(row.current ?? row.current_amount ?? 0)
              };
              pushSharedNotif(buildPlanNotification(planLike, isNew ? "create" : "update", partnerName));
            }
          }
        });

        for (const [oldId, oldEntry] of liveSyncPlanMapRef.current.entries()) {
          if (!nextPlanIds.has(oldId)) {
            liveSyncPlanMapRef.current.delete(oldId);
            planChanged = true;
            const p = oldEntry.row;
            if (
              isCoupleShared &&
              p &&
!(typeof wasLocalAction === "function" && wasLocalAction(oldId)) &&
!(typeof wasBroadcastSeen === "function" && wasBroadcastSeen(oldId))
            ) {
              if (typeof markBroadcastSeen === "function") markBroadcastSeen(oldId);
              const partnerName = getPartnerFallbackName(workspace.members, currentUser.id);
              pushSharedNotif({
                id: `delp-${oldId}-${Date.now()}`,
                type: "goal",
                title: "Planejamento excluído",
                message: `${partnerName} excluiu "${p.title || "Meta"}" (${formatMoney(Math.abs(Number(p.target ?? p.target_amount ?? 0)))}).`,
                createdAt: new Date().toISOString()
              });
            }
          }
        }

        if (txChanged && true) {
          setTransactions(rawTxs.map(mapTxFromDb));
        }
        if (planChanged && true) {
          setPlanning(rawPlans.map(mapPlanFromDb));
        }
      } catch {} finally {
        liveSyncBusyRef.current = false;
      }
    }

    pollSharedUpdates();
    const timer = setInterval(pollSharedUpdates, 5000);
    const onVis = () => { if (!document.hidden) pollSharedUpdates(); };
    const onFocus = () => pollSharedUpdates();
    document.addEventListener("visibilitychange", onVis);
    window.addEventListener("focus", onFocus);
    window.addEventListener("online", pollSharedUpdates);

    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", onVis);
      window.removeEventListener("focus", onFocus);
      window.removeEventListener("online", pollSharedUpdates);
    };
  }, [session?.user?.id, workspace?.id, currentUser?.id]);
  const patrimonySeries = useMemo(() => {
    const now = new Date();
    const arr = [];
    let acc = 0;
    for (let i = 11; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const y = d.getFullYear();
      const m = d.getMonth();
      const list = visibleTransactions.filter((tx) => tx.year === y && tx.month === m);
      const income = list.filter((tx) => tx.kind === "income" && tx.status === "Recebido").reduce((a, t) => a + Number(t.amount || 0), 0);
      const expense = list.filter((tx) => tx.kind !== "income" && tx.status === "Pago").reduce((a, t) => a + Number(t.amount || 0), 0);
      const monthBalance = income - expense;
      acc += monthBalance;
      arr.push({
        name: `${MONTHS[m].slice(0, 3)}/${String(y).slice(2)}`,
        Saldo: Number(monthBalance.toFixed(2)),
        Acumulado: Number(acc.toFixed(2))
      });
    }
    return arr;
  }, [visibleTransactions]);

  const yearSummary = useMemo(() => summarizeMonth(visibleTransactions.filter((tx) => tx.year === selectedYear)), [visibleTransactions, selectedYear]);
  const cardLimits = useMemo(() => budgets.__cardLimits || {}, [budgets]);
  const categoryBudgets = useMemo(() => Object.fromEntries(Object.entries(budgets).filter(([k]) => k !== "__cardLimits")), [budgets]);

  const annualSeries = useMemo(() => {
    return MONTHS.map((label, idx) => {
      const s = summarizeMonth(visibleTransactions.filter((tx) => tx.year === selectedYear && tx.month === idx));
      return {
        name: label,
        Ganhos: Number(s.incomePlanned.toFixed(2)),
        Fixas: Number(s.fixedPlanned.toFixed(2)),
        Variáveis: Number(s.variablePlanned.toFixed(2)),
        Balanço: Number(s.balanceProjected.toFixed(2))
      };
    });
  }, [visibleTransactions, selectedYear]);

  const CATEGORY_COLORS = useMemo(() => {
    const base = {
      "Moradia": "#F59E0B",
      "Mercado": "#10B981",
      "Transporte": "#38BDF8",
      "Restaurante": "#F97316",
      "Saúde": "#F43F5E",
      "Lazer": "#8B5CF6",
      "Compras": "#06B6D4",
      "Educação": "#6366F1",
      "Renda": "#10B981",
      "Renda Extra": "#34D399",
      "Pets": "#EC4899",
      "Assinaturas": "#EF4444",
      "Academia / Esportes": "#84CC16",
      "Impostos e Taxas": "#64748B",
      "Seguros": "#3B82F6",
      "Vestuário": "#FB7185",
      "Presentes e Doações": "#A855F7",
      "Manutenção e Reparos": "#EA580C",
      "Viagens": "#06B6D4",
      "Beleza e Cuidados": "#D946EF",
      "Outros": "#94A3B8"
    };
    const withEmoji = {
      "🏠 Moradia": "#F59E0B",
      "🛒 Mercado": "#10B981",
      "🚌 Transporte": "#38BDF8",
      "🍽️ Restaurante": "#F97316",
      "❤️ Saúde": "#F43F5E",
      "🎮 Lazer": "#8B5CF6",
      "🛍️ Compras": "#06B6D4",
      "🎓 Educação": "#6366F1",
      "💵 Renda": "#10B981",
      "💰 Renda Extra": "#34D399",
      "🐾 Pets": "#EC4899",
      "📺 Assinaturas": "#EF4444",
      "🏋️ Academia / Esportes": "#84CC16",
      "📄 Impostos e Taxas": "#64748B",
      "🛡️ Seguros": "#3B82F6",
      "👕 Vestuário": "#FB7185",
      "🎁 Presentes e Doações": "#A855F7",
      "🔧 Manutenção e Reparos": "#EA580C",
      "✈️ Viagens": "#06B6D4",
      "💅 Beleza e Cuidados": "#D946EF",
      "🏷️ Outros": "#94A3B8"
    };
    return { ...base, ...withEmoji };
  }, []);

  const categoryBreakdown = useMemo(() => {
    const map = {};
    const filterKind = reportChartFilter === "fixed" ? "fixed" : reportChartFilter === "variable" ? "variable" : null;
    monthTransactions
      .filter((tx) => {
        if (tx.kind === "income") return false;
        if (filterKind && tx.kind !== filterKind) return false;
        return true;
      })
      .forEach((tx) => {
        const cat = tx.category || "🏷️ Outros";
        map[cat] = (map[cat] || 0) + Number(tx.amount || 0);
      });
    return Object.entries(map)
      .map(([name, value]) => ({ name, value, color: CATEGORY_COLORS[name] || CATEGORY_COLORS[String(name).replace(/^[\p{Emoji_Presentation}\p{Extended_Pictographic}\uFE0F\u200D\s]+/u, "").trim()] || "#94A3B8" }))
      .sort((a, b) => b.value - a.value);
  }, [monthTransactions, reportChartFilter, CATEGORY_COLORS]);

  const coupleSettlement = useMemo(() => {
    const sharedExpenses = monthTransactions.filter((tx) => tx.kind !== "income" && tx.visibility === "shared");
    const membersList = workspace.members.length > 0 ? workspace.members : [currentUser];
    const stats = {};
    membersList.forEach((m) => {
      stats[m.id] = { name: m.name, paid: 0, fairShare: 0, count: 0 };
    });

    sharedExpenses.forEach((tx) => {
      const val = Number(tx.amount || 0);
      if (stats[tx.authorId]) {
        stats[tx.authorId].count += 1;
        if (tx.status === "Pago") stats[tx.authorId].paid += val;
      }
      const authorPct = tx.splitMode === "author_100" ? 1 : tx.splitMode === "custom" ? Number(tx.splitAuthorPct || 50) / 100 : 0.5;
      const others = membersList.filter((m) => m.id !== tx.authorId);
      const otherPct = others.length > 0 ? (1 - authorPct) / others.length : 0;
      if (stats[tx.authorId]) stats[tx.authorId].fairShare += val * authorPct;
      others.forEach((om) => {
        if (stats[om.id]) stats[om.id].fairShare += val * otherPct;
      });
    });

    return Object.values(stats);
  }, [monthTransactions, workspace.members, currentUser]);

  const top5Variables = useMemo(
    () => [...monthTransactions].filter((tx) => tx.kind === "variable").sort((a, b) => Number(b.amount) - Number(a.amount)).slice(0, 5),
    [monthTransactions]
  );

  const globalSearchResults = useMemo(() => {
    const q = String(globalSearch || "").trim().toLowerCase();
    if (!q) return [];
    return transactions
.filter((tx) => {
        const hay = `${tx.description || ""} ${tx.category || ""} ${tx.paymentMethod || ""} ${tx.amount || ""}`.toLowerCase();
        return hay.includes(q);
      })
.sort((a, b) => (b.year * 12 + b.month) - (a.year * 12 + a.month))
.slice(0, 12);
  }, [transactions, globalSearch]);

  const filteredTransactions = useMemo(() => {
    return monthTransactions.filter((tx) => {
      if (kindFilter === "card") {
        const isCardTx = (tx.paymentMethod || "").startsWith("Cartão:") || (tx.paymentMethod || "").includes("Cartão");
        if (!isCardTx) return false;
      } else if (kindFilter === "variable") {
        const isCardTx = (tx.paymentMethod || "").startsWith("Cartão:") || (tx.paymentMethod || "").includes("Cartão");
        if (isCardTx) return false;
        if (tx.kind !== "variable") return false;
      } else if (kindFilter !== "all" && tx.kind !== kindFilter) return false;
      if (isSharedMode && onlyPartnerFilter && tx.authorId !== partnerUser.id) return false;
      if (isSharedMode && visibilityFilter !== "all" && tx.visibility !== visibilityFilter) return false;
      if (searchTerm && !`${tx.description} ${tx.category} ${tx.paymentMethod}`.toLowerCase().includes(searchTerm.toLowerCase())) return false;
      return true;
    });
  }, [monthTransactions, kindFilter, onlyPartnerFilter, visibilityFilter, searchTerm, partnerUser.id, isSharedMode]);

  function resetCardForm() {
    const nowD = new Date();
    setCardForm({
      cardName: "Nubank", bank: "Nubank", cardBank: "Nubank",
      description: "", amount: "", amountMode: "total",
      installments: 1, category: "Compras",
      startMonth: nowD.getMonth(), startYear: nowD.getFullYear(),
      dueDay: String(nowD.getDate())
    });
  }

  function openNewModal(defaultKind = "income") {
    setEditingTx(null);
    setQuickMode("tx");
    resetCardForm();
    setForm({
      kind: defaultKind,
      description: "",
      amount: "",
      status: defaultKind === "income" ? "Recebido" : defaultKind === "fixed" ? "Pendente" : "Pago",
      category: defaultKind === "income" ? (CATEGORIES.find((cat) => String(cat).toLowerCase().includes("renda")) || "💵 Renda") : defaultKind === "fixed" ? (CATEGORIES.find((cat) => String(cat).toLowerCase().includes("moradia")) || "🏠 Moradia") : (CATEGORIES.find((cat) => String(cat).toLowerCase().includes("mercado")) || "🛒 Mercado"),
      paymentMethod: "Pix",
      installmentLabel: "",
      dueDay: String(new Date().getDate()),
      recurrence: "Mensal",
      visibility: isSharedMode ? "shared" : "private",
      splitMode: isSharedMode ? "50_50" : "author_100",
      splitAuthorPct: isSharedMode ? 50 : 100,
      startMonth: new Date().getMonth(),
      startYear: new Date().getFullYear(),
      repeatMonths: defaultKind === "fixed" ? 12 : 1,
      repeatForever: false
    });
    setQuickModalOpen(true);
  }

  function findSeriesMatches(tx) {
    if (!tx) return [];
    const base = tx.year * 12 + tx.month;
    return transactions.filter((x) => x.kind === tx.kind && x.authorId === tx.authorId && x.description.trim().toLowerCase() === tx.description.trim().toLowerCase() && x.year * 12 + x.month >= base);
  }

  async function saveAllBudgets(nextCats, nextCards) {
    const merged = { ...(nextCats || {}), __cardLimits: nextCards || {} };
    setBudgets(merged);
    if (session?.user) {
      try {
        await saveUserProfileAndPrefs(session.user.id, workspace.id, settings, merged);
        // Também atualiza o cache local para não perder ao recarregar offline
        try {
          const cacheKey = `finansync_cloud_cache_${session.user.id}`;
          const cached = localStorage.getItem(cacheKey);
          if (cached) {
            const parsed = JSON.parse(cached);
            parsed.budgets = merged;
            localStorage.setItem(cacheKey, JSON.stringify(parsed));
          }
        } catch {}
      } catch (err) {
        showToast("Erro ao salvar limites: " + (err.message || "tente novamente"));
      }
    }
    showToast("Limites salvos!");
  }

  function handleDownloadBackup() {
    const data = { exportedAt: new Date().toISOString(), workspace, settings, budgets, transactions, planning, closures };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `finansync-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    try {
      const nowIso = new Date().toISOString();
      localStorage.setItem("finansync_last_backup_at", nowIso);
      setLastBackupAt(nowIso);
    } catch {}
    showToast("Backup completo baixado!");
  }

  async function handleImportStatementRows(items) {
    if (!Array.isArray(items) || items.length === 0 || !workspace?.id || !currentUser?.id) return;
    const nowIso = new Date().toISOString();
    const newRows = items.map((item) => ({
      id: uuidv4(),
      kind: item.kind || "variable",
      description: String(item.description || "Lançamento").trim(),
      amount: Math.abs(Number(item.amount || 0)),
      category: item.category || "Outros",
      paymentMethod: item.paymentMethod || "Extrato / Conta",
      dueDay: Math.max(1, Math.min(31, Number(item.dueDay) || 10)),
      month: Number(item.month),
      year: Number(item.year),
      status: item.status || "paid",
      visibility: item.visibility || "shared",
      authorId: currentUser.id,
      authorName: currentUser.name,
      createdAt: nowIso,
      updatedAt: nowIso
    }));
    setTransactions((prev) => [...newRows, ...prev]);
    if (isOnline && session?.user) {
      const { error: impErr } = await supabase
.from("transactions")
.insert(newRows.map((tx) => mapTxToDb(tx, workspace.id, currentUser.id)));
      if (impErr) {
        showToast("Erro ao salvar importação.");
        return;
      }
      showToast(`${newRows.length} lançamento(s) importado(s) com sucesso!`);
    } else {
      let q = syncQueue;
      newRows.forEach((tx) => {
        q = enqueueSyncMutation({ type: "UPSERT_TX", payload: mapTxToDb(tx, workspace.id, currentUser.id) });
      });
      setSyncQueue(q);
      showToast(`${newRows.length} lançamento(s) salvos offline!`);
    }
  }

  function handleRestoreBackup(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async (ev) => {
      try {
        const d = JSON.parse(String(ev.target?.result || "{}"));
        if (Array.isArray(d.transactions) && d.transactions.length > 0) {
          const rows = d.transactions.map((tx) => ({ ...tx, id: uuidv4(), authorId: currentUser.id, authorName: currentUser.name }));
          setTransactions((p) => [...rows, ...p]);
          await supabase.from("transactions").insert(rows.map((tx) => mapTxToDb(tx, workspace.id, currentUser.id)));
        }
        if (Array.isArray(d.planning) && d.planning.length > 0) {
          const pRows = d.planning.map((p) => ({ ...p, id: uuidv4(), authorId: currentUser.id }));
          setPlanning((p) => [...pRows, ...p]);
          await supabase.from("planning_items").insert(pRows.map((p) => mapPlanToDb(p, workspace.id, currentUser.id)));
        }
        showToast("Backup restaurado!");
      } catch {
        showToast("Arquivo de backup inválido.");
      }
    };
    reader.readAsText(file, "UTF-8");
    e.target.value = "";
  }

  function openEditModal(tx) {
    setApplyEditToSeries(false);
    setEditingTx(tx);

    // Detecta se é lançamento de cartão
    const isCard = (tx.paymentMethod || "").startsWith("Cartão:");
    if (isCard) {
      const bankName = (tx.paymentMethod || "").replace("Cartão: ", "").trim();
      const instLabel = String(tx.installmentLabel || "");
      const instMatch = instLabel.match(/^(\d+)\/(\d+)$/);
      const totalInst = instMatch ? Number(instMatch[2]) : 1;
      setCardForm((prev) => ({
        ...prev,
        cardName: bankName || prev.cardName || "Nubank",
        bank: bankName,
        description: tx.description || "",
        amount: String(tx.amount || ""),
        amountMode: "installment",
        installments: totalInst,
        category: tx.category || "Compras",
        startMonth: tx.month,
        startYear: tx.year,
        dueDay: String(tx.dueDay || 10)
      }));
      setQuickMode("card");
      setQuickModalOpen(true);
      return;
    }

    setQuickMode("tx");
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
      splitAuthorPct: tx.splitAuthorPct ?? 50,
      startMonth: tx.month,
      startYear: tx.year,
      repeatMonths: 1,
      repeatForever: false
    });
    setQuickModalOpen(true);
  }

  async function handleSaveTransaction(e) {
    if (form?.visibility !== "private" && Number(String(form?.amount || 0).replace(",", ".")) > 0) {
      const __amt = Math.abs(Number(String(form.amount).replace(",", ".")));
      const __who = currentUser?.name || "Parceiro(a)";
      const __act = editingTx ? "atualizou" : "cadastrou";
      if (editingTx?.id) markLocalAction(editingTx.id);
      notifyPartnerAction({
        type: form.kind === "income" ? "income" : form.kind === "fixed" ? "fixed" : "variable",
        title: editingTx ? "Lançamento atualizado" : (form.kind === "income" ? "Novo ganho" : form.kind === "fixed" ? "Nova despesa fixa" : "Nova despesa variável"),
        message: `${__who} ${__act} ${formatMoney(__amt)} (${form.description || "Lançamento"}).`,
        targetId: editingTx?.id || `tx-${Date.now()}`
      });
    }
    e.preventDefault();
    const numericAmount = parseFloat(String(form.amount).replace(",", ".")) || 0;
    if (!form.description.trim() || numericAmount <= 0) {
      showToast("Preencha descrição e valor válido.");
      return;
    }

    const nowIso = new Date().toISOString();

    if (editingTx) {
      const targets = applyEditToSeries ? findSeriesMatches(editingTx) : [editingTx];
      const ids = targets.map((x) => x.id);
      const updatedMap = {};
      targets.forEach((orig) => {
        const isOrig = orig.id === editingTx.id;
        updatedMap[orig.id] = {
...orig,
          kind: isOrig ? form.kind : orig.kind,
          description: form.description.trim(),
          amount: numericAmount,
          category: form.category,
          paymentMethod: form.paymentMethod,
          dueDay: Number(form.dueDay) || 10,
          visibility: form.visibility,
          year: isOrig ? Number(form.startYear) : orig.year,
          month: isOrig ? Number(form.startMonth) : orig.month,
          status: isOrig ? form.status : orig.status,
          updatedAt: nowIso
        };
      });
      setTransactions((prev) => prev.map((item) => updatedMap[item.id] || item));
      if (isOnline) {
        await Promise.all(Object.values(updatedMap).map((u) => supabase.from("transactions").update(mapTxToDb(u, workspace.id, currentUser.id)).eq("id", u.id)));
        showToast(ids.length > 1 ? `${ids.length} meses atualizados!` : "Atualizado!");
      } else {
        let q = syncQueue;
        Object.values(updatedMap).forEach((u) => {
          q = enqueueSyncMutation({ type: "UPSERT_TX", payload: mapTxToDb(u, workspace.id, currentUser.id) });
        });
        setSyncQueue(q);
        showToast("Salvo offline. Sincronizará ao reconectar.");
      }
    } else {
      const count = form.repeatForever ? 24 : Math.max(1, Math.min(360, Number(form.repeatMonths) || 1));
      const baseMonth = Number(form.startMonth);
      const baseYear = Number(form.startYear);
      const createdList = [];

      for (let i = 0; i < count; i++) {
        const totalMonths = baseYear * 12 + baseMonth + i;
        const targetYear = Math.floor(totalMonths / 12);
        const targetMonth = totalMonths % 12;

        // Meses futuros entram automaticamente como Pendente (despesas) ou Previsto (ganhos)
        const monthStatus =
          i === 0
            ? form.status
            : form.kind === "income"
              ? "Previsto"
              : "Pendente";

        const autoInstallment =
          count > 1 && form.kind === "variable" && !form.installmentLabel
            ? `${i + 1}/${count}`
            : form.installmentLabel;

        createdList.push({
          id: uuidv4(),
          year: targetYear,
          month: targetMonth,
          kind: form.kind,
          description: form.description.trim(),
          amount: numericAmount,
          status: monthStatus,
          category: form.category,
          paymentMethod: form.paymentMethod,
          installmentLabel: autoInstallment,
          dueDay: Number(form.dueDay) || 10,
          recurrence: form.repeatForever ? "Sempre" : (count > 1 ? "Mensal" : form.recurrence),
          visibility: form.visibility,
          splitMode: form.splitMode,
          splitAuthorPct: form.splitAuthorPct,
          authorId: currentUser.id,
          authorName: currentUser.name,
          createdAt: nowIso,
          updatedAt: nowIso,
          history: [{ at: nowIso, by: currentUser.name, action: "Criado", detail: `${monthStatus}${count > 1 ? ` (${i + 1}/${count} meses)` : ""}` }]
        });
      }

      setTransactions((prev) => [...createdList, ...prev]);
      const dbRows = createdList.map((tx) => mapTxToDb(tx, workspace.id, currentUser.id));

      if (isOnline) {
        const { error } = await supabase.from("transactions").insert(dbRows);
        if (error) showToast("Erro ao salvar: " + error.message);
        else showToast(count > 1 ? `${count} meses salvos!` : "Salvo!");
      } else {
        let q = syncQueue;
        dbRows.forEach((row) => { q = enqueueSyncMutation({ type: "UPSERT_TX", payload: row }); });
        setSyncQueue(q);
        showToast("Sem internet — salvo na fila para enviar.");
      }

      setSelectedMonth(baseMonth);
      setSelectedYear(baseYear);
    }
    setQuickModalOpen(false);
  }

  async function toggleTransactionPaid(tx) {
    if (tx?.id) markLocalAction(tx.id);
    if (tx && tx.visibility !== "private") {
      const nextPaid = tx.status !== "paid";
      const who = currentUser?.name || "Parceiro(a)";
      const statusTxt = tx.kind === "income" ? (nextPaid ? "confirmou recebimento de" : "marcou como pendente") : (nextPaid ? "marcou como pago" : "marcou como pendente");
      notifyPartnerAction({
        type: tx.kind === "income" ? "income" : "variable",
        title: nextPaid ? "Pagamento confirmado" : "Status alterado",
        message: `${who} ${statusTxt} ${formatMoney(Math.abs(Number(tx.amount || 0)))} (${tx.description}).`,
        targetId: tx.id
      });
    }
    const nowIso = new Date().toISOString();
    const nextStatus = tx.kind === "income" ? (tx.status === "Recebido" ? "Previsto" : "Recebido") : (tx.status === "Pago" ? "Pendente" : "Pago");
    const updated = {
...tx,
      status: nextStatus,
      updatedAt: nowIso,
      history: [...(tx.history || []), { at: nowIso, by: currentUser.name, action: nextStatus, detail: `Status alterado para ${nextStatus}` }]
    };
    setTransactions((prev) => prev.map((item) => (item.id === tx.id ? updated : item)));
    const dbRow = mapTxToDb(updated, workspace.id, currentUser.id);
    if (isOnline) {
      await supabase.from("transactions").update({ status: nextStatus, history: updated.history, updated_at: nowIso }).eq("id", tx.id);
    } else {
      setSyncQueue(enqueueSyncMutation({ type: "UPSERT_TX", payload: dbRow }));
    }
  }

  async function executeDeleteIds(ids) {
    const __toDelete = (Array.isArray(ids) ? ids : []).map((id) => transactions.find((x) => x.id === id)).filter(Boolean);
    __toDelete.forEach((tx) => {
      markLocalAction(tx.id);
      if (tx.visibility !== "private") {
        const who = currentUser?.name || "Parceiro(a)";
        const origAuthor = tx.authorName ? ` feito por ${tx.authorName}` : "";
        notifyPartnerAction({
          type: tx.kind === "income" ? "income" : "variable",
          title: "Lançamento excluído",
          message: `${who} excluiu o lançamento de ${formatMoney(Math.abs(Number(tx.amount || 0)))}${origAuthor} (${tx.description}).`,
          targetId: tx.id
        });
      }
    });
    setTransactions((prev) => prev.filter((item) => !ids.includes(item.id)));
    if (isOnline) await supabase.from("transactions").delete().in("id", ids);
    else {
      let q = syncQueue;
      ids.forEach((id) => { q = enqueueSyncMutation({ type: "DELETE_TX", payload: { id } }); });
      setSyncQueue(q);
    }
    showToast(ids.length > 1 ? `${ids.length} lançamentos excluídos!` : "Lançamento excluído.");
  }
  function deleteTransaction(tx) {
    const matches = findSeriesMatches(tx);
    if (matches.length > 1) setDeleteTarget(tx);
    else setDeleteConfirmTx(tx);
  }

  async function handleAddPlanItem(e) {
    if (planForm?.title && Number(String(planForm?.target || 0).replace(",", ".")) > 0) {
      const __tLabel = planForm.type === "debt" ? "dívida" : planForm.type === "piggy" ? "cofrinho" : "meta";
      notifyPartnerAction({
        type: planForm.type || "goal",
        title: `Novo ${__tLabel}`,
        message: `${currentUser?.name || "Parceiro(a)"} criou ${__tLabel} "${planForm.title}" (${formatMoney(Number(String(planForm.target).replace(",", ".")))}).`,
        targetId: `plan-${Date.now()}`
      });
    }
    e.preventDefault();
    const target = parseFloat(planForm.target) || 0;
    const current = parseFloat(planForm.current) || 0;
    if (!planForm.title.trim() || target <= 0) return;

    const item = { id: uuidv4(), kind: planForm.kind, title: planForm.title.trim(), target, current, dueDate: planForm.dueDate, authorId: currentUser.id };
    setPlanning((prev) => [item, ...prev]);
    setPlanForm({ ...planForm, title: "", target: "", current: "" });
    await supabase.from("planning_items").insert(mapPlanToDb(item, workspace.id, currentUser.id));
    if (target > 0 && current >= target) { setFireworksKey((k) => k + 1); }
    showToast("Salvo no Planejamento!");
  }

  async function handleAllocateSurplus(itemId, amountToAdd) {
    if (amountToAdd <= 0) {
      showToast("Não há saldo positivo realizado neste mês para aportar.");
      return;
    }
    const targetItem = planning.find((p) => p.id === itemId);
    if (!targetItem) return;
    const nextCurrent = Number(targetItem.current || 0) + amountToAdd;
    setPlanning((prev) => prev.map((p) => (p.id === itemId ? { ...p, current: nextCurrent } : p)));
    await supabase.from("planning_items").update({ current: nextCurrent }).eq("id", itemId);
    showToast(`Aporte de ${formatMoney(amountToAdd)} salvo em ${targetItem.title}!`);
  }

  async function handleDeletePlanItem(id) {
    markLocalAction(id);
    const __p = planning.find((x) => x.id === id);
    if (__p) {
      notifyPartnerAction({
        type: "goal",
        title: "Planejamento excluído",
        message: `${currentUser?.name || "Parceiro(a)"} excluiu "${__p.title}" (${formatMoney(Math.abs(Number(__p.target || 0)))}).`,
        targetId: id
      });
    }
    setPlanning((prev) => prev.filter((p) => p.id !== id));
    await supabase.from("planning_items").delete().eq("id", id);
    showToast("Item removido.");
  }

  async function handleCloseMonth() {
    const closure = { id: uuidv4(), year: selectedYear, month: selectedMonth, closedAt: new Date().toISOString(), closedBy: currentUser.name, summary: monthSummary };
    setClosures((prev) => {
      const idx = prev.findIndex((c) => c.year === selectedYear && c.month === selectedMonth);
      return idx >= 0 ? prev.map((c, i) => (i === idx ? closure : c)) : [closure, ...prev];
    });
    await supabase.from("monthly_closures").upsert(
      { workspace_id: workspace.id, year: selectedYear, month: selectedMonth, closed_by: currentUser.name, summary: monthSummary },
      { onConflict: "workspace_id,year,month" }
    );
    showToast(`Fechamento de ${MONTHS[selectedMonth]}/${selectedYear} salvo!`);
  }

  async function handleImportCSV(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async (ev) => {
      const rawImported = parseCSVImport(String(ev.target?.result || ""), selectedYear, selectedMonth, currentUser);
      const imported = rawImported.map((tx) => ({ ...tx, id: uuidv4() }));
      if (imported.length === 0) {
        showToast("Nenhuma linha válida encontrada no CSV.");
        return;
      }
      setTransactions((prev) => [...imported, ...prev]);
      await supabase.from("transactions").insert(imported.map((tx) => mapTxToDb(tx, workspace.id, currentUser.id)));
      showToast(`${imported.length} lançamento(s) importado(s)!`);
    };
    reader.readAsText(file, "UTF-8");
    e.target.value = "";
  }

  async function seedExampleToCloud() {
    const nowIso = new Date().toISOString();
    const samples = [
      { id: uuidv4(), year: selectedYear, month: selectedMonth, kind: "income", description: "Salário", amount: 5500, status: "Recebido", category: "Renda", paymentMethod: "Pix", dueDay: 5, recurrence: "Mensal", visibility: "shared", splitMode: "50_50", splitAuthorPct: 50, authorId: currentUser.id, authorName: currentUser.name, history: [{ at: nowIso, by: currentUser.name, action: "Criado", detail: "Exemplo" }] },
      { id: uuidv4(), year: selectedYear, month: selectedMonth, kind: "fixed", description: "Aluguel / Moradia", amount: 1800, status: "Pago", category: "Moradia", paymentMethod: "Pix", dueDay: 10, recurrence: "Mensal", visibility: "shared", splitMode: "50_50", splitAuthorPct: 50, authorId: currentUser.id, authorName: currentUser.name, history: [{ at: nowIso, by: currentUser.name, action: "Pago", detail: "Exemplo" }] },
      { id: uuidv4(), year: selectedYear, month: selectedMonth, kind: "fixed", description: "Energia & Internet", amount: 340, status: "Pendente", category: "Moradia", paymentMethod: "Débito", dueDay: Math.min(28, new Date().getDate() + 2), recurrence: "Mensal", visibility: "shared", splitMode: "50_50", splitAuthorPct: 50, authorId: currentUser.id, authorName: currentUser.name, history: [{ at: nowIso, by: currentUser.name, action: "Criado", detail: "Exemplo" }] },
      { id: uuidv4(), year: selectedYear, month: selectedMonth, kind: "variable", description: "Supermercado", amount: 950, status: "Pago", category: "Mercado", paymentMethod: "Crédito", dueDay: 12, recurrence: "Única", visibility: "shared", splitMode: "50_50", splitAuthorPct: 50, authorId: currentUser.id, authorName: currentUser.name, history: [{ at: nowIso, by: currentUser.name, action: "Criado", detail: "Exemplo" }] }
    ];
    setTransactions((prev) => [...samples, ...prev]);
    const { error } = await supabase.from("transactions").insert(samples.map((tx) => mapTxToDb(tx, workspace.id, currentUser.id)));
    if (error) showToast("Erro: " + error.message);
    else showToast("Dados de exemplo salvos na sua conta!");
  }

  async function confirmClearAllCloudData() {
    const { error } = await supabase.from("transactions").delete().eq("workspace_id", workspace.id);
    if (error) {
      showToast("Erro ao zerar: " + error.message);
    } else {
      setTransactions([]);
      showToast("Todos os lançamentos foram zerados.");
    }
    setConfirmClearOpen(false);
    setSettingsOpen(false);
  }

  async function handleJoinPartner(e) {
    e.preventDefault();
    if (!joinCodeInput.trim()) return;
    try {
      const { data, error } = await supabase.rpc("request_workspace_join", {
        p_code: joinCodeInput.trim(),
        p_display_name: currentUser.name
      });
      if (error) throw error;
      setJoinCodeInput("");
      setOutgoingJoinReq({
        id: data?.request_id,
        target_workspace_id: data?.target_workspace_id,
        status: "pending"
      });
      showToast("Pedido enviado! Aguardando a outra pessoa aceitar.");
      // Notifica a outra pessoa via Push mesmo se o app estiver fechado
      if (data?.target_workspace_id) {
        supabase.functions.invoke("send-push", {
          body: {
            action: "notify",
            workspace_id: data.target_workspace_id,
            actor_id: currentUser.id,
            title: "Pedido de Conexão (Casal)",
            message: `${currentUser.name} quer conectar a conta com a sua no FinanSync.`
          }
        }).catch(() => {});
      }
    } catch (err) {
      showToast(err.message || "Código não encontrado.");
    }
  }

  async function handleRespondJoinRequest(accept) {
    if (!incomingJoinReq?.id || respondingJoin) return;
    setRespondingJoin(true);
    try {
      const reqSnapshot = incomingJoinReq;
      const { error } = await supabase.rpc("respond_workspace_join", {
        p_request_id: reqSnapshot.id,
        p_accept: Boolean(accept)
      });
      if (error) throw error;
      setIncomingJoinReq(null);
      if (accept) {
        await syncFromCloud(session.user);
        showToast(`${reqSnapshot.requester_name} conectado(a)! Modo Casal ativo.`);
        supabase.functions.invoke("send-push", {
          body: {
            action: "notify_user",
            user_id: reqSnapshot.requester_id,
            title: "Conexão aceita!",
            message: `${currentUser.name} aceitou seu pedido! Vocês já estão no Modo Casal.`
          }
        }).catch(() => {});
      } else {
        showToast("Solicitação recusada.");
      }
    } catch (err) {
      showToast(err.message || "Erro ao responder solicitação.");
    } finally {
      setRespondingJoin(false);
    }
  }

  async function handleUpdateCardPurchase(e, txToUpdate) {
    e.preventDefault();
    if (!txToUpdate) return;
    const rawVal = parseFloat(String(cardForm.amount).replace(",", ".")) || 0;
    if (!cardForm.description.trim() || rawVal <= 0) {
      showToast("Preencha a descrição e um valor válido.");
      return;
    }
    const nowIso = new Date().toISOString();
    const bankName = (cardForm.cardName || cardForm.bank || cardForm.cardBank || "Nubank").trim();
    const updated = {
      ...txToUpdate,
      description: cardForm.description.trim(),
      amount: rawVal,
      category: cardForm.category,
      paymentMethod: `Cartão: ${bankName}`,
      dueDay: Math.max(1, Math.min(31, Number(cardForm?.dueDay) || 10)) || 10,
      year: Number(cardForm.startYear) || txToUpdate.year,
      month: Number(cardForm.startMonth) !== undefined ? Number(cardForm.startMonth) : txToUpdate.month,
      updatedAt: nowIso
    };
    setTransactions((prev) => prev.map((item) => (item.id === txToUpdate.id ? updated : item)));
    if (isOnline) {
      await supabase.from("transactions").update(mapTxToDb(updated, workspace.id, currentUser.id)).eq("id", txToUpdate.id);
      showToast("Lançamento do cartão atualizado!");
    } else {
      setSyncQueue(enqueueSyncMutation({ type: "UPSERT_TX", payload: mapTxToDb(updated, workspace.id, currentUser.id) }));
      showToast("Salvo offline. Sincronizará ao reconectar.");
    }
    resetCardForm();
  }

  async function handleSaveCardPurchase(e) {
    const __cardBank = cardForm?.bank || cardForm?.card || "Cartão";
    const __cardAmt = Number(String(cardForm?.amount || 0).replace(",", ".")) || 0;
    const __cardDesc = String(cardForm?.description || "Compra no cartão").trim();
    if (__cardAmt > 0) {
      notifyPartnerAction({
        type: "card",
        title: `Compra no cartão ${__cardBank}`,
        message: `${currentUser?.name || "Parceiro(a)"} lançou ${formatMoney(__cardAmt)} no cartão ${__cardBank} (${__cardDesc}).`,
        targetId: `card-${Date.now()}`
      });
    }
    e.preventDefault();
    const rawVal = parseFloat(String(cardForm.amount).replace(",", ".")) || 0;
    const count = Math.max(1, Math.min(24, Number(cardForm.installments) || 1));
    if (!cardForm.description.trim() || rawVal <= 0) {
      showToast("Preencha a descrição e um valor válido.");
      return;
    }
    const perInstallment = cardForm.amountMode === "total" ? Number((rawVal / count).toFixed(2)) : rawVal;
    const nowIso = new Date().toISOString();
    const baseMonth = Number(cardForm.startMonth);
    const baseYear = Number(cardForm.startYear);
    const createdList = [];

    for (let i = 0; i < count; i++) {
      const totalM = baseYear * 12 + baseMonth + i;
      createdList.push({
        id: uuidv4(),
        year: Math.floor(totalM / 12),
        month: totalM % 12,
        kind: "variable",
        description: cardForm.description.trim(),
        amount: perInstallment,
        status: "Pendente",
        category: cardForm.category,
        paymentMethod: `Cartão: ${cardForm.cardName || cardForm.bank || cardForm.cardBank || "Nubank"}`,
        installmentLabel: count > 1 ? `${i + 1}/${count}` : "À vista",
        dueDay: Math.max(1, Math.min(31, Number(cardForm?.dueDay) || 10)) || 10,
        recurrence: count > 1 ? "Parcelado" : "Única",
        visibility: isSharedMode ? "shared" : "private",
        splitMode: isSharedMode ? "50_50" : "author_100",
        splitAuthorPct: isSharedMode ? 50 : 100,
        authorId: currentUser.id,
        authorName: currentUser.name,
        createdAt: nowIso,
        updatedAt: nowIso,
        history: [{ at: nowIso, by: currentUser.name, action: "Criado", detail: `Cartão ${cardForm.cardName} (${i + 1}/${count})` }]
      });
    }

    setTransactions((prev) => [...createdList, ...prev]);
    const dbRows = createdList.map((tx) => mapTxToDb(tx, workspace.id, currentUser.id));
    if (isOnline) {
      const { error } = await supabase.from("transactions").insert(dbRows);
      if (error) showToast("Erro ao salvar: " + error.message);
      else showToast(count > 1 ? `${count}x no ${cardForm.cardName} salvas!` : `Compra no ${cardForm.cardName} salva!`);
    } else {
      let q = syncQueue;
      dbRows.forEach((r) => { q = enqueueSyncMutation({ type: "UPSERT_TX", payload: r }); });
      setSyncQueue(q);
      showToast("Sem internet — salvo na fila.");
    }
    resetCardForm();
    setSelectedMonth(baseMonth);
    setSelectedYear(baseYear);
  }

  async function handlePayCardInvoice(cardLabel) {
    notifyPartnerAction({
      type: "card",
      title: `Fatura ${cardLabel} paga`,
      message: `${currentUser?.name || "Parceiro(a)"} marcou a fatura do cartão ${cardLabel} como paga.`,
      targetId: `inv-${cardLabel}-${Date.now()}`
    });
    const targets = cardTransactions.filter((tx) => (tx.paymentMethod || "").replace("Cartão: ", "") === cardLabel && tx.status !== "Pago");
    if (targets.length === 0) return;
    const nowIso = new Date().toISOString();
    const ids = targets.map((tx) => tx.id);
    setTransactions((prev) => prev.map((tx) => (ids.includes(tx.id) ? { ...tx, status: "Pago", updatedAt: nowIso } : tx)));
    if (isOnline) {
      await supabase.from("transactions").update({ status: "Pago", updated_at: nowIso }).in("id", ids);
    }
    showToast(`Fatura ${cardLabel} (${targets.length} item(ns)) marcada como Paga!`);
  }

  
  function goToTransaction(tx) {
    if (!tx) return;
    setSelectedYear(Number(tx.year));
    setSelectedMonth(Number(tx.month));
    setActiveTab("transactions");
    setGlobalSearchOpen(false);
    setGlobalSearch("");
    setHighlightTxId(tx.id);
    setTimeout(() => setHighlightTxId(null), 3000);
  }

  function applyPeriodShortcut(kind) {
    setActivePeriodShortcut(kind);
    const today = new Date();
    if (kind === "thisMonth") {
      setSelectedYear(today.getFullYear());
      setSelectedMonth(today.getMonth());
    } else if (kind === "lastMonth") {
      const pm = today.getMonth() === 0 ? 11 : today.getMonth() - 1;
      const py = today.getMonth() === 0 ? today.getFullYear() - 1 : today.getFullYear();
      setSelectedYear(py);
      setSelectedMonth(pm);
    } else if (kind === "thisYear") {
      setSelectedYear(today.getFullYear());
    }
    showToast(kind === "thisMonth" ? "Período: este mês" : kind === "lastMonth" ? "Período: mês passado" : "Período: este ano");
  }

  const budgetAlertStatus = useMemo(() => {
    const map = {};
    const cats = categoryBudgets || {};
    const spent = {};
    monthTransactions
.filter((tx) => tx.kind !== "income")
.forEach((tx) => {
        const cat = tx.category || "Outros";
        spent[cat] = (spent[cat] || 0) + Math.abs(Number(tx.amount || 0));
      });
    Object.entries(cats).forEach(([cat, limit]) => {
      const lim = Number(limit) || 0;
      if (lim <= 0) return;
      const used = spent[cat] || 0;
      const pct = (used / lim) * 100;
      if (pct >= 80) {
        map[cat] = { cat, used, limit: lim, pct, level: pct >= 100 ? "over" : "warn" };
      }
    });
    return map;
  }, [categoryBudgets, monthTransactions]);

  const budgetAlertsList = useMemo(() => Object.values(budgetAlertStatus).sort((a, b) => b.pct - a.pct), [budgetAlertStatus]);

  function checkBudgetAlerts() {
    if (!session?.user?.id || !workspace?.id) return;
    const alertDays = "3";
    Object.values(budgetAlertStatus).forEach((b) => {
      const key = `finansync_budget_alert_${session.user.id}_${selectedYear}_${selectedMonth}_${b.cat}_${b.level}`;
      try {
        if (localStorage.getItem(key) === "1") return;
        localStorage.setItem(key, "1");
      } catch {}
      const msg = b.level === "over"
        ? `${b.cat}: limite estourado! ${formatMoney(b.used)} de ${formatMoney(b.limit)} (${b.pct.toFixed(0)}%)`
        : `${b.cat}: você já usou ${b.pct.toFixed(0)}% do limite (${formatMoney(b.used)} de ${formatMoney(b.limit)})`;
      showToast(msg);
      if (typeof triggerSystemNotification === "function") {
        triggerSystemNotification(b.level === "over" ? "Orçamento estourado" : "Aviso de orçamento", msg);
      }
      if (b.level === "over") {
        pushSharedNotif({
          id: `bud-${b.cat}-${selectedYear}-${selectedMonth}-${Date.now()}`,
          type: "debt",
          title: "Orçamento estourado",
          message: msg
        });
      }
    });
  }

  function extendForeverSeries() {
    if (!session?.user?.id || !workspace?.id || !isOnline) return;
    const nowY = new Date().getFullYear();
    const nowM = new Date().getMonth();
    const forever = transactions.filter((tx) => tx.recurrence === "Sempre");
    if (forever.length === 0) return;
    const groups = {};
    forever.forEach((tx) => {
      const key = `${tx.kind}|${tx.description}|${tx.amount}|${tx.category}|${tx.authorId}`;
      if (!groups[key]) groups[key] = [];
      groups[key].push(tx);
    });
    Object.values(groups).forEach((list) => {
      const maxBase = Math.max(...list.map((t) => t.year * 12 + t.month));
      const curBase = nowY * 12 + nowM;
      if (maxBase - curBase >= 2) return;
      const last = list.reduce((a, b) => (a.year * 12 + a.month > b.year * 12 + b.month ? a : b));
      const created = [];
      for (let i = 1; i <= 24; i++) {
        const total = maxBase + i;
        const y = Math.floor(total / 12);
        const m = total % 12;
        const nowIso = new Date().toISOString();
        created.push({
...last,
          id: uuidv4(),
          year: y,
          month: m,
          status: last.kind === "income" ? "Previsto" : "Pendente",
          createdAt: nowIso,
          updatedAt: nowIso,
          history: [{ at: nowIso, by: currentUser.name, action: "Criado", detail: "Extensão automática (Sempre)" }]
        });
      }
      setTransactions((prev) => [...created, ...prev]);
      supabase.from("transactions").insert(created.map((tx) => mapTxToDb(tx, workspace.id, currentUser.id))).catch(() => {});
    });
  }

  useEffect(() => {
    extendForeverSeries();
  }, [transactions.length, session?.user?.id, isOnline]);

  useEffect(() => {
    checkBudgetAlerts();
  }, [budgetAlertsList.length, selectedMonth, selectedYear, session?.user?.id]);

  function handleExportPdf() {
    try {
      window.print();
    } catch {
      showToast("Não foi possível abrir a impressão.");
    }
  }

  function handleExportCsv() {
    try {
      const rows = visibleTransactions.filter((tx) => tx.year === selectedYear);
      exportTransactionsToCSV(rows, selectedYear);
      showToast("CSV exportado!");
    } catch (err) {
      showToast("Erro ao exportar CSV: " + (err.message || "tente novamente."));
    }
  }

const unpaidPrevMonth = useMemo(() => {
    const pm = selectedMonth === 0 ? 11 : selectedMonth - 1;
    const py = selectedMonth === 0 ? selectedYear - 1 : selectedYear;
    return visibleTransactions.filter((tx) => tx.year === py && tx.month === pm && tx.kind !== "income" && (tx.status === "Pendente" || tx.status === "Atrasado"));
  }, [visibleTransactions, selectedMonth, selectedYear]);

  useEffect(() => {
    if (!session?.user?.id || unpaidPrevMonth.length === 0) return;
    const pm = selectedMonth === 0 ? 11 : selectedMonth - 1;
    const key = `finansync_unpaid_prev_${session.user.id}_${selectedYear}_${selectedMonth}`;
    try {
      if (localStorage.getItem(key) === "1") return;
      localStorage.setItem(key, "1");
    } catch {}
    showToast(`Você tem ${unpaidPrevMonth.length} conta(s) não paga(s) de ${MONTHS[pm]}.`);
  }, [unpaidPrevMonth.length, selectedMonth, selectedYear, session?.user?.id]);

  const topGoals = useMemo(() => {
    return [...planning]
      .map((item) => {
        const cur = Number(item.current || 0);
        const tgt = Math.max(1, Number(item.target || 1));
        return { ...item, pct: Math.min(100, (cur / tgt) * 100) };
      })
      .sort((a, b) => b.pct - a.pct)
      .slice(0, 2);
  }, [planning]);

  const totalAlertsCount = upcomingBills.length + activities.length;

  const navItems = useMemo(() => {
    const base = [
      { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
      { id: "transactions", label: "Lançamentos", icon: Receipt },
      { id: "cards", label: "Cartões", icon: CreditCard },
      { id: "planning", label: "Planejamento", icon: PiggyBank },
      { id: "reports", label: "Relatórios", icon: FileBarChart2 }
    ];
    if (isSharedMode) base.splice(2, 0, { id: "shared", label: "Casal", icon: Users, badge: activities.length });
    return base;
  }, [isSharedMode, activities.length]);

  function switchTab(nextId) {
    const curIdx = navItems.findIndex((i) => i.id === activeTab);
    const nextIdx = navItems.findIndex((i) => i.id === nextId);
    setTabDir(nextIdx >= curIdx ? "right" : "left");
    setActiveTab(nextId);
  }

  const incomeDelta = computePctDelta(monthSummary.incomePlanned, prevMonthInfo.summary.incomePlanned);
  const expenseDelta = computePctDelta(monthSummary.totalExpensesRealized, prevMonthInfo.summary.totalExpensesRealized);
  const balanceDelta = computePctDelta(monthSummary.balanceProjected, prevMonthInfo.summary.balanceProjected);

  if (authLoading) {
    return (
      <div className={`relative min-h-screen flex items-center justify-center ${t.page}`}>
        <LoginAnimatedBackground />
        <ForgotPasswordModal
          open={forgotOpen}
          step={forgotStep}
          setStep={setForgotStep}
          initialEmail={typeof authEmail !== "undefined" ? authEmail : ""}
          supabase={supabase}
          onClose={() => { setForgotOpen(false); setForgotStep("email"); }}
          onSuccess={(msg) => { setForgotOpen(false); setForgotStep("email"); setLoginFailCount(0); showToast?.(msg); }}
        />
      <FinancialMarketBackground />
        <Loader2 className="w-7 h-7 animate-spin text-emerald-500" />
      </div>
    );
  }

  if (!session) {
    return (
      <div className={`overflow-hidden relative min-h-screen flex items-center justify-center p-4 ${t.page}`}>
        <LoginAnimatedBackground />
        <ForgotPasswordModal
          open={forgotOpen}
          step={forgotStep}
          setStep={setForgotStep}
          initialEmail={typeof authEmail !== "undefined" ? authEmail : ""}
          supabase={supabase}
          onClose={() => { setForgotOpen(false); setForgotStep("email"); }}
          onSuccess={(msg) => { setForgotOpen(false); setForgotStep("email"); setLoginFailCount(0); showToast?.(msg); }}
        />
        <div className={`relative z-10 w-full max-w-md border rounded-3xl p-6 sm:p-8 space-y-6 ${t.card}`}>
          <div className="text-center space-y-2">
            
            <img
                src={`${import.meta.env.BASE_URL}logo-finansync.png`}
                alt="FinanSync"
                className="w-16 h-16 rounded-2xl mx-auto mb-3 object-cover border border-emerald-500/40 shadow-lg shadow-emerald-500/25"
                onError={(e) => { e.currentTarget.style.display = "none"; }}
              />
              <h1 className="text-xl font-bold">FinanSync</h1>
            <p className={`text-xs ${t.muted}`}>Entre com sua conta para acessar seus dados de qualquer aparelho</p>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button type="button" onClick={() => { setAuthMode("login"); setAuthError(""); setAuthConfirmPassword(""); }} className={`py-2 rounded-xl text-xs font-semibold border transition ${authMode === "login" ? t.pillActive : t.pillInactive}`}>Entrar</button>
            <button type="button" onClick={() => { setAuthMode("signup"); setAuthError(""); setAuthConfirmPassword(""); }} className={`py-2 rounded-xl text-xs font-semibold border transition ${authMode === "signup" ? t.pillActive : t.pillInactive}`}>Criar Conta</button>
          </div>

          <form onSubmit={handleAuthSubmit} className="space-y-3">
            {authMode === "signup" && (
              <div>
                <label className={`text-[11px] ${t.muted}`}>Seu Nome</label>
                <input type="text" placeholder="Ex.: Iderval" value={authName} onChange={(e) => setAuthName(e.target.value)} className={`w-full mt-1 border rounded-xl px-3 py-2.5 text-xs ${t.input}`} required />
              </div>
            )}
            <div>
              <label className={`text-[11px] ${t.muted}`}>E-mail</label>
              <input type="email" placeholder="seuemail@exemplo.com" value={authEmail} onChange={(e) => setAuthEmail(e.target.value)} className={`w-full mt-1 border rounded-xl px-3 py-2.5 text-xs ${t.input}`} required />
            </div>
            <div>
              <label className={`text-[11px] ${t.muted}`}>{authMode === "login" ? "Senha" : "Senha (mín. 8 caracteres, 1 maiúscula e 1 especial)"}</label>
              <div className="relative">
                <input type={showAuthPass ? "text" : "password"} placeholder="••••••" value={authPassword} onChange={(e) => setAuthPassword(e.target.value)} className={`pr-10 w-full mt-1 border rounded-xl px-3 py-2.5 text-xs ${t.input}`} required />
                <button
                  type="button"
                  onClick={() => setShowAuthPass((p) => !p)}
                  aria-label={showAuthPass ? "Ocultar senha" : "Ver senha"}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-emerald-400 cursor-pointer bg-transparent border-0 p-1"
                >
                  {showAuthPass ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>
            {authMode === "signup" && (
              <div>
                <label className="text-xs font-semibold block mb-1.5">Confirmar senha</label>
                <div className="relative">
                  <input
                    type={showAuthPass ? "text" : "password"}
                    placeholder="Repita a senha criada"
                    value={authConfirmPassword}
                    onChange={(e) => setAuthConfirmPassword(e.target.value)}
                    className={`w-full border rounded-xl px-3.5 py-2.5 pr-10 text-xs ${t.input}`}
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowAuthPass((p) => !p)}
                    aria-label={showAuthPass ? "Ocultar senha" : "Ver senha"}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-emerald-400 cursor-pointer bg-transparent border-0 p-1"
                  >
                    {showAuthPass ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
                {authConfirmPassword.length > 0 && (
                  <p className={`text-[11px] font-semibold mt-1 ${authPassword === authConfirmPassword ? "text-emerald-400" : "text-rose-400"}`}>
                    {authPassword === authConfirmPassword ? "✓ As senhas conferem!" : "• As senhas não coincidem."}
                  </p>
                )}
              </div>
            )}
            {authMode === "signup" && (
              <div className="rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2 space-y-1 text-[11px]">
                {[
                  { ok: (authPassword || "").length >= 8, label: "Pelo menos 8 caracteres" },
                  { ok: /[A-Z]/.test(authPassword || ""), label: "Pelo menos 1 letra maiúscula (A-Z)" },
                  { ok: /[^A-Za-z0-9]/.test(authPassword || ""), label: "Pelo menos 1 caractere especial (!@#$%...)" }
                ].map((rule) => (
                  <p
                    key={rule.label}
                    className={`flex items-center gap-1.5 font-medium ${rule.ok ? "text-emerald-400" : "opacity-60"}`}
                  >
                    <span>{rule.ok ? "✓" : "•"}</span>
                    <span>{rule.label}</span>
                  </p>
                ))}
              </div>
            )}
            {authError && <p className={`text-xs p-2.5 rounded-xl bg-rose-500/10 border border-rose-500/20 ${t.roseText}`}>{authError}</p>}
            <button type="submit" disabled={authBusy} className="w-full py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-[#0F1412] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-500 font-bold text-xs flex items-center justify-center gap-2 transition disabled:opacity-60">
              {authBusy && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>{authMode === "login" ? "Entrar na minha conta" : "Criar conta gratuita"}</span>
            </button>
            {authMode === "login" && (
              <button
                type="button"
                onClick={() => {
                  setForgotStep("email");
                  setForgotOpen(true);
                }}
                className="w-full py-2.5 rounded-xl border border-emerald-500/40 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 font-bold text-xs transition cursor-pointer"
              >
                Esqueceu a senha?
              </button>
            )}
            {authMode === "login" && bioSupported && Boolean(bioEnabledEmail) && (
              <button
                type="button"
                disabled={bioLoginBusy}
                onClick={handleBiometricSignIn}
                className="w-full py-2.5 rounded-xl border border-emerald-500/40 bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 font-bold text-xs inline-flex items-center justify-center gap-2 transition cursor-pointer disabled:opacity-60"
              >
                <Fingerprint size={16} />
                <span>{bioLoginBusy ? "Verificando digital..." : "Entrar com digital"}</span>
              </button>
            )}
          </form>

                

          <p className={`text-[11px] text-center pt-2 border-t ${t.divider} ${t.muted}`}>
            Criado e desenvolvido por <span className={`font-semibold ${t.emeraldText}`}>Iderval Lemos</span>
          </p>
        </div>
      </div>
    );
  }


  function renderActivePieShape(props) {
    const { cx, cy, innerRadius, outerRadius, startAngle, endAngle, fill } = props;
    return (
      <g>
        <Sector
          cx={cx}
          cy={cy}
          innerRadius={innerRadius}
          outerRadius={outerRadius + 6}
          startAngle={startAngle}
          endAngle={endAngle}
          fill={fill}
          stroke={fill}
          strokeWidth={1}
          style={{
            filter: `drop-shadow(0 0 4px ${fill}) drop-shadow(0 0 8px ${fill})`,
            transition: "all 0.15s ease"
          }}
        />
      </g>
    );
  }

  return (
    <div className={`relative min-h-screen pb-24 md:pb-10 transition-colors duration-200 selection:bg-emerald-500/30 ${t.page}`}>
      <FinancialMarketBackground />
      
      <style>{`
        /* Evita rolagem em cadeia (scroll chaining) em containers internos */
        .overflow-auto, .overflow-y-auto, .overflow-x-auto, [class*="overflow-y-auto"], [class*="overflow-x-auto"] {
          overscroll-behavior: contain;
        }
        /* Backdrop de modais não deixa o gesto vazar para a página */
        .fixed.inset-0.backdrop-blur-sm, .fixed.inset-0.backdrop-blur-md {
          touch-action: none;
        }
      `}</style>
      
      <style>{`
        /* Remove o outline/foco dos gráficos do Recharts (quadrado feio ao clicar) */
        .recharts-wrapper, .recharts-wrapper *:focus, .recharts-surface, .recharts-pie, .recharts-pie *:focus, .recharts-sector, .recharts-layer {
          outline: none !important;
        }
        .recharts-wrapper svg:focus, .recharts-wrapper svg *:focus {
          outline: none !important;
        }
      `}</style>
      <GlobalStyles isDark={isDark} />
      <FireworksOverlay trigger={fireworksKey} />
      {toast && (
        <div className={`no-print fixed top-4 left-4 right-4 sm:left-auto sm:right-4 z-50 border border-emerald-500/30 px-4 py-2.5 rounded-xl shadow-2xl flex items-center gap-2 text-sm ${t.card}`}>
          <Sparkles className={`w-4 h-4 shrink-0 ${t.emeraldText}`} />
          <span>{toast}</span>
        </div>
      )}

      <header className={`no-print sticky top-0 z-30 backdrop-blur-md border-b ${t.header}`}>
        <div className="max-w-7xl mx-auto px-4 py-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <img src={`${import.meta.env.BASE_URL}logo-finansync.png?v=3`} alt="FinanSync" className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl object-cover border border-emerald-500/40 shadow-md shadow-emerald-500/20 shrink-0" />
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="font-semibold tracking-tight text-base truncate">FinanSync</h1>
                {cloudLoading ? (
                  <Loader2 className={`w-3.5 h-3.5 animate-spin ${t.emeraldText}`} />
                ) : isOnline ? (
                  <Cloud className={`w-3.5 h-3.5 ${t.emeraldText}`} title="Conectado" />
                ) : (
                  <WifiOff className={`w-3.5 h-3.5 ${t.amberText}`} title="Sem internet" />
                )}
              </div>
              <p className={`text-xs truncate ${t.muted}`}>Gestão Financeira</p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={() => openNewModal("income")}
              aria-label="Novo Lançamento"
              className="flex items-center justify-center gap-1.5 bg-emerald-500 hover:bg-emerald-400 text-[#0F1412] font-semibold text-xs px-3 py-2 min-w-[42px] min-h-[42px] rounded-xl transition"
            >
              <Plus className="w-4 h-4" />
              <span className="hidden sm:inline">Novo Lançamento</span>
            </button>

            <button
              onClick={() => setCalendarOpen(true)}
              aria-label="Calendário Financeiro"
              className={`inline-flex items-center justify-center p-2.5 min-w-[42px] min-h-[42px] rounded-xl border transition active:scale-95 ${t.card}`}
            >
              <CalendarDays className="w-4 h-4" />
            </button>

            <div ref={notifDropdownRef} className="relative">
                <button
                  type="button"
                  onClick={() => setNotifDropdownOpen((p) => !p)}
                  title="Notificações da conta compartilhada"
                  className={`relative inline-flex items-center justify-center p-2.5 min-w-[42px] min-h-[42px] rounded-xl border transition active:scale-95 ${t.card} cursor-pointer`}
                >
                  <Bell size={16} />
                  {unreadNotifsCount > 0 && (
                    <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-500 text-white text-[10px] font-extrabold flex items-center justify-center shadow-lg">
                      {unreadNotifsCount > 9 ? "9+" : unreadNotifsCount}
                    </span>
                  )}
                </button>
                {notifDropdownOpen && (
                  <div className={`fixed left-3 right-3 top-[68px] sm:absolute sm:left-auto sm:right-0 sm:top-full sm:mt-2 z-[60] sm:w-96 max-w-[calc(100vw-24px)] rounded-2xl border shadow-2xl overflow-hidden ${isDark ? "bg-[#121916] border-[#2A3832] text-[#EAE6DC]" : "bg-white border-zinc-200 text-zinc-900"}`}>
                    <div className="px-4 py-3 border-b border-white/10 flex items-center justify-between gap-2">
                      <div>
                        <p className="text-xs font-bold">Notificações Compartilhadas</p>
                        <p className="text-[10px] text-zinc-400">Gastos, ganhos, cartões e planejamento</p>
                      </div>
                      <div className="flex items-center gap-2">
                        {unreadNotifsCount > 0 && (
                          <button
                            type="button"
                            onClick={() => {
                              setSharedNotifs((prev) => {
                                const next = prev.map((n) => ({ ...n, read: true }));
                                saveStoredNotifs(workspace?.id, currentUser?.id, next);
                                return next;
                              });
                            }}
                            className="text-[10px] font-semibold text-emerald-400 hover:underline cursor-pointer"
                          >
                            Marcar lidas
                          </button>
                        )}
                        {sharedNotifs.length > 0 && (
                          <button
                            type="button"
                            onClick={() => {
                              setSharedNotifs([]);
                              saveStoredNotifs(workspace?.id, currentUser?.id, []);
                            }}
                            className="text-[10px] text-zinc-400 hover:text-rose-400 cursor-pointer"
                          >
                            Limpar
                          </button>
                        )}
                      </div>
                    </div>
                    
                    {notifPerm === "default" && (
                      <div className="px-4 py-2.5 border-b border-emerald-500/20 bg-emerald-500/10 flex items-center justify-between gap-2">
                        <span className="text-[11px] text-emerald-200 font-medium">Receber na barra do celular</span>
                        <button
                          type="button"
                          onClick={requestSystemNotifPermission}
                          className="px-2.5 py-1 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-[#0F1412] text-[10px] font-extrabold cursor-pointer shrink-0"
                        >
                          Ativar avisos
                        </button>
                      </div>
                    )}
                    <div className="max-h-80 overflow-y-auto divide-y divide-white/5">
                      {sharedNotifs.length === 0 ? (
                        <div className="py-10 px-4 text-center space-y-1">
                          <Bell size={24} className="mx-auto text-zinc-500 opacity-60" />
                          <p className="text-xs text-zinc-400">Nenhuma novidade da outra pessoa ainda.</p>
                        </div>
                      ) : (
                        sharedNotifs.map((n) => {
                          const dotColor =
                            n.type === "income" ? "bg-emerald-400" :
                            n.type === "card" ? "bg-amber-400" :
                            n.type === "debt" ? "bg-rose-400" :
                            n.type === "piggy" ? "bg-yellow-400" :
                            n.type === "goal" ? "bg-cyan-400" :
                            "bg-rose-400";
                          return (
                            <div
                              key={n.id}
                              onClick={() => {
                                setSharedNotifs((prev) => {
                                  const next = prev.map((x) => (x.id === n.id ? { ...x, read: true } : x));
                                  saveStoredNotifs(workspace?.id, currentUser?.id, next);
                                  return next;
                                });
                              }}
                              className={`px-4 py-3 text-xs cursor-pointer transition hover:bg-white/5 flex gap-2.5 ${!n.read ? "bg-emerald-500/[0.06]" : ""}`}
                            >
                              <span className={`w-2 h-2 rounded-full mt-1.5 shrink-0 ${dotColor}`} />
                              <div className="min-w-0 flex-1">
                                <div className="flex items-center justify-between gap-2">
                                  <p className="font-bold truncate">{n.title}</p>
                                  <span className="text-[10px] text-zinc-500 shrink-0">{formatRelativeTime(n.createdAt)}</span>
                                </div>
                                <p className="text-[11px] opacity-80 mt-0.5 leading-snug">{n.message}</p>
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>
                )}
              </div>

            <button
              onClick={() => {
                setProfileDraft(settings);
                setSettingsOpen(true);
              }}
              aria-label="Configurações"
              className={`inline-flex items-center justify-center p-2.5 min-w-[42px] min-h-[42px] rounded-xl border transition ${t.card}`}
            >
              <Settings className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="max-w-7xl mx-auto px-4 pb-3 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
          <nav className="hidden md:flex items-center gap-1 relative p-1 rounded-xl">
            <span
              aria-hidden="true"
              className="absolute top-1 bottom-1 rounded-lg bg-emerald-500 shadow-sm shadow-emerald-500/30 transition-all duration-500 ease-[cubic-bezier(0.34,1.56,0.64,1)] pointer-events-none"
              style={{ left: navPill.left, width: navPill.width, opacity: navPill.ready ? 1 : 0 }}
            />
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              const iconColor = active ? "text-[#0F1412]" : (NAV_ICON_COLORS[item.id] || "text-zinc-400");
              return (
                <button
                  key={item.id}
                  ref={(el) => { navRefs.current[item.id] = el; }}
                  onClick={() => switchTab(item.id)}
                  className={`relative z-10 flex items-center gap-2 px-0 sm:px-3 py-1.5 rounded-lg text-[8.5px] sm:text-xs tracking-tighter sm:tracking-normal font-medium transition-colors duration-200 active:scale-95 ${active ? "text-[#0F1412] font-semibold" : t.navIdle}`}
                >
                  <Icon className={`w-3.5 h-3.5 ${iconColor}`} />
                  <span>{item.label}</span>
                  {item.badge > 0 && (
                    <span className={`px-1.5 rounded-full text-[10px] ${active ? "bg-[#0F1412]/20 text-[#0F1412]" : "bg-amber-500/20 text-amber-500"}`}>{item.badge}</span>
                  )}
                </button>
              );
            })}
          </nav>

          <div className="flex flex-col gap-1 w-full max-w-full min-w-0 pt-1">
              <div className="flex items-end gap-1.5 w-full min-w-0">
                <div className="flex-1 min-w-0 relative">
                  <div className="flex items-center gap-1.5 mb-1">
                    <span className={`text-[9px] sm:text-[10px] font-semibold uppercase tracking-wider whitespace-nowrap ${t.muted}`}>Mês de referência</span>
                    <span className={`flex-1 h-px min-w-[8px] ${isDark ? "bg-white/10" : "bg-slate-200"}`} />
                  </div>
                </div>
                <span className={`text-[9px] sm:text-[10px] font-semibold uppercase tracking-wider whitespace-nowrap ${t.muted} shrink-0 mb-1`}>Ano</span>
              </div>
              <div className="flex items-start gap-2 w-full max-w-full min-w-0">
              <div className="flex-1 min-w-0 relative">
                <div ref={monthsStripRef} className="flex-1 min-w-0 flex items-center gap-1.5 overflow-x-auto fs-no-scrollbar md:grid md:grid-cols-12 md:gap-1.5 md:overflow-visible">
                {MONTHS.map((m, idx) => (
                  <button
                    key={String(m) + idx}
                    type="button"
                    onClick={() => { setActivePeriodShortcut(null); setSelectedMonth(idx); }}
                    style={{ height: "32px", minHeight: "32px", maxHeight: "32px" }}
                    className={`shrink-0 md:shrink md:w-full h-8 px-3 md:px-1 rounded-lg border text-[11px] font-bold leading-none inline-flex items-center justify-center transition cursor-pointer ${selectedMonth === idx ? "bg-emerald-500 text-[#0F1412] border-emerald-400" : (t.pillInactive || "border-white/10")}`}
                  >
                    {String(m).slice(0, 3).toUpperCase()}
                  </button>
                ))}
              </div>
              <div className="md:hidden flex items-center justify-between mt-1.5 px-0.5 text-[9px] font-semibold uppercase tracking-wider text-zinc-500">
                <span>Deslize para ver mais meses</span>
                <span className="text-emerald-400">→</span>
              </div>
              </div>
              <YearDropdown value={selectedYear} onChange={(yr) => setSelectedYear(Number(yr))} isDark={isDark} />
            </div>
            </div>
        </div>
      </header>

      <div className="no-print max-w-7xl mx-auto px-4 pt-3">
        <div className={`relative flex flex-col sm:flex-row gap-2 `}>
          <div className="relative flex-1">
            <input
              type="text"
              value={globalSearch}
              onChange={(e) => { setGlobalSearch(e.target.value); setGlobalSearchOpen(e.target.value.trim().length > 0); }}
              onFocus={() => { if (globalSearch.trim()) setGlobalSearchOpen(true); }}
              placeholder="Buscar em todos os lançamentos (descrição, categoria, valor)..."
              className={`w-full border rounded-xl pl-9 pr-3 py-2 text-xs ${t.input}`}
            />
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/></svg>
            </span>
            {globalSearch && (
              <button type="button" onClick={() => { setGlobalSearch(""); setGlobalSearchOpen(false); }} className={`absolute right-2 top-1/2 -translate-y-1/2 ${t.muted}`}>
                <X className="w-4 h-4" />
              </button>
            )}
            {globalSearchOpen && (
              <div className={`absolute left-0 right-0 top-full mt-1 z-40 rounded-xl border shadow-2xl overflow-hidden max-h-80 overflow-y-auto ${isDark ? "bg-[#121916] border-[#2A3832]" : "bg-white border-zinc-200"}`}>
                {globalSearchResults.length === 0 ? (
                  <p className="px-3 py-3 text-xs text-zinc-400">Nenhum lançamento encontrado.</p>
                ) : (
                  globalSearchResults.map((tx) => (
                    <button
                      key={tx.id}
                      type="button"
                      onClick={() => goToTransaction(tx)}
                      className="w-full text-left px-3 py-2 text-xs hover:bg-emerald-500/10 transition flex items-center justify-between gap-2 border-b border-white/5 last:border-0"
                    >
                      <span className="min-w-0 truncate">
                        <span className="font-semibold">{tx.description}</span>
                        <span className={`ml-1.5 ${t.muted}`}>{MONTHS[tx.month]}/{tx.year}</span>
                      </span>
                      <span className="font-bold shrink-0">{formatMoney(tx.amount)}</span>
                    </button>
                  ))
                )}
              </div>
            )}
          </div>
          <div className="flex gap-1.5 shrink-0">
            <button type="button" onClick={() => applyPeriodShortcut("thisMonth")} className={`px-2.5 py-2 rounded-xl text-[11px] font-semibold border transition ${activePeriodShortcut === "thisMonth" ? t.pillActive : t.pillInactive}`}>Este mês</button>
            <button type="button" onClick={() => applyPeriodShortcut("lastMonth")} className={`px-2.5 py-2 rounded-xl text-[11px] font-semibold border transition ${activePeriodShortcut === "lastMonth" ? t.pillActive : t.pillInactive}`}>Mês passado</button>
            <button type="button" onClick={() => applyPeriodShortcut("thisYear")} className={`px-2.5 py-2 rounded-xl text-[11px] font-semibold border transition ${activePeriodShortcut === "thisYear" ? t.pillActive : t.pillInactive}`}>Este ano</button>
          </div>
        </div>
      </div>


      <CategoryLimitsModal open={catLimitsOpen} onClose={() => setCatLimitsOpen(false)} categories={CATEGORIES} budgets={categoryBudgets} onSave={(next) => saveAllBudgets(next, cardLimits)} t={t} />
      {deleteConfirmTx && (
        <div className="no-print fixed inset-0 z-[85] bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className={`w-full max-w-sm border border-rose-500/30 rounded-2xl p-5 space-y-4 animate-dropDown ${t.card}`}>
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-xl bg-rose-500/15 text-rose-400"><Trash2 className="w-5 h-5" /></div>
              <h3 className="text-sm font-bold">Excluir lançamento</h3>
            </div>
            <p className={`text-xs ${t.muted}`}>
              Tem certeza que deseja excluir <strong>{deleteConfirmTx.description}</strong> ({formatMoney(Math.abs(Number(deleteConfirmTx.amount || 0)))})? Essa ação não pode ser desfeita.
            </p>
            <div className="flex gap-2 pt-1">
              <button type="button" onClick={() => setDeleteConfirmTx(null)} className={`flex-1 py-2.5 rounded-xl border text-xs font-semibold ${t.surface}`}>Cancelar</button>
              <button type="button" onClick={() => { const id = deleteConfirmTx.id; setDeleteConfirmTx(null); executeDeleteIds([id]); }} className="flex-1 py-2.5 rounded-xl bg-rose-500 hover:bg-rose-400 text-white text-xs font-bold">Excluir</button>
            </div>
          </div>
        </div>
      )}
      <SeriesDeleteModal target={deleteTarget} futureCount={findSeriesMatches(deleteTarget).length} monthLabel={deleteTarget ? `${MONTHS[deleteTarget.month]}/${deleteTarget.year}` : ""} onClose={() => setDeleteTarget(null)} onDeleteOne={() => { executeDeleteIds([deleteTarget.id]); setDeleteTarget(null); }} onDeleteSeries={() => { executeDeleteIds(findSeriesMatches(deleteTarget).map((x) => x.id)); setDeleteTarget(null); }} t={t} />
      <CategoryLimitsModal open={catLimitsOpen} onClose={() => setCatLimitsOpen(false)} categories={CATEGORIES} budgets={categoryBudgets} onSave={(next) => saveAllBudgets(next, cardLimits)} t={t} />
      <SeriesDeleteModal target={deleteTarget} futureCount={findSeriesMatches(deleteTarget).length} monthLabel={deleteTarget ? `${MONTHS[deleteTarget.month]}/${deleteTarget.year}` : ""} onClose={() => setDeleteTarget(null)} onDeleteOne={() => { executeDeleteIds([deleteTarget.id]); setDeleteTarget(null); }} onDeleteSeries={() => { executeDeleteIds(findSeriesMatches(deleteTarget).map((x) => x.id)); setDeleteTarget(null); }} t={t} />
      <ForgotPasswordModal
        open={forgotOpen}
        step={forgotStep}
        setStep={setForgotStep}
        initialEmail={typeof authEmail !== "undefined" ? authEmail : ""}
        supabase={supabase}
        onClose={() => { setForgotOpen(false); setForgotStep("email"); }}
        onSuccess={(msg) => { setForgotOpen(false); setForgotStep("email"); setLoginFailCount(0); showToast?.(msg); }}
      />
      <OnboardingTutorial
        open={tutorialOpen}
        onFinish={closeTutorial}
        isDark={isDark}
        hasTransactions={transactions.length > 0}
        onStartFirstTx={() => {
          closeTutorial();
          openNewModal("income");
        }}
      />
      <ImportStatementModal
        open={importOpen}
        onClose={() => setImportOpen(false)}
        onImport={handleImportStatementRows}
        existingTransactions={transactions}
        categories={CATEGORIES}
        selectedMonth={selectedMonth}
        selectedYear={selectedYear}
        availableYears={availableYears}
        isDark={isDark}
        formatMoney={formatMoney}
      />
      {deleteAccountOpen && (
        <div
          className="fixed inset-0 z-[95] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
          onClick={() => { if (!deletingAccount) setDeleteAccountOpen(false); }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className={`w-full max-w-md rounded-2xl border p-5 sm:p-6 space-y-4 shadow-2xl ${isDark ? "bg-[#121916] border-rose-500/30 text-[#EAE6DC]" : "bg-white border-rose-200 text-zinc-900"}`}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-400 flex items-center justify-center shrink-0">
                  <AlertTriangle size={20} />
                </div>
                <div>
                  <h3 className="text-sm sm:text-base font-extrabold text-rose-400">
                    Excluir conta permanentemente?
                  </h3>
                  <p className="text-[11px] opacity-70">Esta ação não pode ser desfeita.</p>
                </div>
              </div>
              <button
                type="button"
                disabled={deletingAccount}
                onClick={() => setDeleteAccountOpen(false)}
                className="p-1.5 rounded-lg text-zinc-400 hover:text-white cursor-pointer bg-transparent border-0"
              >
                <X size={16} />
              </button>
            </div>

            <div className="p-3.5 rounded-xl border border-rose-500/20 bg-rose-500/10 text-xs leading-relaxed text-rose-200/95">
              Tem certeza que deseja excluir sua conta e apagar <strong>todos</strong> os seus dados no Supabase? Todos os seus lançamentos, cartões, metas, cofrinhos, dívidas, preferências e acesso serão removidos definitivamente e não deixarão rastro.
            </div>

            <label className="flex items-start gap-2.5 text-xs cursor-pointer select-none">
              <input
                type="checkbox"
                checked={deleteAccountChecked}
                onChange={(e) => setDeleteAccountChecked(e.target.checked)}
                className="mt-0.5 accent-rose-500 cursor-pointer"
              />
              <span className="opacity-90">
                Sim, tenho certeza que desejo excluir minha conta e apagar todos os dados permanentemente.
              </span>
            </label>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-white/10">
              <button
                type="button"
                disabled={deletingAccount}
                onClick={() => setDeleteAccountOpen(false)}
                className="h-10 px-4 rounded-xl border text-xs font-semibold cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={!deleteAccountChecked || deletingAccount}
                onClick={handleDeleteAccount}
                className="h-10 px-4 rounded-xl bg-rose-500 hover:bg-rose-400 disabled:opacity-40 disabled:cursor-not-allowed text-white text-xs font-extrabold inline-flex items-center gap-1.5 transition cursor-pointer"
              >
                {deletingAccount ? <Loader2 size={14} className="animate-spin" /> : <Trash2 size={14} />}
                <span>{deletingAccount ? "Excluindo..." : "Sim, excluir tudo"}</span>
              </button>
            </div>
          </div>
        </div>
      )}
      <BiometricEnrollModal
        open={bioEnrollOpen}
        email={session?.user?.email || authEmail}
        loading={bioEnrollBusy}
        error={bioEnrollErr}
        onEnable={handleEnrollBiometrics}
        onDismiss={() => {
          markBiometricDismissed(session?.user?.id);
          pendingBioCredsRef.current = null;
          setBioEnrollOpen(false);
        }}
      />
      <BiometricAppLock
        open={Boolean(session?.user && bioLocked && bioSupported && bioEnabledEmail)}
        email={session?.user?.email || bioEnabledEmail}
        onUnlock={handleUnlockAppWithBiometrics}
        onUsePassword={async () => {
          setBioLocked(false);
          try { setBioLocked(false); await supabase.auth.signOut(); } catch {}
          setSession?.(null);
        }}
      />
      {leaveWorkspaceOpen && (
        <div
          className="fixed inset-0 z-[95] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
          onClick={() => { if (!leavingWorkspace) setLeaveWorkspaceOpen(false); }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className={`w-full max-w-md rounded-2xl border p-5 space-y-4 shadow-2xl ${isDark ? "bg-[#121916] border-rose-500/30 text-[#EAE6DC]" : "bg-white border-rose-200 text-zinc-900"}`}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-400 flex items-center justify-center shrink-0">
                  <Unlink size={19} />
                </div>
                <div>
                  <h3 className="text-sm sm:text-base font-extrabold text-rose-400">
                    Desconectar conta compartilhada?
                  </h3>
                  <p className="text-[11px] opacity-70">Você voltará ao seu espaço individual.</p>
                </div>
              </div>
              <button
                type="button"
                disabled={leavingWorkspace}
                onClick={() => setLeaveWorkspaceOpen(false)}
                className="p-1.5 rounded-lg text-zinc-400 hover:text-white cursor-pointer bg-transparent border-0"
              >
                <X size={16} />
              </button>
            </div>

            <div className="p-3.5 rounded-xl border border-white/10 bg-white/[0.03] text-xs leading-relaxed opacity-90">
              Você sairá deste espaço compartilhado e receberá um <strong>novo código exclusivo</strong>. A conta e os lançamentos da outra pessoa <strong>não serão apagados</strong>.
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-white/10">
              <button
                type="button"
                disabled={leavingWorkspace}
                onClick={() => setLeaveWorkspaceOpen(false)}
                className="h-10 px-4 rounded-xl border text-xs font-semibold cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={leavingWorkspace}
                onClick={handleLeaveWorkspace}
                className="h-10 px-4 rounded-xl bg-rose-500 hover:bg-rose-400 disabled:opacity-50 text-white text-xs font-extrabold inline-flex items-center gap-1.5 transition cursor-pointer"
              >
                {leavingWorkspace ? <Loader2 size={14} className="animate-spin" /> : <Unlink size={14} />}
                <span>{leavingWorkspace ? "Desconectando..." : "Sim, desconectar"}</span>
              </button>
            </div>
          </div>
        </div>
      )}
      {incomingJoinReq && (
        <div className="fixed inset-0 z-[96] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className={`w-full max-w-md rounded-2xl border p-5 space-y-4 shadow-2xl ${isDark ? "bg-[#121916] border-emerald-500/40 text-[#EAE6DC]" : "bg-white border-emerald-200 text-zinc-900"}`}>
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-xl bg-emerald-500/15 border border-emerald-500/35 text-emerald-400 flex items-center justify-center shrink-0">
                <Users size={22} />
              </div>
              <div>
                <h3 className="text-sm sm:text-base font-extrabold">Pedido de Conexão (Casal)</h3>
                <p className="text-[11px] opacity-70">Compartilhamento de finanças</p>
              </div>
            </div>

            <p className="text-xs leading-relaxed p-3.5 rounded-xl border border-white/10 bg-white/[0.03]">
              <strong className="text-emerald-400">{incomingJoinReq.requester_name}</strong> está tentando se conectar à sua conta para compartilhar gastos, cartões e metas. Você permite?
            </p>

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                disabled={respondingJoin}
                onClick={() => handleRespondJoinRequest(false)}
                className="h-10 px-4 rounded-xl border border-rose-500/40 bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 text-xs font-bold cursor-pointer"
              >
                Recusar
              </button>
              <button
                type="button"
                disabled={respondingJoin}
                onClick={() => handleRespondJoinRequest(true)}
                className="h-10 px-5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-[#0F1412] text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
              >
                {respondingJoin ? <Loader2 size={14} className="animate-spin" /> : null}
                <span>{respondingJoin ? "Conectando..." : "Aceitar conexão"}</span>
              </button>
            </div>
          </div>
        </div>
      )}
      <CalendarModal
        open={calendarOpen}
        onClose={() => setCalendarOpen(false)}
        transactions={transactions || visibleTransactions || []}
        selectedMonth={selectedMonth}
        selectedYear={selectedYear}
        onTogglePaid={toggleTransactionPaid}
        onNewForDay={(day, m, y) => {
          setCalendarOpen(false);
          setEditingTx(null);
          setForm((prev) => ({
...prev,
            kind: "variable",
            description: "",
            amount: "",
            status: "Pendente",
            dueDay: String(day),
            startMonth: m,
            startYear: y,
            repeatMonths: 1
          }));
          setQuickModalOpen(true);
        }}
        isDark={isDark}
        t={t}
        MONTHS={MONTHS}
        formatMoney={formatMoney}
      />

      {notifOpen && (
        <>
          <div onClick={() => setNotifOpen(false)} className="no-print fixed inset-0 z-40 bg-black/40" />
          <div className={`no-print fixed left-3 right-3 top-16 sm:left-auto sm:right-4 sm:w-96 border rounded-2xl shadow-2xl p-4 z-50 ${t.card}`}>
            <div className="flex items-center justify-between mb-3">
              <span className={`text-xs sm:text-sm font-semibold uppercase tracking-wider ${t.muted}`}>Avisos e Notificações</span>
              <div className="flex items-center gap-3">
                <button onClick={requestPushPermission} className={`text-[11px] font-medium hover:underline ${t.emeraldText}`}>
                  Ativar avisos no celular
                </button>
                <button onClick={() => setNotifOpen(false)} className={t.muted}><X className="w-4 h-4" /></button>
              </div>
            </div>
            <div className="border border-amber-500/30 bg-amber-500/10 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-3 min-w-0">
              <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
              <p className="text-xs text-amber-200/95 leading-relaxed">
                <strong className="text-amber-300 font-bold">Atenção:</strong> {upcomingBills.length === 1 ? "você tem 1 conta vencendo em breve ou atrasada" : `você tem ${upcomingBills.length} contas vencendo em breve ou atrasadas`} —{" "}
                {upcomingBills.map((b) => {
                  const diff = Number(b.daysLeft);
                  const whenTxt =
                    diff === 0
                      ? "vence hoje"
                      : diff === 1
                        ? "vence amanhã"
                        : diff < 0
                          ? `atrasada, vencimento dia ${b.dueDay}`
                          : `vence em ${diff} dias, dia ${b.dueDay}`;
                  return `${b.description} — ${whenTxt} — ${formatMoney(Math.abs(Number(b.amount || 0)))}`;
                }).join("; ")}.
              </p>
            </div>
            <button type="button" onClick={() => setActiveTab("transactions")} className="text-xs font-bold text-amber-400 hover:underline cursor-pointer shrink-0 sm:ml-2">
              Ver contas
            </button>
          </div>
          </div>
        </>
      )}

      <main key={activeTab} className={`max-w-7xl mx-auto px-4 pt-6 space-y-6 ${tabDir === "right" ? "animate-slideRight" : "animate-slideLeft"}`}>
        {upcomingBills.length > 0 && (
          <div className={`border border-amber-400/70 rounded-2xl p-3.5 flex flex-wrap items-center justify-between gap-3 bg-amber-400/15 shadow-[0_0_25px_rgba(251,191,36,0.18)] backdrop-blur-sm`}>
            <div className="flex items-center gap-2.5 text-xs text-amber-100">
              <AlertTriangle className="w-4 h-4 shrink-0 text-amber-400" />
              <span>
                <strong>Atenção:</strong> você tem <strong>{upcomingBills.length}</strong> {upcomingBills.length === 1 ? "conta vencendo em até 3 dias ou atrasada" : "contas vencendo em até 3 dias ou atrasadas"}: {upcomingBills[0].description} — {upcomingBills[0].urgency.toLowerCase()}.
              </span>
            </div>
            <button onClick={() => setNotifOpen(true)} className={`text-xs sm:text-sm font-semibold hover:underline ${t.amberText}`}>
              Ver contas
            </button>
          </div>
        )}

        
        
        {unpaidPrevMonth.length > 0 && (
          <div className={`border border-amber-500/30 bg-amber-500/10 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3`}>
            <div className="flex items-center gap-2.5 text-xs text-amber-100">
              <AlertTriangle className="w-4 h-4 shrink-0 text-amber-400" />
              <span>
                <strong>Atenção:</strong> você tem <strong>{unpaidPrevMonth.length}</strong> conta(s) não paga(s) de {MONTHS[selectedMonth === 0 ? 11 : selectedMonth - 1]}/{selectedMonth === 0 ? selectedYear - 1 : selectedYear} ({unpaidPrevMonth.slice(0, 2).map((t) => t.description).join(", ")}{unpaidPrevMonth.length > 2 ? " e outras" : ""}).
              </span>
            </div>
            <button type="button" onClick={() => setActiveTab("transactions")} className="text-xs font-bold text-amber-400 hover:underline cursor-pointer shrink-0">
              Ver contas
            </button>
          </div>
        )}

        
        {topGoals.length > 0 && (
          <div className={`border rounded-2xl p-4 space-y-3 ${t.card}`}>
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-xs font-bold flex items-center gap-1.5">
                <Target className="w-4 h-4 text-emerald-400" /> Metas em destaque
              </h3>
              <button type="button" onClick={() => setActiveTab("planning")} className="text-[11px] font-semibold text-emerald-400 hover:underline cursor-pointer">
                Ver todas
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {topGoals.map((g) => (
                <div key={g.id} className={`p-3 rounded-xl border ${g.pct >= 100 ? "border-emerald-500/40 bg-emerald-500/10" : t.surface}`}>
                  <div className="flex items-center justify-between gap-2 text-[11px] font-semibold">
                    <span className="truncate">{g.title}</span>
                    <span className={`tabular-nums ${g.pct >= 100 ? t.emeraldText : t.muted}`}>{g.pct.toFixed(0)}%</span>
                  </div>
                  <div className={`mt-1.5 h-2 rounded-full overflow-hidden ${isDark ? "bg-[#1B2420]" : "bg-slate-200"}`}>
                    <div className={`h-full rounded-full ${g.pct >= 100 ? "bg-emerald-400" : "bg-emerald-500"}`} style={{ width: `${g.pct}%` }} />
                  </div>
                  <p className={`mt-1 text-[10px] ${t.muted}`}>{formatMoney(g.current)} de {formatMoney(g.target)}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {budgetAlertsList.length > 0 && (
          <div className={`border rounded-2xl p-4 space-y-3 ${t.card}`}>
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-xs font-bold flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4 text-amber-400" /> Orçamentos em alerta ({MONTHS[selectedMonth]}/{selectedYear})
              </h3>
              <button type="button" onClick={() => setCatLimitsOpen(true)} className="text-[11px] font-semibold text-emerald-400 hover:underline cursor-pointer">
                Revisar orçamento
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {budgetAlertsList.map((b) => (
                <div key={b.cat} className={`p-3 rounded-xl border ${b.level === "over" ? "border-rose-500/40 bg-rose-500/10" : "border-amber-500/30 bg-amber-500/10"}`}>
                  <div className="flex items-center justify-between gap-2 text-[11px] font-semibold">
                    <span className={b.level === "over" ? t.roseText : t.amberText}>{b.cat}</span>
                    <span className={`tabular-nums ${b.level === "over" ? t.roseText : t.amberText}`}>{b.pct.toFixed(0)}%</span>
                  </div>
                  <div className={`mt-1.5 h-2 rounded-full overflow-hidden ${isDark ? "bg-[#1B2420]" : "bg-slate-200"}`}>
                    <div className={`h-full rounded-full ${b.level === "over" ? "bg-rose-400" : "bg-amber-400"}`} style={{ width: `${Math.min(100, b.pct)}%` }} />
                  </div>
                  <p className={`mt-1 text-[10px] ${t.muted}`}>{formatMoney(b.used)} de {formatMoney(b.limit)}</p>
                  {b.level === "over" && (
                    <button type="button" onClick={() => setCatLimitsOpen(true)} className="mt-1.5 text-[10px] font-bold text-rose-300 hover:underline cursor-pointer">
                      Revisar agora
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {(transactions.length === 0 && planning.length === 0) && !cloudLoading && (
          <div className={`border rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3 ${t.card}`}>
            <div className="text-xs">
              <p className="font-semibold">Sua conta está pronta e zerada!</p>
              <p className={t.muted}>Toque no botão + no topo para fazer seu primeiro lançamento ou preencha exemplos para testar.</p>
            </div>
            <button
                type="button"
                onClick={seedExampleToCloud}
                style={{ fontSize: "15px", fontWeight: 700, lineHeight: 1.2, padding: "11px 22px", minHeight: "42px" }}
                className="inline-flex items-center justify-center rounded-xl border border-emerald-500/40 bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 whitespace-nowrap transition cursor-pointer shrink-0"
              >
                <span style={{ fontSize: "15px", fontWeight: 700, lineHeight: 1.2 }}>Preencher exemplos</span>
              </button>
          </div>
        )}

        {activeTab === "dashboard" && (
          <>
            <section className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-4">
              <KPICard title="Total de Ganhos" value={formatMoney(monthSummary.incomePlanned)} subtitle={`Recebido: ${formatMoney(monthSummary.incomeRealized)}`} delta={incomeDelta} tone="emerald" icon={TrendingUp} t={t} />
              <KPICard title="Despesas Fixas" value={formatMoney(monthSummary.fixedPlanned)} subtitle={`Pago: ${formatMoney(monthSummary.fixedRealized)} • Pend.: ${formatMoney(monthSummary.fixedPlanned - monthSummary.fixedRealized)}`} delta={computePctDelta(monthSummary.fixedPlanned, prevMonthInfo.summary.fixedPlanned)} tone="amber" invertDelta icon={Clock} t={t} />
              <KPICard title="Despesas Variáveis" value={formatMoney(monthSummary.variablePlanned)} subtitle={`Pago: ${formatMoney(monthSummary.variableRealized)} • Pend.: ${formatMoney(monthSummary.variablePlanned - monthSummary.variableRealized)}`} delta={computePctDelta(monthSummary.variablePlanned, prevMonthInfo.summary.variablePlanned)} tone="rose" invertDelta icon={CreditCard} t={t} />
              <KPICard title="Balanço do Mês" value={formatMoney(monthSummary.balanceProjected)} subtitle={`Já pago/recebido: ${formatMoney(monthSummary.balanceRealized)}`} delta={balanceDelta} tone={monthSummary.balanceProjected >= 0 ? "emerald" : "rose"} icon={Wallet} t={t} />
            </section>

            <section className={`border rounded-2xl p-5 space-y-4 ${t.card}`}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm font-semibold">Projeção de Gastos do Mês ({MONTHS[selectedMonth]}/{selectedYear})</h2>
                  <p className={`text-xs ${t.muted}`}>Resumo do que já foi pago e do total entre despesas fixas, variáveis e cartões</p>
                </div>
                <div className="text-right">
                  <span className="text-xs sm:text-sm font-semibold truncate">Total de Gastos Previsto</span>
                  <p className={`text-base sm:text-lg font-bold tabular-nums ${t.roseText}`}>{formatMoney(monthSummary.totalExpensesPlanned + (monthSummary.cardsPlanned || 0))}</p>
                </div>
              </div>
              <div className="grid grid-cols-2 lg:grid-cols-6 gap-3 text-xs">
                <div className={`p-3 rounded-xl border ${t.surface}`}>
                  <span className="text-xs sm:text-sm font-semibold truncate">Já foi gasto (Pago)</span>
                  <p className={`text-base font-bold tabular-nums mt-0.5 ${t.emeraldText}`}>{formatMoney(monthSummary.totalExpensesRealized + (monthSummary.cardsRealized || 0))}</p>
                </div>
                <div className={`p-3 rounded-xl border ${t.surface}`}>
                  <span className="text-xs sm:text-sm font-semibold truncate">Falta pagar (Pendente)</span>
                  <p className={`text-base font-bold tabular-nums mt-0.5 ${t.amberText}`}>{formatMoney(Math.max(0, (monthSummary.totalExpensesPlanned + (monthSummary.cardsPlanned || 0)) - (monthSummary.totalExpensesRealized + (monthSummary.cardsRealized || 0))))}</p>
                </div>
                <div className={`p-3 rounded-xl border ${t.surface}`}>
                  <span className="text-xs sm:text-sm font-semibold truncate">Total Despesas Fixas</span>
                  <p className={`text-base font-bold tabular-nums mt-0.5 ${t.amberText}`}>{formatMoney(monthSummary.fixedPlanned)}</p>
                  <span className={`text-xs ${t.muted}`}>Pago: {formatMoney(monthSummary.fixedRealized)}</span>
                </div>
                <div className={`p-3 rounded-xl border ${t.surface}`}>
                  <span className="text-xs sm:text-sm font-semibold truncate">Total Despesas Variáveis</span>
                  <p className={`text-base font-bold tabular-nums mt-0.5 ${t.roseText}`}>{formatMoney(monthSummary.variablePlanned)}</p>
                  <span className={`text-xs ${t.muted}`}>Pago: {formatMoney(monthSummary.variableRealized)}</span>
                </div>
                {/* dashboard-usado-box */}
                {(() => {
                  const s = monthSummary || {};
                  const list = Array.isArray(monthTransactions) ? monthTransactions : [];
                  const isInc = (x) => {
                    const k = String(x?.kind || x?.type || "").toLowerCase();
                    return k === "income" || k === "receita" || k === "ganho";
                  };
                  const isFix = (x) => {
                    const k = String(x?.kind || x?.block || x?.type || "").toLowerCase();
                    return k === "fixed" || k === "fixa";
                  };
                  const pickNum = (...vals) => {
                    for (const v of vals) {
                      if (v !== undefined && v !== null && !Number.isNaN(Number(v))) return Number(v);
                    }
                    return undefined;
                  };
                  const incomeFromList = list.filter(isInc).reduce((a, b) => a + Math.abs(Number(b?.amount || 0)), 0);
                  const fixedFromList = list.filter((x) => !isInc(x) && isFix(x)).reduce((a, b) => a + Math.abs(Number(b?.amount || 0)), 0);
                  const varFromList = list.filter((x) => !isInc(x) && !isFix(x)).reduce((a, b) => a + Math.abs(Number(b?.amount || 0)), 0);

                  const income = pickNum(s.incomeTotal, s.totalIncome, s.income, s.incomes, s.ganhos) ?? incomeFromList;
                  const fixed = pickNum(s.fixedTotal, s.totalFixed, s.fixed, s.fixedExpenses) ?? fixedFromList;
                  const variable = pickNum(s.variableTotal, s.totalVariable, s.variable, s.variableExpenses) ?? varFromList;
                  const totalOut = pickNum(s.expenseTotal, s.totalExpenses, s.expenses, s.outflow) ?? (fixed + variable);

                  const pct = income > 0 ? (totalOut / income) * 100 : 0;
                  const fixedPct = income > 0 ? (fixed / income) * 100 : 0;
                  const varPct = income > 0 ? (variable / income) * 100 : 0;

                  const colorClass =
                    income <= 0 && totalOut > 0
                      ? "text-rose-400"
                      : pct >= 100
                      ? "text-rose-400"
                      : pct >= 70
                      ? "text-amber-400"
                      : "text-emerald-400";

                  const fmtPct = (v) => `${v.toFixed(1).replace(".", ",")}%`;

                  return (
                    <div className={`p-3 rounded-xl border ${t.surface}`}>
                      <span className="text-xs sm:text-sm font-semibold truncate">Usado</span>
                      <p className={`text-base sm:text-lg font-extrabold mt-0.5 ${colorClass}`}>
                        {fmtPct(pct)}
                      </p>
                      <p className="text-[11px] opacity-70 mt-0.5 truncate">
                        {income <= 0 && totalOut > 0
                          ? "Sem renda lançada"
                          : `Fixas ${Math.round(fixedPct)}% • Var./Cart. ${Math.round(varPct)}%`}
                      </p>
                    </div>
                  );
                })()}
                <div className={`p-3 rounded-xl border ${t.surface}`}>
                  <span className="text-xs sm:text-sm font-semibold truncate">Total Cartões</span>
                  <p className={`text-base font-bold tabular-nums mt-0.5 text-sky-400`}>{formatMoney(monthSummary.cardsPlanned || 0)}</p>
                  <p className="text-[11px] opacity-70 mt-0.5">Pago: {formatMoney(monthSummary.cardsRealized || 0)}</p>
                </div>
              </div>
              <div className="space-y-1.5">
                <div className="flex justify-between text-[11px] tabular-nums">
                  <span className={t.muted}>Proporção Fixas vs. Variáveis vs. Cartões</span>
                  <span className={t.muted}>
                    Fixas {monthSummary.totalExpensesPlanned > 0 ? ((monthSummary.fixedPlanned / monthSummary.totalExpensesPlanned) * 100).toFixed(0) : 0}% • Variáveis {monthSummary.totalExpensesPlanned > 0 ? ((monthSummary.variablePlanned / monthSummary.totalExpensesPlanned) * 100).toFixed(0) : 0}% • Cartões {monthSummary.totalExpensesPlanned > 0 ? (((monthSummary.cardsPlanned || 0) / monthSummary.totalExpensesPlanned) * 100).toFixed(0) : 0}%
                  </span>
                </div>
                <div className={`h-2.5 w-full rounded-full overflow-hidden flex ${isDark ? "bg-[#1B2420]" : "bg-slate-200"}`}>
                  <div className="h-full bg-amber-400" style={{ width: `${monthSummary.totalExpensesPlanned > 0 ? (monthSummary.fixedPlanned / monthSummary.totalExpensesPlanned) * 100 : 0}%` }} />
                  <div className="h-full bg-rose-500" style={{ width: `${monthSummary.totalExpensesPlanned > 0 ? (monthSummary.variablePlanned / monthSummary.totalExpensesPlanned) * 100 : 0}%` }} />
                  <div className="h-full bg-sky-500" style={{ width: `${monthSummary.totalExpensesPlanned > 0 ? (((monthSummary.cardsPlanned || 0) / monthSummary.totalExpensesPlanned) * 100) : 0}%` }} />
                </div>
              </div>
            </section>

            <section className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              <div className={`lg:col-span-2 border rounded-2xl p-5 ${t.card}`}>
                <h2 className="text-sm font-semibold">Evolução Mensal ({selectedYear})</h2>
                <p className={`text-xs mb-4 ${t.muted}`}>Ganhos x Fixas x Variáveis x Balanço</p>
                <div className="w-full overflow-x-auto fs-no-scrollbar pb-1">
                  <div className="h-72 w-[720px] sm:w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <ComposedChart data={annualSeries}>
                      <CartesianGrid strokeDasharray="3 3" stroke={t.chartGrid} />
                      <XAxis dataKey="name" stroke={t.axisStroke} opacity={0.6} fontSize={10} interval={0} tickMargin={3} tickLine={false} padding={{ left: 4, right: 4 }} />
                      <YAxis stroke={t.axisStroke} opacity={0.6} fontSize={11} />
                      <Tooltip contentStyle={{ backgroundColor: t.tooltipBg, borderColor: t.tooltipBorder, borderRadius: "12px", color: t.tooltipText, fontSize: "12px" }} formatter={(v) => formatMoney(v)} />
                      <Legend wrapperStyle={{ fontSize: "13px", paddingTop: "8px" }} iconSize={14} iconType="circle" formatter={(value) => <span style={{ fontSize: "13px", fontWeight: 600 }}>{value}</span>} />
                      <Bar dataKey="Ganhos" fill="#10B981" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="Fixas" fill="#F59E0B" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="Variáveis" fill="#FB7185" radius={[4, 4, 0, 0]} />
                      <Line type="monotone" dataKey="Balanço" stroke="#38BDF8" strokeWidth={2} dot={{ r: 3 }} />
                    </ComposedChart>
                  </ResponsiveContainer>
                  </div>
                </div>
              </div>
              <div className={`border rounded-2xl p-5 space-y-4 ${t.card}`}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="min-w-0">
                    <h2 className="text-sm font-semibold truncate">Gastos por Categoria</h2>
                    <p className={`text-xs ${t.muted}`}>{MONTHS[selectedMonth]} / {selectedYear} • Filtro: {reportChartFilter === "all" ? "Todas" : reportChartFilter === "fixed" ? "Fixas" : "Variáveis"}</p>
                  </div>
                  <div className="flex gap-1 shrink-0">
                    {[
                      { id: "all", label: "Todas" },
                      { id: "fixed", label: "Fixas" },
                      { id: "variable", label: "Variáveis" }
                    ].map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setReportChartFilter(opt.id)}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition ${reportChartFilter === opt.id ? t.pillActive : t.pillInactive}`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
                {categoryBreakdown.length === 0 ? (
                  <div className={`h-60 flex items-center justify-center text-xs ${t.faint}`}>Sem despesas neste mês.</div>
                ) : (
                  <div className="h-64 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie data={categoryBreakdown} dataKey="value" nameKey="name" cx="50%" cy="45%" innerRadius={48} outerRadius={76} paddingAngle={3} activeIndex={selectedPieIndex} activeShape={renderActivePieShape} onClick={(_, idx) => setSelectedPieIndex(prev => prev === idx ? -1 : idx)} style={{ cursor: "pointer" }}>
                          {categoryBreakdown.map((entry, idx) => <Cell key={idx} fill={entry.color || CHART_COLORS[idx % CHART_COLORS.length]} />)}
                        </Pie>
                        <Tooltip contentStyle={{ backgroundColor: isDark ? "#121916" : "#ffffff", borderColor: isDark ? "#2A3832" : "#e4e4e7", borderRadius: "12px", color: isDark ? "#EAE6DC" : "#18181b", fontSize: "12px" }} itemStyle={{ color: isDark ? "#EAE6DC" : "#18181b", fontSize: "12px" }} labelStyle={{ color: isDark ? "#EAE6DC" : "#18181b", fontSize: "11px" }} formatter={(v, name) => [formatMoney(v), name]} />
                        <Legend wrapperStyle={{ fontSize: "13px", paddingTop: "8px" }} iconSize={14} iconType="circle" formatter={(value) => <span style={{ fontSize: "13px", fontWeight: 600 }}>{value}</span>} />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </div>


            </section>

            <AnnualSummaryCard year={selectedYear} summary={yearSummary} t={t} formatMoney={formatMoney} />
            <section className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              <div className={`border rounded-2xl p-5 space-y-3 ${t.card}`}>
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold flex items-center gap-2">
                    <Receipt className={`w-4 h-4 ${t.amberText}`} />Contas de {MONTHS[selectedMonth]}/{selectedYear}</h3>
                  <button onClick={() => setActiveTab("transactions")} className={`text-xs hover:underline ${t.emeraldText}`}>Ver todas</button>
                </div>
                {monthBills.length === 0 ? <p className={`text-xs py-4 ${t.faint}`}>Nenhuma despesa lançada neste mês.</p> : (
                  <div className="space-y-2 max-h-[68vh] min-h-[380px] overflow-y-auto pr-1">
                    {monthBills.map((tx) => (
                      <div key={tx.id} className={`flex items-center justify-between p-2.5 rounded-xl border text-xs ${t.surface}`}>
                        <div className="min-w-0 pr-2">
                          <p className="font-medium truncate">{tx.description}</p>
                          <p className={`text-[11px] ${tx.status === "Pago" ? t.emeraldText : tx.status === "Atrasado" ? t.roseText : t.amberText}`}>{tx.kind === "fixed" ? "Fixa" : "Variável"} • Dia {tx.dueDay} • {tx.status}</p>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <span className="font-semibold tabular-nums">{formatMoney(tx.amount)}</span>
                          <button onClick={() => toggleTransactionPaid(tx)} className={`px-2 py-1 rounded-lg text-[11px] font-medium ${tx.status === "Pago" ? `bg-emerald-500/15 ${t.emeraldText}` : `bg-amber-500/15 ${t.amberText}`}`}>{tx.status === "Pago" ? "Pago ✓" : "Pagar"}</button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className={`border rounded-2xl p-5 space-y-3 ${t.card}`}>
                <div className="flex items-center justify-between"><h3 className="text-sm font-semibold">Limites por Categoria</h3><button type="button" onClick={() => setCatLimitsOpen(true)} className={`text-xs sm:text-sm font-medium hover:underline ${t.emeraldText}`}>Editar limites</button></div>
                <div className="space-y-3 max-h-[280px] overflow-y-auto pr-1">
                  {Object.entries(categoryBudgets).map(([cat, limit]) => {
                    const spent = monthTransactions.filter((tx) => tx.kind === "variable" && tx.category === cat).reduce((s, tx) => s + Number(tx.amount || 0), 0);
                    const safeLimit = Number(limit || 0);
                    const pct = safeLimit > 0 ? Math.min(100, (spent / safeLimit) * 100) : 0;
                    const over = safeLimit > 0 && spent > safeLimit;
                    return (
                      <div key={cat} className="space-y-1">
                        <div className="flex justify-between items-center text-xs">
                          <span className="flex items-center gap-1.5 font-medium">{cat}</span>
                          <span className={`tabular-nums ${over ? `${t.roseText} font-semibold` : t.muted}`}>{formatMoney(spent)} / {formatMoney(limit)}</span>
                        </div>
                        <div className={`h-1.5 w-full rounded-full overflow-hidden ${isDark ? "bg-[#1B2420]" : "bg-slate-200"}`}>
                          <div className={`h-full rounded-full ${over ? "bg-rose-500" : pct > 80 ? "bg-amber-400" : "bg-emerald-500"}`} style={{ width: `${pct}%` }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className={`border rounded-2xl p-5 space-y-3 ${t.card}`}>
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold">Metas & Cofrinho</h3>
                  <button onClick={() => setActiveTab("planning")} className={`text-xs hover:underline ${t.emeraldText}`}>Gerenciar</button>
                </div>
                <div className="space-y-2.5">
                  {planning.slice(0, 4).map((item) => {
                    const pct = Math.min(100, (Number(item.current) / Math.max(1, Number(item.target))) * 100);
                    return (
                      <div key={item.id} className={`p-2.5 rounded-xl border text-xs space-y-1.5 ${t.surface}`}>
                        <div className="flex justify-between"><span className="font-medium truncate pr-2">{item.title}</span><span className={`tabular-nums ${t.emeraldText}`}>{pct.toFixed(0)}%</span></div>
                        <div className={`h-1.5 w-full rounded-full overflow-hidden ${isDark ? "bg-[#0F1412]" : "bg-slate-200"}`}>
                          <div className="h-full bg-emerald-500 rounded-full" style={{ width: `${pct}%` }} />
                        </div>
                      </div>
                    );
                  })}
                  {planning.length === 0 && <p className={`text-xs py-4 ${t.faint}`}>Nenhuma meta cadastrada ainda.</p>}
                </div>
              </div>
            </section>
          </>
        )}

        {activeTab === "transactions" && (
          <section className="space-y-4">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3">
              <div className={`border rounded-xl p-3 sm:p-4 ${t.card}`}><span className="text-xs sm:text-sm font-semibold truncate">Total Ganhos</span><p className={`text-base sm:text-lg font-bold tabular-nums ${t.emeraldText}`}>{formatMoney(monthSummary.incomeRealized)}</p><span className={`text-[10px] sm:text-[11px] ${t.faint}`}>Previsto: {formatMoney(monthSummary.incomePlanned)}</span></div>
              <div className={`border rounded-xl p-3 sm:p-4 ${t.card}`}><span className="text-xs sm:text-sm font-semibold truncate">Despesas Fixas</span><p className={`text-base sm:text-lg font-bold tabular-nums ${t.amberText}`}>{formatMoney(monthSummary.fixedRealized)}</p><span className={`text-[10px] sm:text-[11px] ${t.faint}`}>Previsto: {formatMoney(monthSummary.fixedPlanned)}</span></div>
              <div className={`border rounded-xl p-3 sm:p-4 ${t.card}`}><span className="text-xs sm:text-sm font-semibold truncate">Despesas Variáveis</span><p className={`text-base sm:text-lg font-bold tabular-nums ${t.roseText}`}>{formatMoney(monthSummary.variableRealized)}</p><span className={`text-[10px] sm:text-[11px] ${t.faint}`}>Lançado: {formatMoney(monthSummary.variablePlanned)}</span></div>
              <div className={`border rounded-xl p-3 sm:p-4 ${t.card}`}><span className="text-xs sm:text-sm font-semibold truncate">Balanço ({MONTHS[selectedMonth]})</span><p className={`text-base sm:text-lg font-bold tabular-nums ${monthSummary.balanceRealized >= 0 ? t.emeraldText : t.roseText}`}>{formatMoney(monthSummary.balanceRealized)}</p><span className={`text-[10px] sm:text-[11px] ${t.faint}`}>Projeção: {formatMoney(monthSummary.balanceProjected)}</span></div>
            </div>

            <div className={`border rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3 ${t.card}`}>
              <div className="flex flex-wrap items-center gap-2">
                {[{ id: "all", label: "Todos" }, { id: "income", label: "Ganhos" }, { id: "fixed", label: "Fixas" }, { id: "variable", label: "Variáveis" }, { id: "card", label: "Cartões" }].map((f) => (
                  <button key={f.id} onClick={() => setKindFilter(f.id)} className={`px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-medium border transition ${kindFilter === f.id ? t.pillActive : t.pillInactive}`}>{f.label}</button>
                ))}
                {isSharedMode && (
                  <button onClick={() => setOnlyPartnerFilter((v) => !v)} className={`px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-medium border transition ${onlyPartnerFilter ? "bg-emerald-500/15 border-emerald-500/60 text-emerald-400 shadow-[0_0_12px_rgba(16,185,129,0.25)]" : t.pillInactive}`}>
                    De {partnerUser.name}
                  </button>
                )}
              </div>
              <input type="text" placeholder="Buscar..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} className={`border rounded-lg px-4 py-1.5 text-xs w-full sm:w-56 ${t.input}`} />
            </div>

            <div className={`border rounded-2xl overflow-hidden ${t.card}`}>
              <div className="max-h-[65vh] min-h-[280px] overflow-auto fs-x-scroll overflow-auto w-full max-w-full overflow-auto">
                <table className="min-w-[860px] w-full text-left border-collapse">
                  <thead className="sticky top-0 z-10 bg-[#121916]">
                    <tr className={`border-b text-[11px] uppercase tracking-wider ${t.divider} ${t.muted}`}>
                      <th className="py-3 px-4">Descrição</th><th className="py-3 px-3.5">Bloco</th><th className="py-3 px-3.5">Venc.</th><th className="py-3 px-3.5">Pagamento</th>
                      {isSharedMode && <th className="py-3 px-3.5">Resp.</th>}
                      <th className="py-3 px-3.5">Status</th><th className="py-3 px-4 text-right">Valor</th><th className="py-3 px-4 text-right">Ações</th>
                    </tr>
                  </thead>
                  <tbody className={`divide-y text-xs ${t.divider}`}>
                    {filteredTransactions.length === 0 ? (
                      <tr><td colSpan={isSharedMode ? 9 : 8} className={`py-10 text-center ${t.faint}`}>{onlyPartnerFilter ? `Nenhum lançamento de ${partnerUser.name} neste mês.` : "Nenhum lançamento neste mês."}</td></tr>
                    ) : filteredTransactions.map((tx) => {
                        const isPaid = tx.status === "Pago" || tx.status === "Recebido";
                        return (
                      <tr key={tx.id} className={isPaid ? "opacity-55" : ""}>
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-2">
                            {isSharedMode && (tx.visibility === "private" ? <Lock className={`w-3.5 h-3.5 ${t.faint}`} /> : <Globe className={`w-3.5 h-3.5 ${t.emeraldText}`} />)}
                            <CategoryIcon name={tx.category} /><div><p className={`font-medium ${isPaid ? "line-through text-zinc-400" : ""}`}>{tx.description}</p><p className={`text-[11px] ${t.muted}`}>
                              {tx.category} {tx.installmentLabel ? `• ${tx.installmentLabel}` : ""}
                              <span className="md:hidden"> • {tx.kind === "income" ? "—" : `Dia ${tx.dueDay || 10}`} • {(tx.paymentMethod || "—").replace("Cartão: ", "Cartão ")}</span>
                            </p></div>
                          </div>
                        </td>
                        <td className="py-3 px-3.5">
                          {(() => {
                            const isCard = (tx.paymentMethod || "").startsWith("Cartão:") || (tx.paymentMethod || "").includes("Cartão");
                            if (isCard) {
                              return <span className="px-2 py-0.5 rounded-md text-[11px] bg-sky-500/10 text-sky-400">Cartão</span>;
                            }
                            return (
                              <span className={`px-2 py-0.5 rounded-md text-[11px] ${tx.kind === "income" ? `bg-emerald-500/10 ${t.emeraldText}` : tx.kind === "fixed" ? `bg-amber-500/10 ${t.amberText}` : `bg-rose-500/10 ${t.roseText}`}`}>
                                {tx.kind === "income" ? "Ganho" : tx.kind === "fixed" ? "Fixa" : "Variável"}
                              </span>
                            );
                          })()}
                        </td>
                        <td className={`py-3 px-3.5 ${t.muted}`}>{tx.kind === "income" ? "—" : `Dia ${tx.dueDay || 10}`}</td>
                        <td className={`py-3 px-3.5 ${t.muted}`}>{(tx.paymentMethod || "").startsWith("Cartão:") ? <span className="inline-flex items-center gap-1.5"><BankLogo name={tx.paymentMethod} /><span>{tx.paymentMethod.replace("Cartão: ", "")}</span></span> : (tx.paymentMethod || "—")}</td>
                        {isSharedMode && <td className="py-3 px-3.5">{tx.authorName}</td>}
                        <td className="py-3 px-3.5">
                          <button onClick={() => toggleTransactionPaid(tx)} className={`px-2.5 py-1 rounded-full text-[11px] font-medium ${tx.status === "Pago" || tx.status === "Recebido" ? `bg-emerald-500/15 ${t.emeraldText}` : tx.status === "Atrasado" ? `bg-rose-500/15 ${t.roseText}` : `bg-amber-500/15 ${t.amberText}`}`}>{tx.status}</button>
                        </td>
                        <td className={`py-3 px-4 text-right font-semibold tabular-nums ${tx.kind === "income" ? t.emeraldText : ""} ${isPaid ? "line-through text-zinc-400" : ""}`}>{tx.kind === "income" ? "+" : "-"}{formatMoney(tx.amount)}</td>
                        <td className="py-3 px-4 text-right">
                          <div className="inline-flex items-center gap-1">
                            <button onClick={() => setHistoryTx(tx)} className={`p-2 min-w-[36px] min-h-[36px] inline-flex items-center justify-center rounded-lg ${t.muted}`}><History className="w-3.5 h-3.5" /></button>
                            <button onClick={() => openEditModal(tx)} className={`p-1.5 rounded-lg ${t.muted}`}><Edit3 className="w-3.5 h-3.5" /></button>
                            <button onClick={() => deleteTransaction(tx)} className={`p-2 min-w-[36px] min-h-[36px] inline-flex items-center justify-center rounded-lg ${t.roseText}`}><Trash2 className="w-3.5 h-3.5" /></button>
                          </div>
                        </td>
                      </tr>
                        );
                      })}
                  </tbody>
                </table>
              </div>
            </div>
          </section>
        )}

        {activeTab === "shared" && isSharedMode && (
          <section className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <div className="space-y-4">
              <div className={`border rounded-2xl p-5 space-y-3 ${t.card}`}>
                {incomingJoinReq && (
                  <div className="mb-3 p-3.5 rounded-xl border border-emerald-500/40 bg-emerald-500/10 space-y-2.5">
                    <p className="text-xs font-bold text-emerald-300">
                      {incomingJoinReq.requester_name} quer conectar a conta com a sua!
                    </p>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={respondingJoin}
                        onClick={() => handleRespondJoinRequest(false)}
                        className="flex-1 h-9 rounded-xl border border-rose-500/40 bg-rose-500/10 text-rose-300 text-xs font-bold cursor-pointer"
                      >
                        Recusar
                      </button>
                      <button
                        type="button"
                        disabled={respondingJoin}
                        onClick={() => handleRespondJoinRequest(true)}
                        className="flex-1 h-9 rounded-xl bg-emerald-500 text-[#0F1412] text-xs font-extrabold cursor-pointer"
                      >
                        Aceitar conexão
                      </button>
                    </div>
                  </div>
                )}
                <h2 className="text-sm font-semibold flex items-center gap-2"><ShieldCheck className={`w-4 h-4 ${t.emeraldText}`} />Conectar Outro Celular (Casal)</h2>
                <p className={`text-xs ${t.muted}`}>Para sua esposa/parceiro acessar os mesmos lançamentos no celular dela, peça para ela criar a própria conta e digitar este código na aba Casal:</p>
                <div className="mb-1.5 flex items-center justify-between gap-2 text-[11px]">
                  <span className={`${t.muted}`}>
                    {(workspace.members || []).length > 1
                      ? "Código deste espaço compartilhado:"
                      : "Seu código exclusivo de convite:"}
                  </span>
                  {(workspace.members || []).length > 1 && (
                    <span className="px-2 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 text-[10px] font-bold shrink-0">
                      Casal ativo ({workspace.members.length})
                    </span>
                  )}
                </div>
                <div className={`flex items-center justify-between border rounded-xl px-3.5 py-2 ${t.surface}`}>
                  <code className={`text-xs sm:text-sm font-mono font-bold ${t.emeraldText}`}>{workspace.inviteCode || "Carregando..."}</code>
                  <button
                    onClick={() => {
                      if (!workspace.inviteCode) return;
                      navigator.clipboard?.writeText(workspace.inviteCode);
                      setCopiedInvite(true);
                      setTimeout(() => setCopiedInvite(false), 2000);
                    }}
                    className="flex items-center gap-1 text-xs"
                  >
                    {copiedInvite ? <Check className={`w-3.5 h-3.5 ${t.emeraldText}`} /> : <Copy className="w-3.5 h-3.5" />}
                    {copiedInvite ? "Copiado" : "Copiar código"}
                  </button>
                </div>
                <form onSubmit={handleJoinPartner} className="pt-2 space-y-2 border-t border-dashed border-[#EFE3CF]/15">
                  <label className={`text-[11px] ${t.muted}`}>Ou entre no espaço de outra pessoa com o código dela:</label>
                  <div className="flex gap-2">
                    <input type="text" placeholder="Ex.: FIN-A1B2C3" value={joinCodeInput} onChange={(e) => setJoinCodeInput(e.target.value)} className={`flex-1 border rounded-xl px-4 py-1.5 text-xs ${t.input}`} />
                    <button type="submit" className="h-10 sm:h-11 px-6 min-w-[96px] rounded-xl bg-emerald-500 hover:bg-emerald-400 text-[#0F1412] text-xs sm:text-sm font-extrabold whitespace-nowrap shrink-0 inline-flex items-center justify-center transition cursor-pointer">Entrar</button>
                  </div>
                </form>
                {outgoingJoinReq && (
                  <div className="mt-3 p-3 rounded-xl border border-amber-500/30 bg-amber-500/10 flex items-center justify-between gap-2 text-xs">
                    <span className="text-amber-200 font-medium">
                      Solicitação enviada! Aguardando a outra pessoa aceitar...
                    </span>
                    <button
                      type="button"
                      onClick={async () => {
                        try {
                          await supabase.from("workspace_join_requests").delete().eq("id", outgoingJoinReq.id);
                        } catch {}
                        setOutgoingJoinReq(null);
                      }}
                      className="px-2.5 py-1 rounded-lg border border-amber-400/30 text-[11px] font-bold text-amber-300 cursor-pointer shrink-0"
                    >
                      Cancelar
                    </button>
                  </div>
                )}

                {((workspace.members || []).length > 1 || transactions.some((x) => x?.authorId && String(x.authorId) !== String(currentUser?.id)) || planning.some((x) => x?.authorId && String(x.authorId) !== String(currentUser?.id))) && (
                  <div className="pt-3 border-t border-dashed border-rose-500/25">
                    <button
                      type="button"
                      onClick={() => setLeaveWorkspaceOpen(true)}
                      className="w-full h-10 px-4 rounded-xl border border-rose-500/40 bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 text-xs font-bold inline-flex items-center justify-center gap-2 transition cursor-pointer"
                    >
                      <Unlink size={14} />
                      <span>Desconectar conta compartilhada</span>
                    </button>
                  </div>
                )}
              </div>

              
            </div>

            <div className={`lg:col-span-2 border rounded-2xl p-5 ${t.card}`}>
              <h2 className="text-sm font-semibold mb-4">Feed em Tempo Real</h2>
              <div className="space-y-2.5 max-h-[500px] overflow-y-auto">
                {activities.length === 0 ? (
                  <p className={`text-xs ${t.faint}`}>Alterações feitas por outro aparelho aparecerão aqui em tempo real.</p>
                ) : activities.map((act) => (
                  <div key={act.id} className={`p-3 rounded-xl border text-xs ${t.surface}`}>
                    <span className="font-semibold">{act.actorName}</span> <span className={t.muted}>{act.action}</span> <span className="font-medium">{act.target}</span>
                  </div>
                ))}
              </div>
            </div>
          </section>
        )}

        {activeTab === "cards" && (
          <Suspense fallback={<div className="py-12 text-center text-xs">Carregando cartões...</div>}>
            <CardsTab
              selectedMonth={selectedMonth} selectedYear={selectedYear} MONTHS={MONTHS} CATEGORIES={CATEGORIES} availableYears={availableYears}
              allTransactions={visibleTransactions} cardTransactions={cardTransactions} cardSummaryByBank={cardSummaryByBank}
              cardFilter={cardFilter} setCardFilter={setCardFilter} cardForm={cardForm} setCardForm={setCardForm}
              cardLimits={cardLimits} onSaveCardLimits={(next) => saveAllBudgets(categoryBudgets, next)}
              onSaveCardPurchase={handleSaveCardPurchase} onPayCardInvoice={handlePayCardInvoice}
              onTogglePaid={toggleTransactionPaid} onEditTx={openEditModal} onDeleteTx={deleteTransaction}
              isDark={isDark} t={t} formatMoney={formatMoney}
            />
          </Suspense>
        )}

        {activeTab === "planning" && (
          <section className="space-y-4">
            <div className={`border rounded-2xl p-5 flex flex-wrap items-center justify-between gap-3 ${t.card}`}>
              <div><h2 className="text-sm font-semibold">Saldo Positivo em {MONTHS[selectedMonth]}</h2><p className={`text-xs ${t.muted}`}>Aporte a sobra do mês em Metas, Dívidas ou Cofrinho.</p></div>
              <span className={`text-xl font-bold tabular-nums ${monthSummary.balanceRealized >= 0 ? t.emeraldText : t.roseText}`}>{formatMoney(monthSummary.balanceRealized)}</span>
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              <form onSubmit={handleAddPlanItem} className={`border rounded-2xl p-5 space-y-3 h-fit ${t.card}`}>
                <h3 className="text-sm font-semibold">Novo Objetivo / Dívida / Cofrinho</h3>
                <NiceSelect label="Tipo do Planejamento" value={planForm.kind} onChange={(v) => setPlanForm({ ...planForm, kind: v })} options={[{ value: "goal", label: "🎯 Meta" }, { value: "piggybank", label: "🐷 Cofrinho" }, { value: "debt", label: "💳 Dívida" }]} isDark={isDark} t={t} />
                <input type="text" placeholder="Título" value={planForm.title} onChange={(e) => setPlanForm({ ...planForm, title: e.target.value })} className={`w-full border rounded-xl px-3.5 py-2 text-xs ${t.input}`} required />
                <div className="grid grid-cols-2 gap-2">
                  <input type="number" step="0.01" placeholder="Alvo (R$)" value={planForm.target} onChange={(e) => setPlanForm({ ...planForm, target: e.target.value })} className={`border rounded-xl px-3.5 py-2 text-xs ${t.input}`} required />
                  <input type="number" step="0.01" placeholder="Atual (R$)" value={planForm.current} onChange={(e) => setPlanForm({ ...planForm, current: e.target.value })} className={`border rounded-xl px-3.5 py-2 text-xs ${t.input}`} />
                </div>
                <div>
                  <label className={`text-[11px] ${t.muted}`}>Prazo final (opcional — data limite para concluir)</label>
                  <input type="date" value={planForm.dueDate} onChange={(e) => setPlanForm({ ...planForm, dueDate: e.target.value })} className={`w-full mt-1 border rounded-xl px-3.5 py-2 text-xs ${t.input}`} />
                </div>
                <button type="submit" className="w-full py-2.5 rounded-xl bg-emerald-500 text-[#0F1412] font-semibold text-xs">Adicionar</button>
              </form>
              <div className="lg:col-span-2 grid grid-cols-1 md:grid-cols-2 gap-4">
                {planning.map((item) => {
                  const pct = Math.min(100, (Number(item.current) / Math.max(1, Number(item.target))) * 100);
                  const isDebt = item.kind === "debt";
                  const customVal = planDeposits[item.id] || "";
                  return (
                    <div key={item.id} className={`relative overflow-hidden border rounded-2xl p-5 space-y-3 transition-all duration-200 hover:-translate-y-0.5 ${pct >= 100 ? "border-emerald-500/40" : ""} ${t.card}`}>
                      {pct >= 100 && (
                        <><CardFireworks /><div className="pointer-events-none absolute inset-0 flex items-center justify-center z-10">
                          <div className={`animate-stampPop border-4 rounded-xl px-4 py-1.5 font-black text-sm tracking-widest uppercase shadow-xl ${isDark ? "bg-[#0F1412]/80" : "bg-white/85"} ${item.kind === "piggybank" ? "border-amber-400 text-amber-400" : "border-emerald-500 text-emerald-400"}`}>
                            {isDebt ? "DÍVIDA QUITADA" : item.kind === "piggybank" ? "COFRINHO COMPLETO" : "META CONCLUÍDA"}
                          </div>
                        </div></>
                      )}
                      <div className="flex items-start justify-between">
                        <div>
                          <span className={`text-[10px] uppercase px-2 py-0.5 rounded-full ${isDebt ? `bg-rose-500/15 ${t.roseText}` : `bg-emerald-500/15 ${t.emeraldText}`}`}>{isDebt ? "💳 Dívida" : item.kind === "piggybank" ? "🐷 Cofrinho" : "🎯 Meta"}</span>
                          <h4 className="font-semibold text-sm mt-1.5">{item.title}</h4>
                        </div>
                        <button onClick={() => handleDeletePlanItem(item.id)} className={t.faint}><Trash2 className="w-4 h-4" /></button>
                      </div>
                      <div className="space-y-1">
                        <div className="flex justify-between text-xs tabular-nums"><span>{formatMoney(item.current)}</span><span className={t.muted}>{formatMoney(item.target)}</span></div>
                        <div className={`h-2 rounded-full overflow-hidden ${isDark ? "bg-[#1B2420]" : "bg-slate-200"}`}><div className={`h-full rounded-full ${isDebt ? "bg-rose-400" : "bg-emerald-500"}`} style={{ width: `${pct}%` }} /></div>
                      </div>
                      <div className="space-y-2 pt-1">
                        <div className="flex flex-wrap gap-1.5">
                          {[50, 100, 200, 500, 1000].map((val) => (
                            <button key={val} type="button" onClick={() => handleAllocateSurplus(item.id, val)} className={`px-2 py-1 rounded-lg border text-[11px] font-medium tabular-nums ${t.surface} hover:border-emerald-500/50`}>+R$ {val === 1000 ? "1.000" : val}</button>
                          ))}
                        </div>
                        <div className="flex gap-2">
                          <input type="number" step="0.01" min="0.01" placeholder="Outro valor (R$)" value={customVal} onChange={(e) => setPlanDeposits((prev) => ({ ...prev, [item.id]: e.target.value }))} className={`flex-1 min-w-0 border rounded-lg px-2.5 py-1.5 text-xs tabular-nums ${t.input}`} />
                          <button type="button" onClick={() => { const v = parseFloat(String(customVal).replace(",", ".")) || 0; if (v <= 0) { showToast("Digite um valor maior que zero."); return; } handleAllocateSurplus(item.id, v); setPlanDeposits((prev) => ({ ...prev, [item.id]: "" })); }} className="px-3.5 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-[#0F1412] font-semibold text-xs shrink-0">Aportar</button>
                        </div>
                        {monthSummary.balanceProjected > 0 && (
                          <button type="button" onClick={() => handleAllocateSurplus(item.id, monthSummary.balanceProjected * 0.25)} className={`w-full py-1.5 rounded-lg border text-[11px] font-medium ${t.surface} ${t.emeraldText}`}>Aportar 25% da sobra ({formatMoney(monthSummary.balanceProjected * 0.25)})</button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </section>
        )}

        {activeTab === "reports" && (
        <div className="space-y-6 animate-in fade-in">
          <div className={`border rounded-2xl p-4 sm:p-5 flex flex-wrap items-center gap-3 ${t.card}`}>
            <button
              type="button"
              onClick={handleExportPdf}
              style={{ height: "42px", minHeight: "42px" }}
              className="flex-1 min-w-[130px] h-[42px] px-4 rounded-xl border border-white/10 bg-white/5 hover:bg-white/10 text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 transition cursor-pointer"
            >
              <Printer size={16} className="shrink-0 opacity-85" />
              <span>PDF</span>
            </button>
            <button
              type="button"
              onClick={handleExportCsv}
              style={{ height: "42px", minHeight: "42px" }}
              className="flex-1 min-w-[130px] h-[42px] px-4 rounded-xl border border-white/10 bg-white/5 hover:bg-white/10 text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 transition cursor-pointer"
            >
              <Download size={16} className="shrink-0 opacity-85" />
              <span>Exportar CSV</span>
            </button>
            <button
              type="button"
              onClick={() => setImportOpen(true)}
              style={{ height: "42px", minHeight: "42px" }}
              className="flex-1 min-w-[130px] h-[42px] px-4 rounded-xl border border-white/10 bg-white/5 hover:bg-white/10 text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 transition cursor-pointer"
            >
              <Upload size={16} className="shrink-0 opacity-85" />
              <span>Importar CSV</span>
            </button>
          </div>

          {/* Resumo Anual Consolidado */}
          <AnnualSummaryCard year={selectedYear} summary={yearSummary} t={t} formatMoney={formatMoney} />

          {/* Gráficos de Relatório */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className={`border rounded-2xl p-5 space-y-4 ${t.card}`}>
              <h3 className="text-sm font-bold">Evolução Mensal ({selectedYear})</h3>
              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <ComposedChart data={annualSeries}>
                    <CartesianGrid strokeDasharray="3 3" stroke={isDark ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.08)"} />
                    <XAxis dataKey="name" stroke={isDark ? "#A1A1AA" : "#71717A"} fontSize={10} interval={0} tickMargin={3} tickLine={false} padding={{ left: 4, right: 4 }} />
                    <YAxis stroke={isDark ? "#A1A1AA" : "#71717A"} fontSize={11} tickFormatter={(v) => `R$ ${v >= 1000 ? (v/1000).toFixed(0) + 'k' : v}`} />
                    <Tooltip contentStyle={{ backgroundColor: isDark ? "#121916" : "#ffffff", borderColor: isDark ? "#2A3832" : "#e4e4e7", borderRadius: 12, color: isDark ? "#EAE6DC" : "#18181b", fontSize: 12 }} formatter={(val) => formatMoney(val)} />
                    <Legend wrapperStyle={{ fontSize: "13px", paddingTop: "8px" }} iconSize={14} iconType="circle" formatter={(value) => <span style={{ fontSize: "13px", fontWeight: 600 }}>{value}</span>} />
                    <Bar dataKey="Ganhos" fill="#10B981" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="Fixas" fill="#F59E0B" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="Variáveis" fill="#06B6D4" radius={[4, 4, 0, 0]} />
                    <Line type="monotone" dataKey="Balanço" stroke="#34D399" strokeWidth={2} dot={{ r: 3 }} />
                  </ComposedChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className={`border rounded-2xl p-5 space-y-4 ${t.card}`}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-bold">Gastos por Categoria ({MONTHS[selectedMonth]}/{selectedYear})</h3>
                  <p className={`text-[11px] ${t.muted}`}>Filtro: {reportChartFilter === "all" ? "Todas" : reportChartFilter === "fixed" ? "Fixas" : "Variáveis"}</p>
                </div>
                <div className="flex gap-1">
                  {[
                    { id: "all", label: "Todas" },
                    { id: "fixed", label: "Fixas" },
                    { id: "variable", label: "Variáveis" }
                  ].map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setReportChartFilter(opt.id)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition ${reportChartFilter === opt.id ? t.pillActive : t.pillInactive}`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
              <div className="h-72 w-full flex items-center justify-center">
                {categoryBreakdown.length === 0 ? (
                  <p className="text-xs text-zinc-500">Nenhum gasto registrado neste mês.</p>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie data={categoryBreakdown} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={85} innerRadius={45} label={({ name, percent }) => `${name} (${(percent * 100).toFixed(0)}%)`} labelLine={false} fontSize={10} activeIndex={selectedPieIndex} activeShape={renderActivePieShape} onClick={(_, idx) => setSelectedPieIndex(prev => prev === idx ? -1 : idx)} style={{ cursor: "pointer" }} labelLine={false} fontSize={10}>
                        {categoryBreakdown.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip contentStyle={{ backgroundColor: isDark ? "#121916" : "#ffffff", borderColor: isDark ? "#2A3832" : "#e4e4e7", borderRadius: 12, color: isDark ? "#EAE6DC" : "#18181b", fontSize: 12 }} labelStyle={{ color: isDark ? "#EAE6DC" : "#18181b", fontSize: 11 }} itemStyle={{ color: isDark ? "#EAE6DC" : "#18181b", fontSize: 12 }} formatter={(val, name) => [formatMoney(val), name]} />
                    </PieChart>
                  

</ResponsiveContainer>
                )}
              

</div>
            </div>
          </div>
        
          {/* Evolução do Patrimônio (últimos 12 meses) */}
          <div className={`border rounded-2xl p-5 space-y-4 ${t.card}`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold">Evolução do Patrimônio (últimos 12 meses)</h3>
                <p className={`text-[11px] ${t.muted}`}>Barras: saldo do mês • Linha: saldo acumulado</p>
              </div>
              <span className="text-xs font-bold text-emerald-400">
                Acumulado: {formatMoney(patrimonySeries[patrimonySeries.length - 1]?.Acumulado || 0)}
              </span>
            </div>
            <div className="h-64 sm:h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart data={patrimonySeries}>
                  <CartesianGrid strokeDasharray="3 3" stroke={isDark ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.08)"} />
                  <XAxis dataKey="name" stroke={isDark ? "#A1A1AA" : "#71717A"} fontSize={10} interval={0} angle={-30} textAnchor="end" height={50} />
                  <YAxis stroke={isDark ? "#A1A1AA" : "#71717A"} fontSize={11} tickFormatter={(v) => `R$ ${Math.abs(v) >= 1000 ? (v / 1000).toFixed(0) + "k" : v}`} />
                  <Tooltip contentStyle={{ backgroundColor: isDark ? "#121916" : "#ffffff", borderColor: isDark ? "#2A3832" : "#e4e4e7", borderRadius: 12, color: isDark ? "#EAE6DC" : "#18181b", fontSize: 12 }} formatter={(val) => formatMoney(val)} />
                  <Legend wrapperStyle={{ fontSize: "13px", paddingTop: "8px" }} iconSize={14} iconType="circle" formatter={(value) => <span style={{ fontSize: "13px", fontWeight: 600 }}>{value}</span>} />
                  <Bar dataKey="Saldo" fill="#38BDF8" radius={[4, 4, 0, 0]} />
                  <Line type="monotone" dataKey="Acumulado" stroke="#10B981" strokeWidth={2.5} dot={{ r: 3 }} />
                </ComposedChart>
              </ResponsiveContainer>
            </div>
          </div>
</div>
      )}
      </main>

      {/* Navegação Inferior Mobile Limpa (sem botão flutuante cobrindo a tela!) */}
      <nav className={`no-print md:hidden fixed bottom-0 inset-x-0 z-30 backdrop-blur-md border-t flex justify-around py-2 ${t.navMobile}`}>
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          const iconColor = active ? "text-emerald-400" : (NAV_ICON_COLORS[item.id] || "text-zinc-400");
          return (
            <button key={item.id} onClick={() => switchTab(item.id)} className={`flex flex-col items-center gap-0.5 text-[10px] px-2 py-1 relative ${active ? `${t.emeraldText} font-semibold` : t.muted}`}>
              <Icon className={`w-4 h-4 ${iconColor}`} /><span>{item.label}</span>
              {item.badge > 0 && <span className="absolute top-0 right-1 w-2 h-2 rounded-full bg-amber-400" />}
            </button>
          );
        })}
      </nav>

      {/* Modal Ajuda para Permissões de Notificação */}
      {pushHelpOpen && (
        <div className="no-print fixed inset-0 z-[60] bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className={`w-full max-w-sm border rounded-2xl p-5 space-y-3 ${t.card}`}>
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold flex items-center gap-2"><Bell className={`w-4 h-4 ${t.amberText}`} />Como ativar os avisos</h3>
              <button onClick={() => setPushHelpOpen(false)} className={t.muted}><X className="w-4 h-4" /></button>
            </div>
            <div className={`text-xs space-y-2 ${t.muted}`}>
              <p>O navegador bloqueou as notificações anteriormente ou ainda não permite neste modo.</p>
              <p><strong>No Android (Chrome):</strong> toque no ícone ao lado do endereço do site lá em cima → <strong>Permissões</strong> → <strong>Notificações</strong> → marque <strong>Permitir</strong>.</p>
              <p><strong>No iPhone:</strong> instale pela opção <em>Adicionar à Tela de Início</em> no Safari e libere nos Ajustes do iPhone.</p>
              <p className={t.emeraldText}>Mesmo sem isso, o Sininho (🔔) e o alerta no topo continuam avisando 3 dias antes!</p>
            </div>
            <button onClick={() => setPushHelpOpen(false)} className="w-full py-2.5 rounded-xl bg-emerald-500 text-[#0F1412] font-bold text-xs">Entendi</button>
          </div>
        </div>
      )}

      {/* Modal de Configurações */}
      {settingsOpen && (
        <div className="no-print fixed inset-0 z-50 bg-black/65 backdrop-blur-sm flex items-stretch sm:items-center justify-center p-0 sm:p-4">
          <form onSubmit={handleSaveSettings} className={`w-full h-[100dvh] max-h-[100dvh] rounded-none border-0 p-4 space-y-4 overflow-y-auto overflow-x-hidden sm:h-auto sm:max-h-[88vh] sm:max-w-3xl lg:max-w-4xl sm:rounded-2xl sm:border sm:p-6 ${t.card}`}>
            <div className="overflow-x-hidden flex items-center justify-between">
              <div className="flex items-center gap-2"><Settings className={`w-4 h-4 ${t.emeraldText}`} /><h3 className="text-sm font-bold">Configurações</h3></div>
              <button type="button" onClick={() => setSettingsOpen(false)} className={t.muted}><X className="w-5 h-5" /></button>
            </div>
            <div className="space-y-4 w-full min-w-0">
              <ProfileSettingsCard
              currentUser={currentUser}
              session={session}
              supabase={supabase}
              isDark={isDark}
              showToast={showToast}
             settings={settings} />
              <CurrencyRatesCard isDark={isDark} />
              <div className={`border rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${isDark ? "bg-[#151D1A] border-[#26342E]" : "bg-white border-zinc-200"}`}>
                <div className="min-w-0">
                  <h4 className="text-xs sm:text-sm font-bold">Aviso de conta a vencer</h4>
                  <p className="text-[11px] opacity-65">Escolha com quantos dias de antecedência deseja receber o alerta.</p>
                </div>
                <div className="w-full sm:w-44 shrink-0">
                  <FinanSyncSelect
                    value={dueAlertDays}
                    onChange={(e) => handleChangeDueAlertDays(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl border text-xs font-bold focus:outline-none"
                  >
                    <option value="0">No dia do vencimento</option>
                    <option value="1">1 dia antes</option>
                    <option value="2">2 dias antes</option>
                    <option value="3">3 dias antes</option>
                    <option value="5">5 dias antes</option>
                    <option value="7">7 dias antes</option>
                    <option value="10">10 dias antes</option>
                    <option value="15">15 dias antes</option>
                    <option value="30">30 dias antes</option>
                  </FinanSyncSelect>
                  <button
                    type="button"
                    onClick={() => {
                      const count = checkAndNotifyUpcomingDueBills(true);
                      if (count > 0) {
                        showToast?.(`${count} alerta(s) de conta a vencer disparado(s)!`);
                      } else {
                        showToast?.("Nenhuma conta a vencer no prazo configurado.");
                      }
                    }}
                    className="mt-2 w-full h-8 rounded-lg border border-emerald-500/30 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-300 text-[11px] font-bold transition cursor-pointer"
                  >
                    Testar Alertas Agora
                  </button>
                </div>
              </div>
              {bioSupported && (
                <div className={`border rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${isDark ? "bg-[#151D1A] border-[#26342E]" : "bg-white border-zinc-200"}`}>
                  <div className="min-w-0 flex items-center gap-3">
                    <div className="w-9 h-9 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 flex items-center justify-center shrink-0">
                      <Fingerprint size={18} />
                    </div>
                    <div className="min-w-0">
                      <h4 className="text-xs sm:text-sm font-bold">Acesso por Digital</h4>
                      <p className="text-[11px] opacity-65">
                        {bioEnabledEmail ? "Digital ativa neste aparelho." : "Entre mais rápido usando a digital do telefone."}
                      </p>
                    </div>
                  </div>
                  {bioEnabledEmail ? (
                    <button
                      type="button"
                      onClick={async () => {
                        await disableBiometricLogin();
                        setBioEnabledEmail("");
                        showToast?.("Acesso por digital desativado.");
                      }}
                      className="h-9 px-3.5 rounded-xl border border-rose-500/40 bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 text-xs font-bold cursor-pointer shrink-0"
                    >
                      Desativar digital
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setBioEnrollOpen(true)}
                      className="h-9 px-3.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-[#0F1412] text-xs font-extrabold cursor-pointer shrink-0"
                    >
                      Habilitar digital
                    </button>
                  )}
                </div>
              )}
            </div>

            <div className={`p-3 rounded-xl border flex items-center justify-between text-xs ${t.surface}`}>
              <div><p className={`text-[11px] ${t.muted}`}>Conectado como</p><p className="font-semibold">{session.user.email}</p></div>
              <button type="button" onClick={handleLogout} className={`flex items-center gap-1 px-3 py-1.5 rounded-lg border border-rose-500/30 ${t.roseText}`}><LogOut className="w-3.5 h-3.5" />Sair</button>
            </div>

            <div className="space-y-2">
              <label className={`text-xs font-semibold uppercase tracking-wider ${t.muted}`}>Aparência e Cores</label>
              <div className="grid grid-cols-3 gap-2">
                {[{ id: "dark", label: "Escuro", icon: Moon }, { id: "light", label: "Claro", icon: Sun }, { id: "system", label: "Sistema", icon: Monitor }].map((opt) => {
                  const Icon = opt.icon;
                  return (
                    <button key={opt.id} type="button" onClick={() => setProfileDraft((p) => ({ ...p, theme: opt.id }))} className={`py-2.5 px-3 rounded-xl border text-xs font-medium flex items-center justify-center gap-1.5 ${profileDraft.theme === opt.id ? t.pillActive : t.pillInactive}`}>
                      <Icon className="w-3.5 h-3.5" /><span>{opt.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            

            <div className={`p-4 rounded-2xl border space-y-3 ${t.surface}`}>
              <div className="flex items-start gap-2.5">
                <ShieldCheck className={`w-4 h-4 shrink-0 mt-0.5 ${t.emeraldText}`} />
                <div className="text-xs space-y-1">
                  <p className="font-semibold">Privacidade e</p>
                  <p className={t.muted}>Seus dados ficam protegidos na sua conta. Quem abrir o link do aplicativo em outro celular cria uma conta própria e <strong>nunca vê suas informações</strong>.</p>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button type="button" onClick={() => setProfileDraft((p) => ({ ...p, usageMode: "individual" }))} className={`py-2 px-3 rounded-xl border text-xs font-medium ${profileDraft.usageMode === "individual" ? t.pillActive : t.pillInactive}`}>Uso Individual</button>
                <button type="button" onClick={() => setProfileDraft((p) => ({ ...p, usageMode: "shared" }))} className={`py-2 px-3 rounded-xl border text-xs font-medium ${profileDraft.usageMode === "shared" ? t.pillActive : t.pillInactive}`}>Modo Casal</button>
              </div>
              <button type="button" onClick={() => { navigator.clipboard?.writeText(`${window.location.origin}${window.location.pathname}`); setCopiedAppLink(true); setTimeout(() => setCopiedAppLink(false), 2500); showToast("Link do aplicativo copiado!"); }} className={`w-full py-2 px-3 rounded-xl border text-xs font-medium flex items-center justify-center gap-1.5 ${t.card}`}>
                {copiedAppLink ? <><Check className={`w-3.5 h-3.5 ${t.emeraldText}`} /><span>Link copiado!</span></> : <><Share2 className="w-3.5 h-3.5" /><span>Compartilhar link do aplicativo</span></>}
              </button>
            </div>

            <button type="submit" disabled={savingProfile} className="w-full py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-[#0F1412] font-bold text-xs flex items-center justify-center gap-2 transition disabled:opacity-60">
              {savingProfile && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>Salvar Configurações</span>
            </button>

            <div className="pt-6 border-t border-white/10 space-y-3">
              <div>
                <h4 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
                  Gerenciamento de Dados
                </h4>
                <p className="text-[11px] text-zinc-500">
                  Faça backup, restaure seus lançamentos ou limpe seus dados com segurança.
                </p>
              </div>

              <input
                ref={backupInputRef}
                type="file"
                accept=".json"
                onChange={handleRestoreBackup}
                className="hidden"
              />

              <p className={`text-[11px] ${t.muted}`}>
                {lastBackupAt
                  ? `Último backup: ${new Date(lastBackupAt).toLocaleString("pt-BR")}`
                  : "Nenhum backup feito ainda. Recomendamos fazer um backup periódico."}
              </p>

              <div className={`grid grid-cols-2 ${(transactions.length > 0 || planning.length > 0) ? "sm:grid-cols-4" : "sm:grid-cols-3 md:grid-cols-5"} gap-2.5`}>
                <button
                  type="button"
                  onClick={() => setImportOpen(true)}
                  className={`flex flex-col items-center justify-center gap-1.5 text-center min-h-[78px] px-2.5 py-3 rounded-xl border text-[11px] font-semibold leading-tight transition hover:bg-emerald-500/10 hover:border-emerald-500/40 cursor-pointer ${t.surface} ${t.emeraldText}`}
                >
                  <FileSpreadsheet size={20} className="shrink-0" />
                  <span>Importar CSV/OFX</span>
                </button>

                <button
                  type="button"
                  onClick={handleDownloadBackup}
                  className={`flex flex-col items-center justify-center gap-1.5 text-center min-h-[78px] px-2.5 py-3 rounded-xl border text-[11px] font-semibold leading-tight transition hover:bg-emerald-500/10 hover:border-emerald-500/40 cursor-pointer ${t.surface} ${t.emeraldText}`}
                >
                  <Download size={20} className="shrink-0" />
                  <span>Fazer Backup (.json)</span>
                </button>

                <button
                  type="button"
                  onClick={() => backupInputRef.current?.click()}
                  className={`flex flex-col items-center justify-center gap-1.5 text-center min-h-[78px] px-2.5 py-3 rounded-xl border text-[11px] font-semibold leading-tight transition hover:bg-white/5 cursor-pointer ${t.surface}`}
                >
                  <Upload size={20} className="shrink-0" />
                  <span>Restaurar (.json)</span>
                </button>

                {transactions.length === 0 && planning.length === 0 && (
                <button
                  type="button"
                  onClick={() => setImportOpen(true)}
                  className={`flex flex-col items-center justify-center gap-1.5 text-center min-h-[78px] px-2.5 py-3 rounded-xl border text-[11px] font-semibold leading-tight transition hover:bg-white/5 cursor-pointer ${t.surface}`}
                >
                  <Sparkles size={20} className="shrink-0" />
                  <span>Preencher Exemplos</span>
                </button>
                )}

                <button
                  type="button"
                  onClick={() => setConfirmClearOpen(true)}
                  className={`flex flex-col items-center justify-center gap-1.5 text-center min-h-[78px] px-2.5 py-3 rounded-xl border border-rose-500/30 bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 text-[11px] font-semibold leading-tight transition cursor-pointer ${(transactions.length > 0 || planning.length > 0) ? "" : "col-span-2 sm:col-span-1"}`}
                >
                  <Trash2 size={20} className="shrink-0" />
                  <span>Zerar Lançamentos</span>
                </button>
              </div>
            </div>

            <div className="pt-4 border-t border-rose-500/20 space-y-2.5">
              <div>
                <h4 className="text-xs font-semibold uppercase tracking-wider text-rose-400">
                  Zona de Perigo
                </h4>
                <p className="text-[11px] opacity-70">
                  Exclui permanentemente sua conta e todos os seus dados no servidor, sem possibilidade de recuperação.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setDeleteAccountChecked(false);
                  setDeleteAccountOpen(true);
                }}
                className="w-full h-10 px-4 rounded-xl border border-rose-500/40 bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 text-xs font-bold inline-flex items-center justify-center gap-2 transition cursor-pointer"
              >
                <Trash2 size={15} />
                <span>Excluir minha conta e apagar tudo</span>
              </button>
            </div>

            <div className={`pt-4 border-t text-center space-y-1 ${t.divider}`}>
              <p className="text-xs font-semibold">FinanSync</p>
              <p className={`text-xs ${t.emeraldText} font-medium`}>Criado e desenvolvido por Iderval Lemos</p>
            <button
              type="button"
              onClick={() => setTutorialOpen(true)}
              className="mt-2 inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl border border-emerald-500/40 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 text-xs font-semibold transition cursor-pointer"
            >
              Ver tutorial do aplicativo
            </button>
            <p className="text-[11px] opacity-80 pt-1 leading-relaxed">
              Dúvidas, sugestões ou problemas técnicos? Fale com a nossa equipe:{" "}
              <a
                href="mailto:contato.finansync@gmail.com"
                className="text-emerald-400 hover:underline font-semibold"
              >
                contato.finansync@gmail.com
              </a>
            </p>
            </div>
          </form>
        </div>
      )}

      {confirmClearOpen && (
        <div className="no-print fixed inset-0 z-[60] bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className={`w-full max-w-sm border border-rose-500/30 rounded-2xl p-5 space-y-4 ${t.card}`}>
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-xl bg-rose-500/15 text-rose-400"><AlertTriangle className="w-5 h-5" /></div>
              <h3 className="text-sm font-bold">Zerar todos os lançamentos?</h3>
            </div>
            <p className={`text-xs ${t.muted}`}>Tem certeza que deseja zerar seus lançamentos? <strong>Não será possível recuperá-los</strong> depois de confirmar.</p>
            <div className="grid grid-cols-2 gap-2 pt-1">
              <button type="button" onClick={() => setConfirmClearOpen(false)} className={`py-2.5 rounded-xl border text-xs font-semibold ${t.surface}`}>Cancelar</button>
              <button type="button" onClick={confirmClearAllCloudData} className="py-2.5 rounded-xl bg-rose-500 hover:bg-rose-400 text-white text-xs font-bold">Sim, zerar tudo</button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Novo / Editar Lançamento com Mês, Ano e Quantidade de Meses */}
      {quickModalOpen && (
        <div className="no-print fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4">
          <form onSubmit={async (e) => {
            if (quickMode === "card") {
              const desc = String(cardForm?.description || "").trim();
              const amt = Number(String(cardForm?.amount || "").replace(",", ".")) || 0;
              if (!desc || amt <= 0) { e.preventDefault(); return; }
              if (editingTx) {
                await handleUpdateCardPurchase(e, editingTx);
              } else {
                await handleSaveCardPurchase(e);
              }
              setQuickModalOpen(false);
              setQuickMode("tx");
            } else {
              return handleSaveTransaction(e);
            }
          }} className={`w-full sm:max-w-lg border rounded-t-3xl sm:rounded-2xl p-5 space-y-4 max-h-[90vh] overflow-y-auto ${t.card}`}>
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold">{editingTx ? "Editar Lançamento" : "Novo Lançamento"}</h3>
              <button type="button" onClick={() => { setQuickModalOpen(false); setQuickMode("tx"); }} className={t.muted}><X className="w-5 h-5" /></button>
            </div>

            <div className="fs-seg-wrap p-1 rounded-2xl border grid grid-cols-4 gap-1">
              <button
                type="button"
                onClick={() => {
                  setQuickMode("tx");
                  setForm((prev) => ({ ...prev, kind: "income", status: prev.status === "Pago" ? "Recebido" : prev.status }));
                }}
                style={
                  quickMode === "tx" && form.kind === "income"
                    ? { backgroundColor: "#10B981", borderColor: "#34D399", color: "#0F1412" }
                    : undefined
                }
                className={`py-2 px-1.5 rounded-xl text-[11px] transition cursor-pointer flex items-center justify-center ${
                  quickMode === "tx" && form.kind === "income" ? "fs-tab-btn-income shadow-sm" : "fs-tab-btn-off"
                }`}
              >
                Ganho
              </button>
              <button
                type="button"
                onClick={() => {
                  setQuickMode("tx");
                  setForm((prev) => ({ ...prev, kind: "fixed", status: prev.status === "Recebido" ? "Pago" : prev.status }));
                }}
                style={
                  quickMode === "tx" && form.kind === "fixed"
                    ? { backgroundColor: "#F59E0B", borderColor: "#FBBF24", color: "#0F1412" }
                    : undefined
                }
                className={`py-2 px-1.5 rounded-xl text-[11px] transition cursor-pointer flex items-center justify-center ${
                  quickMode === "tx" && form.kind === "fixed" ? "fs-tab-btn-fixed shadow-sm" : "fs-tab-btn-off"
                }`}
              >
                Fixa
              </button>
              <button
                type="button"
                onClick={() => {
                  setQuickMode("tx");
                  setForm((prev) => ({ ...prev, kind: "variable", status: prev.status === "Recebido" ? "Pago" : prev.status }));
                }}
                style={
                  quickMode === "tx" && form.kind === "variable"
                    ? { backgroundColor: "#F43F5E", borderColor: "#FB7185", color: "#0F1412" }
                    : undefined
                }
                className={`py-2 px-1.5 rounded-xl text-[11px] transition cursor-pointer flex items-center justify-center ${
                  quickMode === "tx" && form.kind === "variable" ? "fs-tab-btn-variable shadow-sm" : "fs-tab-btn-off"
                }`}
              >
                Variável
              </button>
              {(true) && (
                <button
                  type="button"
                  onClick={() => setQuickMode("card")}
                  style={
                    quickMode === "card"
                      ? { backgroundColor: "#10B981", borderColor: "#34D399", color: "#0F1412" }
                      : undefined
                  }
                  className={`py-2 px-1.5 rounded-xl text-[11px] transition cursor-pointer flex items-center justify-center ${
                    quickMode === "card" ? "fs-tab-btn-card shadow-sm" : "fs-tab-btn-off"
                  }`}
                >
                  Cartões
                </button>
              )}
            </div>
            {quickMode === "card" ? (
              <QuickCardPurchaseFields
                cardForm={cardForm}
                setCardForm={setCardForm}
                cardLimits={cardLimits}
                onSaveCardLimits={(next) => saveAllBudgets(categoryBudgets, next)}
                onRequestAddCard={() => { setQuickModalOpen(false); setActiveTab("cards"); }}
                categories={CATEGORIES}
                availableYears={availableYears}
                selectedMonth={selectedMonth}
                selectedYear={selectedYear}
                isDark={isDark}
                formatMoney={formatMoney}
              />
            ) : (
              <QuickTxModalBody
                form={form}
                setForm={setForm}
                editingTx={editingTx}
                applyEditToSeries={applyEditToSeries}
                setApplyEditToSeries={setApplyEditToSeries}
                seriesCount={editingTx ? findSeriesMatches(editingTx).length : 0}
                categories={CATEGORIES}
                availableYears={availableYears}
                isSharedMode={isSharedMode}
                isDark={isDark}
                formatMoney={formatMoney}
              />
            )}
          </form>
        </div>
      )}

      {historyTx && (
        <div className="no-print fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className={`w-full max-w-md border rounded-2xl p-5 space-y-3 ${t.card}`}>
            <div className="flex items-center justify-between"><h3 className="text-sm font-bold">Histórico — {historyTx.description}</h3><button onClick={() => setHistoryTx(null)} className={t.muted}><X className="w-4 h-4" /></button></div>
            <div className="space-y-2 max-h-64 overflow-y-auto">
              {(historyTx.history || []).map((h, i) => (
                <div key={i} className={`p-2.5 rounded-xl border text-xs ${t.surface}`}>
                  <div className={`flex justify-between text-[10px] sm:text-[11px] ${t.faint}`}><span className={`font-semibold ${t.emeraldText}`}>{h.by} • {h.action}</span><span>{new Date(h.at).toLocaleString("pt-BR")}</span></div>
                  <p className="mt-0.5">{h.detail}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function KPICard({ title, value, subtitle, delta, tone, invertDelta = false, icon: Icon, t }) {
  const isPositive = invertDelta ? delta <= 0 : delta >= 0;
  const toneClasses = { emerald: `${t.emeraldText} bg-emerald-500/10 border-emerald-500/20`, amber: `${t.amberText} bg-amber-500/10 border-amber-500/20`, rose: `${t.roseText} bg-rose-500/10 border-rose-500/20` }[tone];
  return (
    <div className={`border rounded-2xl p-5 space-y-3 ${t.card}`}>
      <div className="flex items-center justify-between"><span className="text-xs sm:text-sm font-semibold tracking-tight">{title}</span><div className={`p-2 rounded-xl border ${toneClasses}`}><Icon className="w-4 h-4" /></div></div>
      <div>
        <p className="text-lg sm:text-2xl font-bold tracking-tight tabular-nums">{value}</p>
        <div className="flex items-center justify-between mt-1.5 text-[10px] sm:text-[11px]">
          <span className={`tabular-nums ${t.faint}`}>{subtitle}</span>
          <span className={`flex items-center gap-0.5 font-medium tabular-nums ${isPositive ? t.emeraldText : t.roseText}`}>{delta >= 0 ? <ArrowUpRight className="w-3 h-3" /> : <ArrowDownRight className="w-3 h-3" />}{Math.abs(delta).toFixed(1)}%</span>
        </div>
      </div>
    </div>
  );
}
