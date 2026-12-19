import { useState } from 'react';
import { X, Plus, Trash2, RefreshCw, Users, Wallet, Coins } from 'lucide-react';
import { Member, Trip } from '../types';
import { CURRENCIES, MEMBER_COLORS, buildFallbackRates } from '../constants/currencies';
import { fetchLiveExchangeRates } from '../utils/exchangeRates';
import { generateId, getTodayISO } from '../utils/storage';

interface TripModalProps {
  initialTrip: Trip;
  onClose: () => void;
  onSave: (trip: Trip, isCreate: boolean) => void;
  onDelete?: (tripId: string) => void;
  canDelete?: boolean;
}

export function TripModal({
  initialTrip,
  onClose,
  onSave,
  onDelete,
  canDelete = false,
}: TripModalProps) {
  const [mode, setMode] = useState<'edit' | 'create'>('edit');
  const [name, setName] = useState(initialTrip.name);
  const [destination, setDestination] = useState(initialTrip.destination ?? '');
  const [localCurrency, setLocalCurrency] = useState(
    initialTrip.localCurrency ?? 'JPY'
  );
  const baseCurrency = 'TWD';
  const [members, setMembers] = useState<Member[]>(initialTrip.members);
  const [newMemberName, setNewMemberName] = useState('');
  const [poolEnabled, setPoolEnabled] = useState(initialTrip.poolEnabled);
  const [poolCustodianId, setPoolCustodianId] = useState(
    initialTrip.poolCustodianId ?? initialTrip.members[0]?.id ?? ''
  );
  const [exchangeRates, setExchangeRates] = useState<Record<string, number>>(
    initialTrip.exchangeRates ?? buildFallbackRates('TWD')
  );
  const [ratesUpdatedAt, setRatesUpdatedAt] = useState<number | undefined>(
    initialTrip.ratesUpdatedAt
  );
  const [isFetchingRates, setIsFetchingRates] = useState(false);
  const [rateMsg, setRateMsg] = useState<string | null>(null);
  const [showRates, setShowRates] = useState(false);

  const switchMode = (next: 'edit' | 'create') => {
    if (next === mode) return;
    setMode(next);
    setRateMsg(null);
    if (next === 'create') {
      const m1 = { id: generateId('m'), name: '我', color: MEMBER_COLORS[0] };
      const m2 = { id: generateId('m'), name: '旅伴 A', color: MEMBER_COLORS[1] };
      setName('');
      setDestination('');
      setLocalCurrency('JPY');
      setMembers([m1, m2]);
      setPoolEnabled(true);
      setPoolCustodianId(m1.id);
      setExchangeRates(buildFallbackRates('TWD'));
      setRatesUpdatedAt(undefined);
    } else {
      setName(initialTrip.name);
      setDestination(initialTrip.destination ?? '');
      setLocalCurrency(initialTrip.localCurrency ?? 'JPY');
      setMembers(initialTrip.members);
      setPoolEnabled(initialTrip.poolEnabled);
      setPoolCustodianId(initialTrip.poolCustodianId ?? initialTrip.members[0]?.id ?? '');
      setExchangeRates(initialTrip.exchangeRates ?? buildFallbackRates('TWD'));
      setRatesUpdatedAt(initialTrip.ratesUpdatedAt);
    }
  };

  const handleFetchRates = async () => {
    setIsFetchingRates(true);
    setRateMsg(null);
    const result = await fetchLiveExchangeRates(baseCurrency);
    setExchangeRates(result.rates);
    setRatesUpdatedAt(result.updatedAt);
    setIsFetchingRates(false);
    setRateMsg(
      result.isLive
        ? '已更新為最新線上參考匯率！'
        : '目前處於離線狀態，已套用內建參考匯率（可手動微調）'
    );
  };

  const handleAddMember = () => {
    const trimmed = newMemberName.trim();
    if (!trimmed) return;
    const nextColor = MEMBER_COLORS[members.length % MEMBER_COLORS.length];
    const added: Member = { id: generateId('m'), name: trimmed, color: nextColor };
    const nextMembers = [...members, added];
    setMembers(nextMembers);
    if (!poolCustodianId) setPoolCustodianId(added.id);
    setNewMemberName('');
  };

  const handleRemoveMember = (id: string) => {
    if (members.length <= 1) return;
    const next = members.filter((m) => m.id !== id);
    setMembers(next);
    if (poolCustodianId === id) {
      setPoolCustodianId(next[0]?.id ?? '');
    }
  };

  const handleRenameMember = (id: string, nextName: string) => {
    setMembers((prev) => prev.map((m) => (m.id === id ? { ...m, name: nextName } : m)));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedMembers = members
      .map((m) => ({ ...m, name: m.name.trim() }))
      .filter((m) => m.name.length > 0);
    if (!name.trim() || cleanedMembers.length === 0) return;

    const validCustodian = cleanedMembers.some((m) => m.id === poolCustodianId)
      ? poolCustodianId
      : cleanedMembers[0].id;

    const isCreate = mode === 'create';
    const finalRates: Record<string, number> = { ...exchangeRates, [baseCurrency]: 1 };
    const baseChanged = !isCreate && initialTrip.baseCurrency !== baseCurrency;

    const updatedExpenses = isCreate
      ? []
      : initialTrip.expenses.map((exp) => {
          if (!baseChanged) return exp;
          return {
            ...exp,
            rateToBase: exp.currency === baseCurrency ? 1 : (finalRates[exp.currency] ?? 1),
          };
        });

    const updatedContributions = isCreate
      ? []
      : initialTrip.poolContributions.map((c) => {
          if (!baseChanged) return c;
          return {
            ...c,
            rateToBase: c.currency === baseCurrency ? 1 : (finalRates[c.currency] ?? 1),
          };
        });

    const trip: Trip = {
      id: isCreate ? generateId('trip') : initialTrip.id,
      name: name.trim(),
      destination: destination.trim() || undefined,
      startDate: isCreate ? getTodayISO() : (initialTrip.startDate ?? getTodayISO()),
      localCurrency,
      baseCurrency,
      exchangeRates: finalRates,
      ratesUpdatedAt,
      members: cleanedMembers,
      poolEnabled,
      poolCustodianId: validCustodian,
      poolContributions: updatedContributions,
      expenses: updatedExpenses,
      settledTransferKeys: isCreate || baseChanged ? [] : initialTrip.settledTransferKeys,
      createdAt: isCreate ? Date.now() : initialTrip.createdAt,
    };

    onSave(trip, isCreate);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/60 backdrop-blur-xs p-0 sm:p-4">
      <div className="w-full sm:max-w-lg max-h-[92vh] flex flex-col rounded-t-3xl sm:rounded-2xl bg-white dark:bg-slate-900 shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden">
        <div className="px-5 pt-4 pb-3 border-b border-slate-100 dark:border-slate-800 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              旅程管理
            </h2>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-full text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
          <div className="grid grid-cols-2 gap-1 rounded-xl bg-slate-100 dark:bg-slate-800 p-1 text-xs font-bold">
            <button
              type="button"
              onClick={() => switchMode('edit')}
              className={`py-2 rounded-lg transition-all cursor-pointer ${
                mode === 'edit'
                  ? 'bg-white dark:bg-slate-700 text-teal-700 dark:text-teal-300 shadow-xs'
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
              }`}
            >
              目前旅程設定（匯率／成員）
            </button>
            <button
              type="button"
              onClick={() => switchMode('create')}
              className={`py-2 rounded-lg transition-all cursor-pointer ${
                mode === 'create'
                  ? 'bg-white dark:bg-slate-700 text-teal-700 dark:text-teal-300 shadow-xs'
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
              }`}
            >
              ＋ 建立新旅程
            </button>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="overflow-y-auto p-5 space-y-5">
          {/* Basic Info */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                旅程名稱 *
              </label>
              <input
                type="text"
                required
                placeholder="例如：2026 沖繩四日遊"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 py-2.5 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                目的地（選填）
              </label>
              <input
                type="text"
                placeholder="例如：日本沖繩／台南"
                value={destination}
                onChange={(e) => setDestination(e.target.value)}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 py-2.5 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-500"
              />
            </div>
          </div>

          {/* Local Currency & Base Settlement Currency */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 p-4 space-y-3 bg-slate-50/60 dark:bg-slate-800/40">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-800 dark:text-slate-100">
                <Coins className="w-4 h-4 text-teal-600 dark:text-teal-400" />
                <span>當地貨幣與新台幣結算設定</span>
              </div>
              <button
                type="button"
                onClick={handleFetchRates}
                disabled={isFetchingRates}
                className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-full bg-teal-600 hover:bg-teal-700 text-white disabled:opacity-60 transition-colors cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isFetchingRates ? 'animate-spin' : ''}`} />
                {isFetchingRates ? '更新中...' : '更新線上匯率'}
              </button>
            </div>

            <div className="space-y-1.5">
              <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                預設當地貨幣（記帳時自動帶入，可隨時在單筆花費切換不同國家幣別）
              </label>
              <select
                value={localCurrency}
                onChange={(e) => setLocalCurrency(e.target.value)}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-500"
              >
                {CURRENCIES.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.flag} {c.code} — {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-500 dark:text-slate-400">
                所有外幣花費皆自動顯示「當地金額」與「新台幣 NT$」並統一結算
              </span>
              <button
                type="button"
                onClick={() => setShowRates((s) => !s)}
                className="font-medium text-teal-700 dark:text-teal-400 underline cursor-pointer shrink-0 ml-2"
              >
                {showRates ? '收合匯率表' : '手動微調匯率'}
              </button>
            </div>

            {rateMsg && (
              <p className="text-xs text-teal-700 dark:text-teal-400">{rateMsg}</p>
            )}

            {showRates && (
              <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-200 dark:border-slate-700">
                {CURRENCIES.filter((c) => c.code !== baseCurrency).map((c) => (
                  <div
                    key={c.code}
                    className="flex items-center justify-between gap-2 bg-white dark:bg-slate-900 rounded-lg px-2.5 py-1.5 border border-slate-200 dark:border-slate-700"
                  >
                    <span className="text-xs font-medium text-slate-700 dark:text-slate-300 shrink-0">
                      {c.flag} 1 {c.code} =
                    </span>
                    <input
                      type="number"
                      step="any"
                      min="0"
                      value={exchangeRates[c.code] ?? ''}
                      onChange={(e) => {
                        const val = parseFloat(e.target.value);
                        setExchangeRates((prev) => ({
                          ...prev,
                          [c.code]: Number.isFinite(val) ? val : 0,
                        }));
                      }}
                      className="w-20 text-right text-xs font-mono bg-transparent text-slate-900 dark:text-white focus:outline-none"
                    />
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Members */}
          <div className="space-y-2.5">
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-800 dark:text-slate-100">
              <Users className="w-4 h-4 text-teal-600 dark:text-teal-400" />
              <span>旅伴名單（{members.length} 人）</span>
            </div>

            <div className="space-y-2">
              {members.map((m) => (
                <div key={m.id} className="flex items-center gap-2">
                  <span
                    className="w-7 h-7 rounded-full shrink-0 flex items-center justify-center text-white text-xs font-bold"
                    style={{ backgroundColor: m.color }}
                  >
                    {m.name.slice(0, 1) || '?'}
                  </span>
                  <input
                    type="text"
                    value={m.name}
                    onChange={(e) => handleRenameMember(m.id, e.target.value)}
                    placeholder="旅伴姓名"
                    className="flex-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-500"
                  />
                  {members.length > 1 && (
                    <button
                      type="button"
                      onClick={() => handleRemoveMember(m.id)}
                      className="p-2 text-slate-400 hover:text-rose-500 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                      title="移除旅伴"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              ))}
            </div>

            <div className="flex gap-2 pt-1">
              <input
                type="text"
                placeholder="輸入新旅伴暱稱..."
                value={newMemberName}
                onChange={(e) => setNewMemberName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddMember();
                  }
                }}
                className="flex-1 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-teal-500"
              />
              <button
                type="button"
                onClick={handleAddMember}
                className="inline-flex items-center gap-1 rounded-xl bg-slate-900 dark:bg-teal-600 hover:bg-slate-800 dark:hover:bg-teal-500 text-white px-3.5 py-2 text-sm font-medium cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                新增
              </button>
            </div>
          </div>

          {/* Common Pool */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 p-4 space-y-3 bg-slate-50/60 dark:bg-slate-800/40">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Wallet className="w-4 h-4 text-teal-600 dark:text-teal-400" />
                <div>
                  <div className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                    啟用公費池（旅遊公款）
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    大家先各繳一筆公費由財務長保管，結束自動退補
                  </div>
                </div>
              </div>
              <input
                type="checkbox"
                checked={poolEnabled}
                onChange={(e) => setPoolEnabled(e.target.checked)}
                className="w-5 h-5 accent-teal-600 rounded cursor-pointer"
              />
            </div>

            {poolEnabled && members.length > 0 && (
              <div className="pt-2 border-t border-slate-200 dark:border-slate-700">
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                  公費保管人（財務長）
                </label>
                <select
                  value={poolCustodianId}
                  onChange={(e) => setPoolCustodianId(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-white"
                >
                  {members.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name || '未命名'}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          {/* Actions */}
          <div className="flex items-center justify-between gap-3 pt-2">
            {mode === 'edit' && canDelete && initialTrip && onDelete ? (
              <button
                type="button"
                onClick={() => {
                  if (window.confirm(`確定要刪除「${initialTrip.name}」嗎？此操作無法復原。`)) {
                    onDelete(initialTrip.id);
                  }
                }}
                className="inline-flex items-center gap-1.5 text-sm font-medium text-rose-600 dark:text-rose-400 hover:underline cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
                刪除此旅程
              </button>
            ) : (
              <span />
            )}

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl px-4 py-2.5 text-sm font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                取消
              </button>
              <button
                type="submit"
                className="rounded-xl bg-teal-600 hover:bg-teal-700 text-white px-5 py-2.5 text-sm font-semibold shadow-sm cursor-pointer"
              >
                {mode === 'create' ? '建立旅程' : '儲存設定'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
