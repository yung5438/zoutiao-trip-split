import { useState } from 'react';
import { Wallet, Users, Plus, Trash2, ShieldCheck } from 'lucide-react';
import { PoolContribution, SettlementReport, Trip } from '../types';
import { CURRENCIES, formatMoney } from '../constants/currencies';
import { generateId, getTodayISO } from '../utils/storage';

interface PoolTabProps {
  trip: Trip;
  report: SettlementReport;
  canEdit: boolean;
  onEnablePool: () => void;
  onAddContributions: (contributions: PoolContribution[]) => void;
  onDeleteContribution: (id: string) => void;
  onChangeCustodian: (memberId: string) => void;
}

export function PoolTab({
  trip,
  report,
  canEdit,
  onEnablePool,
  onAddContributions,
  onDeleteContribution,
  onChangeCustodian,
}: PoolTabProps) {
  const [mode, setMode] = useState<'all' | 'single'>('all');
  const [memberId, setMemberId] = useState(trip.members[0]?.id ?? '');
  const [amountStr, setAmountStr] = useState('');
  const [currency, setCurrency] = useState(trip.localCurrency ?? trip.baseCurrency);
  const [note, setNote] = useState('旅遊公費');

  if (!trip.poolEnabled) {
    return (
      <div className="rounded-3xl border border-dashed border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-8 text-center space-y-4">
        <div className="w-14 h-14 mx-auto rounded-2xl bg-amber-100 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 flex items-center justify-center">
          <Wallet className="w-7 h-7" />
        </div>
        <div className="space-y-1">
          <h3 className="text-lg font-bold text-slate-900 dark:text-white">
            尚未啟用公費池
          </h3>
          <p className="text-sm text-slate-500 dark:text-slate-400 max-w-sm mx-auto">
            如果這趟旅程大家有先合資一筆旅遊公款（例如每人先交 NT$3,000 或 ¥10,000），啟用後可即時追蹤公費餘額，並在結算時自動退補！
          </p>
        </div>
        {canEdit && (
          <button
            type="button"
            onClick={onEnablePool}
            className="inline-flex items-center gap-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white px-5 py-2.5 text-sm font-semibold shadow-sm cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            立即啟用公費池
          </button>
        )}
      </div>
    );
  }

  const custodian =
    trip.members.find((m) => m.id === report.poolCustodianId) ?? trip.members[0];
  const memberMap = Object.fromEntries(trip.members.map((m) => [m.id, m]));

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const amt = parseFloat(amountStr);
    if (!amt || amt <= 0) return;

    const rate = currency === trip.baseCurrency ? 1 : (trip.exchangeRates[currency] ?? 1);
    const today = getTodayISO();
    const now = Date.now();

    if (mode === 'all') {
      const batch: PoolContribution[] = trip.members.map((m, i) => ({
        id: generateId(`pc${i}`),
        memberId: m.id,
        amount: amt,
        currency,
        rateToBase: rate,
        date: today,
        note: note.trim() || '全員公費',
        createdAt: now + i,
      }));
      onAddContributions(batch);
    } else {
      const targetId = memberMap[memberId] ? memberId : trip.members[0]?.id;
      if (!targetId) return;
      onAddContributions([
        {
          id: generateId('pc'),
          memberId: targetId,
          amount: amt,
          currency,
          rateToBase: rate,
          date: today,
          note: note.trim() || '追加公費',
          createdAt: now,
        },
      ]);
    }
    setAmountStr('');
  };

  return (
    <div className="space-y-5">
      {/* Pool Hero Card */}
      <div className="rounded-3xl bg-gradient-to-br from-amber-500 to-orange-600 text-white p-5 sm:p-6 shadow-lg shadow-amber-500/15 space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-medium text-amber-100">公費池目前剩餘現金</p>
            <p className="text-3xl sm:text-4xl font-extrabold tracking-tight mt-1">
              {formatMoney(report.poolRemaining, trip.baseCurrency)}
            </p>
            {report.poolRemaining < 0 && (
              <p className="text-xs bg-white/20 rounded-lg px-2.5 py-1 mt-2 inline-block">
                公費已超支，超支部分由財務長（{custodian?.name}）暫代墊，結算會自動補回
              </p>
            )}
          </div>
          <div className="rounded-2xl bg-white/15 backdrop-blur-xs px-3 py-2 text-right">
            <div className="flex items-center justify-end gap-1 text-[11px] text-amber-100">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>財務長</span>
            </div>
            {canEdit ? (
              <select
                value={custodian?.id ?? ''}
                onChange={(e) => onChangeCustodian(e.target.value)}
                className="mt-0.5 bg-transparent text-sm font-bold text-white focus:outline-none cursor-pointer"
              >
                {trip.members.map((m) => (
                  <option key={m.id} value={m.id} className="text-slate-900">
                    {m.name}
                  </option>
                ))}
              </select>
            ) : (
              <p className="mt-0.5 text-sm font-bold text-white">
                {custodian?.name ?? '未指定'}
              </p>
            )}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 pt-2 border-t border-white/20 text-sm">
          <div>
            <p className="text-xs text-amber-100">累計公費入金</p>
            <p className="font-bold text-base">
              {formatMoney(report.poolTotalContributed, trip.baseCurrency)}
            </p>
          </div>
          <div>
            <p className="text-xs text-amber-100">公費已支出</p>
            <p className="font-bold text-base">
              {formatMoney(report.poolTotalSpent, trip.baseCurrency)}
            </p>
          </div>
        </div>
      </div>

      {/* Add Contribution Form (Editors only) */}
      {canEdit && (
      <form
        onSubmit={handleAdd}
        className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 sm:p-5 space-y-4 shadow-xs"
      >
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
            <Users className="w-4 h-4 text-teal-600 dark:text-teal-400" />
            存入公費（開局／追加）
          </h3>
          <div className="inline-flex rounded-lg bg-slate-100 dark:bg-slate-800 p-0.5 text-xs font-semibold">
            <button
              type="button"
              onClick={() => setMode('all')}
              className={`px-2.5 py-1 rounded-md cursor-pointer ${
                mode === 'all'
                  ? 'bg-white dark:bg-slate-700 text-teal-700 dark:text-teal-300 shadow-xs'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              全員各繳一筆
            </button>
            <button
              type="button"
              onClick={() => setMode('single')}
              className={`px-2.5 py-1 rounded-md cursor-pointer ${
                mode === 'single'
                  ? 'bg-white dark:bg-slate-700 text-teal-700 dark:text-teal-300 shadow-xs'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              單人入金
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          {mode === 'single' && (
            <select
              value={memberId}
              onChange={(e) => setMemberId(e.target.value)}
              className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2.5 text-sm text-slate-900 dark:text-white"
            >
              {trip.members.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </select>
          )}
          <div className={`flex gap-2 ${mode === 'all' ? 'sm:col-span-2' : 'sm:col-span-2'}`}>
            <select
              value={currency}
              onChange={(e) => setCurrency(e.target.value)}
              className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2.5 py-2.5 text-sm font-semibold text-slate-900 dark:text-white"
            >
              {CURRENCIES.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.flag} {c.code}
                </option>
              ))}
            </select>
            <input
              type="number"
              inputMode="decimal"
              step="any"
              min="0"
              required
              placeholder={mode === 'all' ? '每人繳交金額' : '繳交金額'}
              value={amountStr}
              onChange={(e) => setAmountStr(e.target.value)}
              className="flex-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-500"
            />
          </div>
          {mode === 'all' && (
            <input
              type="text"
              placeholder="備註（選填）"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2.5 text-sm text-slate-900 dark:text-white"
            />
          )}
        </div>

        <button
          type="submit"
          className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white px-5 py-2.5 text-sm font-semibold shadow-xs cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          {mode === 'all'
            ? `全員（${trip.members.length} 人）同步存入公費`
            : '存入公費'}
        </button>
      </form>
      )}

      {/* Contributions List */}
      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden shadow-xs">
        <div className="px-4 py-3 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">
            公費入金紀錄（{trip.poolContributions.length} 筆）
          </h3>
        </div>
        {trip.poolContributions.length === 0 ? (
          <p className="p-6 text-center text-sm text-slate-400">
            尚無公費入金紀錄，請從上方新增。
          </p>
        ) : (
          <ul className="divide-y divide-slate-100 dark:divide-slate-800">
            {[...trip.poolContributions]
              .sort((a, b) => b.createdAt - a.createdAt)
              .map((c) => {
                const member = memberMap[c.memberId];
                const baseAmt = c.amount * c.rateToBase;
                return (
                  <li
                    key={c.id}
                    className="px-4 py-3 flex items-center justify-between gap-3 hover:bg-slate-50/70 dark:hover:bg-slate-800/40"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className="w-8 h-8 rounded-full flex items-center justify-center text-white text-xs font-bold shrink-0"
                        style={{ backgroundColor: member?.color ?? '#64748b' }}
                      >
                        {member?.name.slice(0, 1) ?? '?'}
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                          {member?.name ?? '未知旅伴'}{' '}
                          <span className="font-normal text-xs text-slate-400">
                            · {c.note || '公費'}
                          </span>
                        </p>
                        <p className="text-xs text-slate-400">{c.date}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <div className="text-right">
                        <p className="text-sm font-bold text-slate-900 dark:text-white">
                          {formatMoney(c.amount, c.currency)}
                        </p>
                        {c.currency !== trip.baseCurrency && (
                          <p className="text-[11px] text-slate-400">
                            ≈ {formatMoney(baseAmt, trip.baseCurrency)}
                          </p>
                        )}
                      </div>
                      {canEdit && (
                        <button
                          type="button"
                          onClick={() => onDeleteContribution(c.id)}
                          className="p-1.5 text-slate-400 hover:text-rose-500 rounded-lg cursor-pointer"
                          title="刪除此筆入金"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </li>
                );
              })}
          </ul>
        )}
      </div>
    </div>
  );
}
