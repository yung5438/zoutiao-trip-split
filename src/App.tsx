import { useEffect, useMemo, useState } from 'react';
import {
  Plus,
  Settings,
  Receipt,
  Wallet,
  Calculator,
  Plane,
  WifiOff,
  CheckCircle2,
  Search,
  Copy,
  ChevronDown,
  ChevronUp,
  Pencil,
  Calendar,
  LayoutDashboard,
  ArrowRight,
  Sparkles,
  Cloud,
  Eye,
} from 'lucide-react';
import { Expense, ExpenseCategory, POOL_PAYER_ID, PoolContribution, Trip } from './types';
import { CATEGORY_MAP, CATEGORIES, formatMoney } from './constants/currencies';
import { calculateSettlement } from './utils/settlement';
import { generateLineSettlementText } from './utils/export';
import {
  CloudSyncState,
  ensureAnonymousAuth,
  fetchCloudTripOnce,
  generateShareTripId,
  pushTripToCloud,
  subscribeToCloudTrip,
} from './utils/firebase';
import {
  ThemePreference,
  generateId,
  loadActiveTripId,
  loadThemePreference,
  loadTrips,
  migrateTrip,
  saveActiveTripId,
  saveThemePreference,
  saveTrips,
} from './utils/storage';
import { ThemeToggle } from './components/ThemeToggle';
import { CategoryIcon } from './components/CategoryIcon';
import { TripModal } from './components/TripModal';
import { ExpenseModal } from './components/ExpenseModal';
import { PoolTab } from './components/PoolTab';
import { SettlementTab } from './components/SettlementTab';
import { DarkSummaryCard } from './components/DarkSummaryCard';
import { ShareModal } from './components/ShareModal';

type TabKey = 'overview' | 'pool' | 'settlement';

