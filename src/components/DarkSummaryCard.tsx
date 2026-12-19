import { ArrowRight, Wallet, Users, AlertCircle } from 'lucide-react';
import { SettlementReport, Trip } from '../types';
import { formatMoney } from '../constants/currencies';

interface DarkSummaryCardProps {
  trip: Trip;
  report: SettlementReport;
  onGoToSettlement: () => void;
  onGoToPool: () => void;
}

export function DarkSummaryCard({
  trip,
  report,
  onGoToSettlement,
  onGoToPool,
}: DarkSummaryCardProps) {
  const base = trip.baseCurrency;
  const memberCount = trip.members.length;
  const avgPerPerson = memberCount > 0 ? report.totalExpenses / memberCount : 0;

  const personalPaidTotal = report.memberSummaries.reduce((acc, m) => acc + m.directPaid, 0);
  const unsettledTransfers = report.transfers.filter(
    (t) => !trip.settledTransferKeys.includes(t.key)
  );
  const settledCount = report.transfers.length - unsettledTransfers.length;
  const settledPercent =
    report.transfers.length === 0
      ? 100
      : Math.round((settledCount / report.transfers.length) * 1000) / 10;

  const custodian =
    trip.members.find((m) => m.id === report.poolCustodianId) ?? trip.members[0];

  const sortedByPaid = [...report.memberSummaries].sort((a, b) => b.totalPaid - a.totalPaid);

  return (
    <aside className="rounded-[28px] bg-[#1d1e22] text-white p-5 sm:p-6 shadow-xl border border-white/5 space-y-5">
      {/* Header Row */}
      <div className="flex items-start justify-between gap-3">
        <div className="space-y-1.5">
          <p className="text-xs font-medium text-amber-200/80">旅程花費總覽</p>
          <div className="flex items-center gap-2 flex-wrap">
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-400/20 text-amber-300 border border-amber-400/30">
              AA 制平均分攤
            </span>
            <span className="text-xs text-slate-400">
              {trip.destination || '國內外旅遊'} · {memberCount} 人
            </span>
          </div>
        </div>
        <button
          type="button"
          onClick={onGoToSettlement}
          title="前往一鍵結算"
          className="w-10 h-10 rounded-full bg-amber-300/90 hover:bg-amber-300 text-slate-900 flex items-center justify-center shadow-md transition-transform hover:scale-105 cursor-pointer shrink-0"
        >
          <ArrowRight className="w-5 h-5" />
        </button>
      </div>

      {/* Big Gold Hero Number */}
      <div className="space-y-1.5">
        <p className="text-3xl sm:text-4xl font-extrabold tracking-tight text-amber-300">
          {formatMoney(report.totalExpenses, base)}
        </p>
        <p className="text-xs text-slate-300">
          人均 {formatMoney(avgPerPerson, base)} · 共 {trip.expenses.length} 筆 · 結清進度{' '}
          <span className="text-emerald-400 font-bold">{settledPercent}%</span>
        </p>
      </div>

      {/* Gradient Progress Bar */}
      <div className="h-2.5 w-full rounded-full bg-white/10 overflow-hidden">
        <div
          className="h-full rounded-full bg-gradient-to-r from-emerald-400 via-teal-400 to-amber-300 transition-all duration-500"
          style={{ width: `${Math.max(settledPercent, 6)}%` }}
        />
      </div>

      {/* 3 Mini KPI Tiles */}
      <div className="grid grid-cols-3 gap-2.5">
        <div className="rounded-2xl bg-white/[0.06] border border-white/[0.07] p-3">
          <p className="text-[11px] text-slate-400">個人墊付</p>
          <p className="text-sm sm:text-base font-extrabold text-white mt-1 truncate">
            {formatMoney(personalPaidTotal, base)}
          </p>
        </div>
        <div className="rounded-2xl bg-white/[0.06] border border-white/[0.07] p-3">
          <p className="text-[11px] text-slate-400">公費支出</p>
          <p className="text-sm sm:text-base font-extrabold text-white mt-1 truncate">
            {formatMoney(report.poolTotalSpent, base)}
          </p>
        </div>
        <div className="rounded-2xl bg-white/[0.06] border border-white/[0.07] p-3">
          <p className="text-[11px] text-slate-400">待轉帳</p>
          <p className="text-sm sm:text-base font-extrabold text-amber-300 mt-1">
            {unsettledTransfers.length} 筆
          </p>
        </div>
      </div>

      {/* 2-Column Insight Cards */}
      <div className="grid grid-cols-2 gap-2.5">
        {/* Left: Pool Status */}
        <button
          type="button"
          onClick={onGoToPool}
          className="text-left rounded-2xl bg-white/[0.05] hover:bg-white/[0.09] border border-white/10 p-3.5 space-y-2 transition-colors cursor-pointer"
        >
          <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
            <Wallet className="w-3.5 h-3.5 text-amber-300" />
            <span>公費池現況</span>
          </div>
          {trip.poolEnabled ? (
            <>
              <p className="text-base sm:text-lg font-extrabold text-white leading-tight">
                {formatMoney(report.poolRemaining, base)}
              </p>
              <p className="text-[11px] text-slate-400 leading-relaxed">
                財務長：{custodian?.name ?? '未指定'}
                <br />
                已入金 {formatMoney(report.poolTotalContributed, base)}
              </p>
            </>
          ) : (
            <>
              <p className="text-sm font-bold text-slate-300">尚未啟用</p>
              <p className="text-[11px] text-slate-400">點擊可開啟公費池共同管理</p>
            </>
          )}
        </button>

        {/* Right: Settlement Focus (Amber Highlighted Border like Reference) */}
        <button
          type="button"
          onClick={onGoToSettlement}
          className="text-left rounded-2xl bg-amber-500/10 hover:bg-amber-500/15 border border-amber-400/40 p-3.5 space-y-2 transition-colors cursor-pointer"
        >
          <div className="flex items-center justify-between gap-1">
            <span className="text-[11px] font-bold text-amber-300 flex items-center gap-1">
              <AlertCircle className="w-3.5 h-3.5" />
              結算焦點
            </span>
            {unsettledTransfers.length > 0 && (
              <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-rose-500 text-white">
                {unsettledTransfers.length} 筆
              </span>
            )}
          </div>
          {unsettledTransfers.length === 0 ? (
            <>
              <p className="text-base font-extrabold text-emerald-400">全數結清</p>
              <p className="text-[11px] text-slate-300">全員帳目已平衡，無待轉帳款項</p>
            </>
          ) : (
            <>
              <p className="text-base font-extrabold text-white">
                {unsettledTransfers.length} 筆待轉帳
              </p>
              <div className="space-y-0.5 text-[11px] text-amber-200/90 leading-snug">
                {unsettledTransfers.slice(0, 2).map((t) => (
                  <p key={t.key} className="truncate">
                    {t.fromName} → {t.toName} {formatMoney(t.amount, base)}
                  </p>
                ))}
                {unsettledTransfers.length > 2 && (
                  <p className="text-slate-400">另有 {unsettledTransfers.length - 2} 筆...</p>
                )}
              </div>
            </>
          )}
        </button>
      </div>

      {/* Bottom Summary Card: Member Balances */}
      <div className="rounded-2xl bg-white/[0.05] border border-white/10 p-3.5 space-y-2.5">
        <div className="flex items-center justify-between text-[11px] text-slate-400">
          <span className="flex items-center gap-1.5 font-semibold text-slate-200">
            <Users className="w-3.5 h-3.5 text-amber-300" />
            旅伴實付與淨額快覽
          </span>
          <span>預設當地 {trip.localCurrency ?? 'TWD'}</span>
        </div>
        <div className="space-y-1.5">
          {sortedByPaid.map((m) => (
            <div key={m.memberId} className="flex items-center justify-between text-xs gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <span
                  className="w-2.5 h-2.5 rounded-full shrink-0"
                  style={{ backgroundColor: m.color }}
                />
                <span className="font-semibold text-slate-200 truncate">{m.name}</span>
                <span className="text-[11px] text-slate-400 truncate">
                  實付 {formatMoney(m.totalPaid, base)}
                </span>
              </div>
              <span
                className={`font-bold shrink-0 ${
                  m.netBalance > 0
                    ? 'text-emerald-400'
                    : m.netBalance < 0
                      ? 'text-rose-400'
                      : 'text-slate-400'
                }`}
              >
                {formatMoney(m.netBalance, base, true)}
              </span>
            </div>
          ))}
        </div>
      </div>
    </aside>
  );
}