export default function App() {
  const [trips, setTrips] = useState<Trip[]>(() => loadTrips());
  const [activeTripId, setActiveTripId] = useState<string>(() => {
    const saved = loadActiveTripId();
    const initialTrips = loadTrips();
    if (saved && initialTrips.some((t) => t.id === saved)) return saved;
    return initialTrips[0].id;
  });
  const [activeTab, setActiveTab] = useState<TabKey>('overview');
  const [theme, setTheme] = useState<ThemePreference>(() => loadThemePreference());
  const [isOffline, setIsOffline] = useState(!navigator.onLine);

  // Search & Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<ExpenseCategory | 'all'>('all');
  const [payerFilter, setPayerFilter] = useState<string>('all');
  const [collapsedDates, setCollapsedDates] = useState<Record<string, boolean>>({});

  // Modals
  const [tripModalOpen, setTripModalOpen] = useState(false);
  const [shareModalOpen, setShareModalOpen] = useState(false);
  const [expenseModalOpen, setExpenseModalOpen] = useState(false);
  const [editingExpense, setEditingExpense] = useState<Expense | undefined>(undefined);
  const [cloudState, setCloudState] = useState<CloudSyncState>('local');
  const [currentUid, setCurrentUid] = useState<string | null>(null);

  // Silent anonymous auth on mount for owner vs. guest permission enforcement
  useEffect(() => {
    void ensureAnonymousAuth().then((uid) => {
      if (uid) setCurrentUid(uid);
    });
  }, []);

  // Toast
  const [toast, setToast] = useState<string | null>(null);

  const notify = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 2800);
  };

  useEffect(() => {
    saveTrips(trips);
  }, [trips]);

  useEffect(() => {
    saveActiveTripId(activeTripId);
  }, [activeTripId]);

  useEffect(() => {
    saveThemePreference(theme);
    const root = document.documentElement;
    const media = window.matchMedia('(prefers-color-scheme: dark)');

    const apply = () => {
      const isDark = theme === 'dark' || (theme === 'system' && media.matches);
      root.classList.toggle('dark', isDark);
    };

    apply();
    media.addEventListener('change', apply);
    return () => media.removeEventListener('change', apply);
  }, [theme]);

  useEffect(() => {
    const goOnline = () => setIsOffline(false);
    const goOffline = () => setIsOffline(true);
    window.addEventListener('online', goOnline);
    window.addEventListener('offline', goOffline);
    return () => {
      window.removeEventListener('online', goOnline);
      window.removeEventListener('offline', goOffline);
    };
  }, []);

  const activeTrip = useMemo(
    () => trips.find((t) => t.id === activeTripId) ?? trips[0],
    [trips, activeTripId]
  );

  // Permission flags (Plan A: owner can always edit; guests follow activeTrip.guestPermission)
  const isOwner = useMemo(() => {
    if (!activeTrip.isShared) return true;
    if (!activeTrip.ownerUid) return true; // Legacy shared trip before permissions feature
    return currentUid !== null && activeTrip.ownerUid === currentUid;
  }, [activeTrip.isShared, activeTrip.ownerUid, currentUid]);

  const canEdit = useMemo(() => {
    return isOwner || activeTrip.guestPermission === 'edit';
  }, [isOwner, activeTrip.guestPermission]);

  // Auto-join shared trip when opened via ?trip=trp_xxxx link
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const sharedId = params.get('trip');
    if (!sharedId || sharedId.length < 16) return;

    let cancelled = false;
    (async () => {
      try {
        const remote = await fetchCloudTripOnce(sharedId);
        if (cancelled) return;
        if (remote) {
          const normalized = migrateTrip(remote);
          setTrips((prev) => {
            const exists = prev.some((t) => t.id === normalized.id);
            return exists
              ? prev.map((t) => (t.id === normalized.id ? normalized : t))
              : [normalized, ...prev];
          });
          setActiveTripId(normalized.id);
          notify(`已加入共享帳本「${normalized.name}」並開啟即時同步！`);
        } else {
          notify('找不到該共享帳本，請確認連結是否正確');
        }
      } catch {
        if (!cancelled) notify('目前無法連線取得共享帳本，請檢查網路');
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  // Subscribe to real-time Firestore updates whenever the active trip is shared
  useEffect(() => {
    if (!activeTrip.isShared || activeTrip.id.length < 16) {
      setCloudState('local');
      return;
    }
    const unsub = subscribeToCloudTrip(
      activeTrip.id,
      (remoteTrip) => {
        const normalized = migrateTrip(remoteTrip);
        setTrips((prev) =>
          prev.map((t) => {
            if (t.id !== normalized.id) return t;
            // Apply remote snapshot if it's newer or equal
            const localUpdated = t.updatedAt ?? 0;
            const remoteUpdated = normalized.updatedAt ?? 0;
            if (remoteUpdated >= localUpdated) {
              return normalized;
            }
            return t;
          })
        );
      },
      (state) => setCloudState(state)
    );
    return () => unsub();
  }, [activeTrip.id, activeTrip.isShared]);

  const report = useMemo(() => calculateSettlement(activeTrip), [activeTrip]);

  const memberMap = useMemo(
    () => Object.fromEntries(activeTrip.members.map((m) => [m.id, m])),
    [activeTrip.members]
  );

  const unsettledTransfers = useMemo(
    () => report.transfers.filter((t) => !activeTrip.settledTransferKeys.includes(t.key)),
    [report.transfers, activeTrip.settledTransferKeys]
  );

  const updateActiveTrip = (updater: (trip: Trip) => Trip) => {
    let nextTripForCloud: Trip | null = null;
    setTrips((prev) =>
      prev.map((t) => {
        if (t.id !== activeTrip.id) return t;
        const updated: Trip = { ...updater(t), updatedAt: Date.now() };
        if (updated.isShared) {
          nextTripForCloud = updated;
        }
        return updated;
      })
    );
    if (nextTripForCloud) {
      void pushTripToCloud(nextTripForCloud).catch((err) => {
        console.error('Failed to push trip update:', err);
      });
    }
  };

  const handleEnableCloudShare = async (initialPermission: 'view' | 'edit') => {
    const uid = (await ensureAnonymousAuth()) ?? currentUid ?? undefined;
    if (uid && uid !== currentUid) setCurrentUid(uid);
    const oldId = activeTrip.id;
    const shareId = oldId.length >= 16 && oldId.startsWith('trp_') ? oldId : generateShareTripId();
    const sharedTrip: Trip = {
      ...activeTrip,
      id: shareId,
      isShared: true,
      ownerUid: activeTrip.ownerUid ?? uid,
      guestPermission: initialPermission,
      updatedAt: Date.now(),
    };
    await pushTripToCloud(sharedTrip);
    setTrips((prev) => prev.map((t) => (t.id === oldId ? sharedTrip : t)));
    setActiveTripId(shareId);
    notify(
      initialPermission === 'view'
        ? '已開啟雲端同步（旅伴預設僅限檢視）！'
        : '已開啟雲端同步（旅伴可共同編輯）！'
    );
  };

  const handleChangeGuestPermission = async (permission: 'view' | 'edit') => {
    if (!isOwner) return;
    const uid = (await ensureAnonymousAuth()) ?? currentUid ?? undefined;
    const updated: Trip = {
      ...activeTrip,
      ownerUid: activeTrip.ownerUid ?? uid,
      guestPermission: permission,
      updatedAt: Date.now(),
    };
    setTrips((prev) => prev.map((t) => (t.id === activeTrip.id ? updated : t)));
    await pushTripToCloud(updated);
    notify(
      permission === 'view'
        ? '已切換為「旅伴僅限檢視」（唯讀保護中）'
        : '已切換為「允許旅伴共同編輯」'
    );
  };

  const handleJoinCloudTrip = (remote: Trip) => {
    const normalized = migrateTrip({ ...remote, isShared: true });
    setTrips((prev) => {
      const exists = prev.some((t) => t.id === normalized.id);
      return exists
        ? prev.map((t) => (t.id === normalized.id ? normalized : t))
        : [normalized, ...prev];
    });
    setActiveTripId(normalized.id);
    notify(`已加入共享帳本「${normalized.name}」！`);
  };

  const handleSaveTrip = (saved: Trip, isCreate: boolean) => {
    const withMeta: Trip = { ...saved, updatedAt: Date.now() };
    if (isCreate) {
      setTrips((prev) => [withMeta, ...prev]);
      setActiveTripId(withMeta.id);
      setCategoryFilter('all');
      setPayerFilter('all');
      setSearchQuery('');
      notify(`已建立新旅程「${withMeta.name}」`);
    } else {
      setTrips((prev) => prev.map((t) => (t.id === withMeta.id ? withMeta : t)));
      if (withMeta.isShared) {
        void pushTripToCloud(withMeta).catch((err) => console.error(err));
      }
      notify('已更新旅程設定');
    }
    setTripModalOpen(false);
  };

  const handleDeleteTrip = (tripId: string) => {
    if (trips.length <= 1) return;
    const remaining = trips.filter((t) => t.id !== tripId);
    setTrips(remaining);
    setActiveTripId(remaining[0].id);
    setTripModalOpen(false);
    notify('已刪除旅程');
  };

  const handleSaveExpense = (exp: Expense) => {
    updateActiveTrip((trip) => {
      const exists = trip.expenses.some((e) => e.id === exp.id);
      const nextExpenses = exists
        ? trip.expenses.map((e) => (e.id === exp.id ? exp : e))
        : [exp, ...trip.expenses];
      const nextRates =
        exp.currency !== trip.baseCurrency && exp.rateToBase > 0
          ? { ...trip.exchangeRates, [exp.currency]: exp.rateToBase }
          : trip.exchangeRates;
      return { ...trip, expenses: nextExpenses, exchangeRates: nextRates };
    });
    setExpenseModalOpen(false);
    setEditingExpense(undefined);
    notify(editingExpense ? '已更新花費紀錄' : '已新增一筆花費！');
  };

  const handleDeleteExpense = (expenseId: string) => {
    updateActiveTrip((trip) => ({
      ...trip,
      expenses: trip.expenses.filter((e) => e.id !== expenseId),
    }));
    setExpenseModalOpen(false);
    setEditingExpense(undefined);
    notify('已刪除花費');
  };

  const handleAddContributions = (items: PoolContribution[]) => {
    updateActiveTrip((trip) => ({
      ...trip,
      poolContributions: [...items, ...trip.poolContributions],
    }));
    notify(`已存入 ${items.length} 筆公費入金`);
  };

  const handleDeleteContribution = (id: string) => {
    updateActiveTrip((trip) => ({
      ...trip,
      poolContributions: trip.poolContributions.filter((c) => c.id !== id),
    }));
    notify('已移除公費入金');
  };

  const handleToggleTransferSettled = (key: string) => {
    updateActiveTrip((trip) => {
      const exists = trip.settledTransferKeys.includes(key);
      return {
        ...trip,
        settledTransferKeys: exists
          ? trip.settledTransferKeys.filter((k) => k !== key)
          : [...trip.settledTransferKeys, key],
      };
    });
  };

  const handleImportTripJson = (imported: Trip) => {
    const cloned: Trip = {
      ...imported,
      id: generateId('trip'),
      name: `${imported.name} (匯入)`,
      createdAt: Date.now(),
    };
    setTrips((prev) => [cloned, ...prev]);
    setActiveTripId(cloned.id);
    notify(`已成功匯入「${imported.name}」`);
  };

  const copyText = async (text: string, successMsg: string) => {
    try {
      await navigator.clipboard.writeText(text);
      notify(successMsg);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      notify(successMsg);
    }
  };

  const filteredExpenses = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return [...activeTrip.expenses]
      .filter((e) => (categoryFilter === 'all' ? true : e.category === categoryFilter))
      .filter((e) => (payerFilter === 'all' ? true : e.payerId === payerFilter))
      .filter((e) => {
        if (!q) return true;
        const payerName =
          e.payerId === POOL_PAYER_ID ? '公費池' : (memberMap[e.payerId]?.name ?? '');
        return (
          e.title.toLowerCase().includes(q) ||
          e.currency.toLowerCase().includes(q) ||
          payerName.toLowerCase().includes(q) ||
          (e.note ?? '').toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        if (a.date !== b.date) return b.date.localeCompare(a.date);
        return b.createdAt - a.createdAt;
      });
  }, [activeTrip.expenses, categoryFilter, payerFilter, searchQuery, memberMap]);

  // Group filtered expenses by date (collapsible cards like reference)
  const groupedByDate = useMemo(() => {
    const groups: { date: string; items: Expense[]; totalBase: number }[] = [];
    const map = new Map<string, { date: string; items: Expense[]; totalBase: number }>();
    for (const exp of filteredExpenses) {
      let bucket = map.get(exp.date);
      if (!bucket) {
        bucket = { date: exp.date, items: [], totalBase: 0 };
        map.set(exp.date, bucket);
        groups.push(bucket);
      }
      bucket.items.push(exp);
      bucket.totalBase += exp.amount * exp.rateToBase;
    }
    return groups;
  }, [filteredExpenses]);

  const toggleDateGroup = (date: string) => {
    setCollapsedDates((prev) => ({ ...prev, [date]: !prev[date] }));
  };

  // Top 3 KPI cards for right workspace (like the 3 white summary cards in reference)
  const top3Categories = report.categorySummaries.slice(0, 3);

  return (
    <div className="min-h-screen pb-24 sm:pb-12 bg-[#f5f5f0] dark:bg-[#0e1014] text-slate-900 dark:text-slate-100 transition-colors">
      {/* Top Bar (Reference Style: White Crisp Header + Underline Tab Bar) */}
      <header className="sticky top-0 z-30 bg-white dark:bg-[#16181d] border-b border-slate-200/90 dark:border-slate-800 shadow-2xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 flex items-center justify-between gap-3 flex-wrap">
          {/* Left Brand */}
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-[#1d1e22] dark:bg-amber-400 text-amber-300 dark:text-slate-900 flex items-center justify-center shrink-0 shadow-xs">
              <Plane className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h1 className="font-extrabold text-base sm:text-lg tracking-tight text-slate-900 dark:text-white leading-tight truncate">
                走跳記帳管家
              </h1>
            </div>
          </div>

          {/* Right Controls (Pills like Reference) */}
          <div className="flex items-center gap-2 flex-wrap">
            {/* Trip Selector Pill */}
            <select
              value={activeTrip.id}
              onChange={(e) => {
                setActiveTripId(e.target.value);
                setCategoryFilter('all');
                setPayerFilter('all');
                setSearchQuery('');
              }}
              aria-label="切換旅程"
              className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-1.5 text-xs sm:text-sm font-bold text-slate-800 dark:text-white max-w-[175px] sm:max-w-[230px] truncate focus:outline-none focus:ring-2 focus:ring-amber-400 cursor-pointer"
            >
              {trips.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>

            {/* Read-only Guest Badge */}
            {!canEdit && (
              <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-2.5 py-1.5 text-xs font-bold text-slate-600 dark:text-slate-300">
                <Eye className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
                僅限檢視
              </span>
            )}

            {/* Sync Status Pill */}
            <button
              type="button"
              onClick={() => setShareModalOpen(true)}
              title="點擊管理多人雲端即時同步或加入旅伴帳本"
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold border transition-colors cursor-pointer ${
                activeTrip.isShared
                  ? cloudState === 'offline' || isOffline
                    ? 'bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800'
                    : cloudState === 'error'
                      ? 'bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-800'
                      : 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
                  : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-teal-400'
              }`}
            >
              <Cloud className="w-3.5 h-3.5" />
              <span>
                {activeTrip.isShared
                  ? cloudState === 'offline' || isOffline
                    ? '離線快取中'
                    : cloudState === 'error'
                      ? '同步重試中'
                      : '雲端同步中'
                  : '共享帳本'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setTripModalOpen(true)}
              title="管理目前旅程（匯率／成員）或建立新旅程"
              className="inline-flex items-center gap-1.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white px-3.5 py-1.5 text-xs font-bold shadow-xs transition-colors cursor-pointer"
            >
              <Settings className="w-3.5 h-3.5" />
              <span>旅程管理</span>
            </button>

            <ThemeToggle theme={theme} onChange={setTheme} />
          </div>
        </div>

        {/* Underline Navigation Tab Bar (like Reference) */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex items-center justify-between gap-4 border-t border-slate-100 dark:border-slate-800/80 overflow-x-auto">
          <nav className="flex items-center gap-1 sm:gap-5">
            <button
              type="button"
              onClick={() => setActiveTab('overview')}
              className={`inline-flex items-center gap-1.5 px-2.5 py-3 text-xs sm:text-sm font-bold border-b-2 transition-colors whitespace-nowrap cursor-pointer ${
                activeTab === 'overview'
                  ? 'border-amber-500 text-amber-700 dark:text-amber-400'
                  : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              <LayoutDashboard className="w-4 h-4" />
              <span>旅程總覽與明細</span>
              <span className="ml-0.5 text-[11px] px-1.5 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                {activeTrip.expenses.length}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('pool')}
              className={`inline-flex items-center gap-1.5 px-2.5 py-3 text-xs sm:text-sm font-bold border-b-2 transition-colors whitespace-nowrap cursor-pointer ${
                activeTab === 'pool'
                  ? 'border-amber-500 text-amber-700 dark:text-amber-400'
                  : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              <Wallet className="w-4 h-4" />
              <span>公費池管理</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('settlement')}
              className={`inline-flex items-center gap-1.5 px-2.5 py-3 text-xs sm:text-sm font-bold border-b-2 transition-colors whitespace-nowrap cursor-pointer ${
                activeTab === 'settlement'
                  ? 'border-amber-500 text-amber-700 dark:text-amber-400'
                  : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              <Calculator className="w-4 h-4" />
              <span>一鍵結算報表</span>
              {unsettledTransfers.length > 0 && (
                <span className="ml-0.5 text-[10px] font-extrabold px-1.5 py-0.5 rounded-full bg-rose-500 text-white">
                  {unsettledTransfers.length}
                </span>
              )}
            </button>
          </nav>

          <button
            type="button"
            onClick={() =>
              copyText(
                generateLineSettlementText(activeTrip, report),
                '已複製完整 LINE 結算報表！'
              )
            }
            className="hidden sm:inline-flex items-center gap-1.5 text-xs font-bold text-teal-700 dark:text-teal-400 hover:underline whitespace-nowrap py-2 cursor-pointer"
          >
            <Copy className="w-3.5 h-3.5" />
            一鍵複製 LINE 結算
          </button>
        </div>

        {isOffline && (
          <div className="bg-amber-500/15 text-amber-800 dark:text-amber-300 text-xs py-1 px-4 text-center flex items-center justify-center gap-1.5">
            <WifiOff className="w-3.5 h-3.5" />
            離線模式運作中 — 出國沒網路也能記帳與結算，資料自動儲存在本機
          </div>
        )}
      </header>

      {/* Main Content Container */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 pt-5 sm:pt-6">
        {/* TAB 1: EXECUTIVE 2-COLUMN DASHBOARD (OVERVIEW + EXPENSES) */}
        {activeTab === 'overview' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-6 items-start">
            {/* LEFT COLUMN: Sticky Dark Hero Card */}
            <div className="lg:col-span-4 lg:sticky lg:top-28">
              <DarkSummaryCard
                trip={activeTrip}
                report={report}
                onGoToSettlement={() => setActiveTab('settlement')}
                onGoToPool={() => setActiveTab('pool')}
              />
            </div>

            {/* RIGHT COLUMN: Alerts + 3 KPI Cards + Grouped Expense List */}
            <div className="lg:col-span-8 space-y-5">
              {/* Top Warm-Bordered Action Banner (like Reference's Upcoming Due Box) */}
              {unsettledTransfers.length > 0 ? (
                <div className="rounded-3xl bg-gradient-to-b from-amber-50/90 to-white dark:from-amber-950/25 dark:to-[#16181d] border-2 border-amber-300/80 dark:border-amber-700/50 p-4 space-y-2.5 shadow-xs">
                  <div className="flex items-center justify-between px-1">
                    <span className="text-xs font-extrabold text-amber-800 dark:text-amber-300 flex items-center gap-1.5">
                      <Sparkles className="w-4 h-4" />
                      待結清轉帳提醒（最少轉帳次數）
                    </span>
                    <button
                      type="button"
                      onClick={() => setActiveTab('settlement')}
                      className="text-xs font-bold text-amber-700 dark:text-amber-400 hover:underline cursor-pointer"
                    >
                      查看完整結算 →
                    </button>
                  </div>

                  <div className="space-y-2">
                    {unsettledTransfers.map((t) => (
                      <div
                        key={t.key}
                        className="rounded-2xl bg-white dark:bg-[#1d2026] border border-amber-200/70 dark:border-slate-700 px-3.5 py-2.5 flex items-center justify-between gap-2 flex-wrap shadow-2xs"
                      >
                        <div className="flex items-center gap-2 flex-wrap text-sm">
                          <span className="font-extrabold text-slate-900 dark:text-white">
                            {t.fromName}
                          </span>
                          <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-orange-500 text-white">
                            轉給 {t.toName} <ArrowRight className="w-3 h-3" />
                          </span>
                          <span className="font-extrabold text-slate-900 dark:text-white">
                            {formatMoney(t.amount, activeTrip.baseCurrency)}
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() =>
                              copyText(
                                `✈️ 【${activeTrip.name}】AA 分帳提醒：${t.fromName} 需轉帳給 ${t.toName} ${formatMoney(
                                  t.amount,
                                  activeTrip.baseCurrency
                                )}，謝謝！`,
                                `已複製 ${t.fromName} 的轉帳提醒文案！`
                              )
                            }
                            className="inline-flex items-center gap-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 px-2.5 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
                          >
                            <Copy className="w-3.5 h-3.5" />
                            複製提醒
                          </button>
                          {canEdit && (
                            <button
                              type="button"
                              onClick={() => handleToggleTransferSettled(t.key)}
                              className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white px-2.5 py-1.5 text-xs font-semibold cursor-pointer"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              已結清
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                activeTrip.expenses.length > 0 && (
                  <div className="rounded-2xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 px-4 py-3 flex items-center justify-between gap-2 text-sm text-emerald-800 dark:text-emerald-300 font-semibold">
                    <span>🎉 全員帳目已完全結清！</span>
                    <button
                      type="button"
                      onClick={() => setActiveTab('settlement')}
                      className="text-xs underline cursor-pointer"
                    >
                      檢視結算報表
                    </button>
                  </div>
                )
              )}

              {/* 3-Column White KPI Cards Row (Top 3 Expense Categories, matching Reference) */}
              {top3Categories.length > 0 && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {top3Categories.map((cat) => {
                    const meta = CATEGORY_MAP[cat.category];
                    return (
                      <div
                        key={cat.category}
                        className="rounded-2xl bg-white dark:bg-[#16181d] border border-slate-200/80 dark:border-slate-800 p-4 shadow-2xs space-y-1.5"
                      >
                        <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500 dark:text-slate-400">
                          <span className={`p-1 rounded-md ${meta.bgClass} ${meta.textClass}`}>
                            <CategoryIcon category={cat.category} className="w-3.5 h-3.5" />
                          </span>
                          <span>{meta.label}</span>
                        </div>
                        <p className="text-xl sm:text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
                          {formatMoney(cat.amount, activeTrip.baseCurrency)}
                        </p>
                        <p className="text-xs text-slate-400">
                          共 {cat.count} 筆 · 佔總花費 {cat.percentage}%
                        </p>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* List Header + Black Pill "+ 記一筆" Button (matching "+ 新增房客") */}
              <div className="flex items-center justify-between gap-3 pt-1">
                <div>
                  <h2 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white">
                    消費明細列表
                    <span className="hidden sm:inline text-xs font-normal text-slate-500 dark:text-slate-400 ml-2">
                      （依日期分組，同時標示當地貨幣與新台幣）
                    </span>
                  </h2>
                </div>
                {canEdit && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingExpense(undefined);
                      setExpenseModalOpen(true);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#1d1e22] dark:bg-amber-400 hover:bg-slate-800 dark:hover:bg-amber-300 text-white dark:text-slate-900 px-4 py-2.5 text-xs sm:text-sm font-bold shadow-sm transition-colors cursor-pointer shrink-0"
                  >
                    <Plus className="w-4 h-4" />
                    記一筆
                  </button>
                )}
              </div>

              {/* Search & Filter Row */}
              <div className="flex flex-col sm:flex-row gap-2.5">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    placeholder="搜尋花費項目、付款人、幣別或備註..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#16181d] pl-10 pr-4 py-2.5 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-amber-400"
                  />
                </div>
                <div className="flex items-center gap-2">
                  <select
                    value={categoryFilter}
                    onChange={(e) => setCategoryFilter(e.target.value as ExpenseCategory | 'all')}
                    className="flex-1 sm:flex-initial rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#16181d] px-3 py-2.5 text-xs font-semibold text-slate-700 dark:text-slate-200"
                  >
                    <option value="all">全部分類</option>
                    {CATEGORIES.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                  <select
                    value={payerFilter}
                    onChange={(e) => setPayerFilter(e.target.value)}
                    className="flex-1 sm:flex-initial rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#16181d] px-3 py-2.5 text-xs font-semibold text-slate-700 dark:text-slate-200"
                  >
                    <option value="all">全部付款人</option>
                    {activeTrip.poolEnabled && <option value={POOL_PAYER_ID}>🏦 公費池</option>}
                    {activeTrip.members.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name}先付
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Collapsible Date-Grouped Expense Cards (matching Reference's Building Cards) */}
              {groupedByDate.length === 0 ? (
                <div className="rounded-3xl border border-dashed border-slate-300 dark:border-slate-700 bg-white dark:bg-[#16181d] p-10 text-center space-y-3">
                  <Receipt className="w-8 h-8 text-slate-300 dark:text-slate-600 mx-auto" />
                  <p className="text-sm text-slate-500 dark:text-slate-400">
                    {activeTrip.expenses.length === 0
                      ? '這趟旅程還沒有花費紀錄，點擊右上角「+ 記一筆」開始吧！'
                      : '找不到符合搜尋或篩選條件的花費紀錄。'}
                  </p>
                </div>
              ) : (
                <div className="space-y-3.5">
                  {groupedByDate.map((group) => {
                    const isCollapsed = Boolean(collapsedDates[group.date]);
                    return (
                      <div
                        key={group.date}
                        className="rounded-3xl bg-white dark:bg-[#16181d] border border-slate-200/90 dark:border-slate-800 shadow-2xs overflow-hidden"
                      >
                        {/* Group Header */}
                        <button
                          type="button"
                          onClick={() => toggleDateGroup(group.date)}
                          className="w-full px-4 sm:px-5 py-3.5 flex items-center justify-between gap-3 hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors cursor-pointer"
                        >
                          <div className="flex items-center gap-2.5 min-w-0 flex-wrap">
                            <span className="w-8 h-8 rounded-xl bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 flex items-center justify-center shrink-0">
                              <Calendar className="w-4 h-4" />
                            </span>
                            <div className="text-left">
                              <div className="font-extrabold text-sm sm:text-base text-slate-900 dark:text-white flex items-center gap-2 flex-wrap">
                                <span>{group.date}</span>
                                <span className="text-xs font-bold text-teal-700 dark:text-teal-400">
                                  當日合計 {formatMoney(group.totalBase, activeTrip.baseCurrency)}
                                </span>
                              </div>
                              <p className="text-[11px] text-slate-400">
                                共 {group.items.length} 筆消費 · 依當地貨幣與新台幣顯示
                              </p>
                            </div>
                          </div>

                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 dark:text-slate-400 shrink-0">
                            {isCollapsed ? `展開 (${group.items.length}筆)` : '收合'}
                            {isCollapsed ? (
                              <ChevronDown className="w-4 h-4" />
                            ) : (
                              <ChevronUp className="w-4 h-4" />
                            )}
                          </span>
                        </button>

                        {/* Group Expense Items */}
                        {!isCollapsed && (
                          <div className="border-t border-slate-100 dark:border-slate-800 divide-y divide-slate-100 dark:divide-slate-800/80">
                            {group.items.map((exp) => {
                              const cat = CATEGORY_MAP[exp.category] ?? CATEGORY_MAP.other;
                              const payer =
                                exp.payerId === POOL_PAYER_ID ? null : memberMap[exp.payerId];
                              const baseAmt = exp.amount * exp.rateToBase;
                              const participantLabel =
                                exp.splitType === 'custom'
                                  ? '自訂分攤'
                                  : exp.participantIds.length === activeTrip.members.length
                                    ? `全員 AA (${exp.participantIds.length}人)`
                                    : `AA：${exp.participantIds
                                        .map((id) => memberMap[id]?.name ?? '?')
                                        .join('、')}`;

                              return (
                                <div
                                  key={exp.id}
                                  className="px-4 sm:px-5 py-3.5 flex items-center justify-between gap-3 hover:bg-slate-50/50 dark:hover:bg-slate-800/30 transition-colors"
                                >
                                  <div className="flex items-start gap-3 min-w-0">
                                    <div
                                      className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 mt-0.5 ${cat.bgClass} ${cat.textClass}`}
                                    >
                                      <CategoryIcon category={exp.category} className="w-5 h-5" />
                                    </div>
                                    <div className="min-w-0 space-y-1">
                                      <div className="flex items-center gap-2 flex-wrap">
                                        <span className="font-bold text-sm sm:text-base text-slate-900 dark:text-white">
                                          {exp.title}
                                        </span>
                                        <span
                                          className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${
                                            exp.payerId === POOL_PAYER_ID
                                              ? 'bg-amber-100 dark:bg-amber-950/70 text-amber-800 dark:text-amber-300'
                                              : 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300'
                                          }`}
                                        >
                                          {exp.payerId === POOL_PAYER_ID
                                            ? '公費池付'
                                            : `${payer?.name ?? '未知'}先付`}
                                        </span>
                                      </div>
                                      <div className="flex items-center gap-2 flex-wrap text-xs text-slate-500 dark:text-slate-400">
                                        <span className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-medium">
                                          {participantLabel}
                                        </span>
                                        {(exp.receiptNo || (exp.receiptItems && exp.receiptItems.length > 0)) && (
                                          <span className="px-2 py-0.5 rounded-md bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-300 font-semibold">
                                            🧾 發票明細
                                          </span>
                                        )}
                                        {exp.note && (
                                          <span className="truncate max-w-[200px] text-slate-400">
                                            · {exp.note}
                                          </span>
                                        )}
                                      </div>
                                    </div>
                                  </div>

                                  <div className="flex items-center gap-3 shrink-0">
                                    <div className="text-right">
                                      <p className="font-extrabold text-sm sm:text-base text-slate-900 dark:text-white">
                                        {formatMoney(exp.amount, exp.currency)}
                                      </p>
                                      {exp.currency !== activeTrip.baseCurrency ? (
                                        <p className="text-xs font-bold text-teal-700 dark:text-teal-400">
                                          台幣 {formatMoney(baseAmt, activeTrip.baseCurrency)}
                                        </p>
                                      ) : (
                                        <p className="text-[11px] text-slate-400">新台幣</p>
                                      )}
                                    </div>
                                    {canEdit && (
                                      <button
                                        type="button"
                                        onClick={() => {
                                          setEditingExpense(exp);
                                          setExpenseModalOpen(true);
                                        }}
                                        title="編輯此筆花費"
                                        className="inline-flex items-center gap-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:border-amber-400 hover:text-amber-600 px-2.5 py-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300 cursor-pointer"
                                      >
                                        <Pencil className="w-3.5 h-3.5" />
                                        <span className="hidden sm:inline">編輯</span>
                                      </button>
                                    )}
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 2: COMMON POOL */}
        {activeTab === 'pool' && (
          <div className="max-w-3xl mx-auto">
            <PoolTab
              trip={activeTrip}
              report={report}
              canEdit={canEdit}
              onEnablePool={() =>
                updateActiveTrip((t) => ({
                  ...t,
                  poolEnabled: true,
                  poolCustodianId: t.poolCustodianId ?? t.members[0]?.id,
                }))
              }
              onAddContributions={handleAddContributions}
              onDeleteContribution={handleDeleteContribution}
              onChangeCustodian={(memberId) =>
                updateActiveTrip((t) => ({ ...t, poolCustodianId: memberId }))
              }
            />
          </div>
        )}

        {/* TAB 3: SETTLEMENT */}
        {activeTab === 'settlement' && (
          <div className="max-w-3xl mx-auto">
            <SettlementTab
              trip={activeTrip}
              report={report}
              canEdit={canEdit}
              onToggleTransferSettled={handleToggleTransferSettled}
              onImportTripJson={handleImportTripJson}
              onNotify={notify}
            />
          </div>
        )}
      </main>

      {/* Mobile Floating Action Button (Editors only) */}
      {canEdit && (
        <button
          type="button"
          onClick={() => {
            setEditingExpense(undefined);
            setExpenseModalOpen(true);
          }}
          className="sm:hidden fixed bottom-5 right-5 z-40 inline-flex items-center gap-1.5 rounded-full bg-[#1d1e22] dark:bg-amber-400 text-white dark:text-slate-900 px-5 py-3.5 text-sm font-bold shadow-xl active:scale-95 transition-transform cursor-pointer"
        >
          <Plus className="w-5 h-5" />
          記一筆
        </button>
      )}

      {/* Modals */}
      {tripModalOpen && (
        <TripModal
          initialTrip={activeTrip}
          readOnly={!canEdit}
          onClose={() => setTripModalOpen(false)}
          onSave={handleSaveTrip}
          onDelete={handleDeleteTrip}
          canDelete={trips.length > 1}
        />
      )}

      {shareModalOpen && (
        <ShareModal
          trip={activeTrip}
          isOwner={isOwner}
          canEdit={canEdit}
          onClose={() => setShareModalOpen(false)}
          onEnableShare={handleEnableCloudShare}
          onChangeGuestPermission={handleChangeGuestPermission}
          onJoinCloudTrip={handleJoinCloudTrip}
          onNotify={notify}
        />
      )}

      {expenseModalOpen && (
        <ExpenseModal
          trip={activeTrip}
          initialExpense={editingExpense}
          onClose={() => {
            setExpenseModalOpen(false);
            setEditingExpense(undefined);
          }}
          onSave={handleSaveExpense}
          onDelete={handleDeleteExpense}
        />
      )}

      {/* Toast Notification */}
      {toast && (
        <div className="fixed bottom-20 sm:bottom-6 left-1/2 -translate-x-1/2 z-50 inline-flex items-center gap-2 rounded-full bg-[#1d1e22] dark:bg-white text-white dark:text-slate-900 px-4 py-2.5 text-xs sm:text-sm font-semibold shadow-xl">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 dark:text-emerald-600 shrink-0" />
          <span>{toast}</span>
        </div>
      )}
    </div>
  );
}
