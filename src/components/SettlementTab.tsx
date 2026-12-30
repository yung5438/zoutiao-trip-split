import { useRef, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Circle,
  Copy,
  Download,
  Upload,
  FileSpreadsheet,
  Sparkles,
  PieChart,
} from 'lucide-react';
import { SettlementReport, Trip } from '../types';
import { CATEGORY_MAP, formatMoney } from '../constants/currencies';
import {
  generateLineSettlementText,
  generateTripCsv,
  triggerFileDownload,
} from '../utils/export';
import { CategoryIcon } from './CategoryIcon';

interface SettlementTabProps {
  trip: Trip;
  report: SettlementReport;
  canEdit: boolean;
  onToggleTransferSettled: (transferKey: string) => void;
  onImportTripJson: (trip: Trip) => void;
  onNotify: (msg: string) => void;
}

export function SettlementTab({
  trip,
  report,
  canEdit,
  onToggleTransferSettled,
  onImportTripJson,
  onNotify,
}: SettlementTabProps) {
  const [copied, setCopied] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const avgPerPerson =
    trip.members.length > 0 ? report.totalExpenses / trip.members.length : 0;

  const handleCopyLine = async () => {
    const text = generateLineSettlementText(trip, report);
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      onNotify('已複製 LINE 結算報表，可直接貼上群組！');
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      // Fallback textarea copy
      const ta = document.createElement('textarea');
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      setCopied(true);
      onNotify('已複製 LINE 結算報表！');
      window.setTimeout(() => setCopied(false), 2500);
    }
  };

  const handleExportCsv = () => {
    const csv = generateTripCsv(trip);
    triggerFileDownload(csv, `${trip.name}_明細.csv`, 'text/csv;charset=utf-8;');
    onNotify('已匯出 CSV 明細檔（可用 Excel 開啟）');
  };

  const handleExportJson = () => {
    const json = JSON.stringify(trip, null, 2);
    triggerFileDownload(json, `${trip.name}_備份.json`, 'application/json');
    onNotify('已下載 JSON 備份檔');
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as Trip;
        if (!parsed || !parsed.name || !Array.isArray(parsed.members) || !Array.isArray(parsed.expenses)) {
          onNotify('匯入失敗：檔案格式不正確');
          return;
        }
        onImportTripJson(parsed);
      } catch {
        onNotify('匯入失敗：無法解析 JSON 檔案');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  // Build SVG Donut chart segments
  const radius = 52;
  const circumference = 2 * Math.PI * radius;
  let cumulativePercent = 0;

  return (
    <div className="space-y-5">
      {/* Top KPI Summary */}
      <div className="rounded-3xl bg-gradient-to-br from-teal-600 to-emerald-700 text-white p-5 sm:p-6 shadow-lg shadow-teal-600/15 space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-medium text-teal-100">旅程總花費（折合 {trip.baseCurrency}）</p>
            <p className="text-3xl sm:text-4xl font-extrabold tracking-tight mt-1">
              {formatMoney(report.totalExpenses, trip.baseCurrency)}
            </p>
          </div>
          <button
            type="button"
            onClick={handleCopyLine}
            className="inline-flex items-center gap-1.5 rounded-2xl bg-white text-teal-800 hover:bg-teal-50 px-4 py-2.5 text-xs sm:text-sm font-bold shadow-sm transition-colors cursor-pointer shrink-0"
          >
            <Copy className="w-4 h-4" />
            {copied ? '已複製！' : '複製 LINE 報表'}
          </button>
        </div>

        <div className="grid grid-cols-3 gap-2 pt-3 border-t border-white/20 text-xs sm:text-sm">
          <div>
            <p className="text-teal-100 text-[11px]">人均花費</p>
            <p className="font-bold mt-0.5">{formatMoney(avgPerPerson, trip.baseCurrency)}</p>
          </div>
          <div>
            <p className="text-teal-100 text-[11px]">消費筆數</p>
            <p className="font-bold mt-0.5">{trip.expenses.length} 筆</p>
          </div>
          <div>
            <p className="text-teal-100 text-[11px]">最少轉帳</p>
            <p className="font-bold mt-0.5">{report.transfers.length} 筆結清</p>
          </div>
        </div>
      </div>

      {/* Min-Cash-Flow Transfers */}
      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 sm:p-5 space-y-3 shadow-xs">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-teal-600 dark:text-teal-400" />
            最佳化轉帳清單（最少轉帳次數）
          </h3>
          {report.transfers.length > 0 && (
            <span className="text-xs text-slate-400">
              {canEdit ? '點擊可標記已結清' : '僅供檢視'}
            </span>
          )}
        </div>

        {report.transfers.length === 0 ? (
          <div className="rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900 p-4 text-center text-sm font-medium text-emerald-700 dark:text-emerald-300">
            🎉 全員帳目已完全平衡，目前無需任何轉帳！
          </div>
        ) : (
          <div className="space-y-2.5">
            {report.transfers.map((t) => {
              const settled = trip.settledTransferKeys.includes(t.key);
              return (
                <button
                  key={t.key}
                  type="button"
                  disabled={!canEdit}
                  onClick={() => canEdit && onToggleTransferSettled(t.key)}
                  className={`w-full flex items-center justify-between gap-3 rounded-2xl border p-3.5 text-left transition-all ${
                    canEdit ? 'cursor-pointer' : 'cursor-default'
                  } ${
                    settled
                      ? 'border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/60 dark:bg-emerald-950/20 opacity-75'
                      : 'border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 hover:border-teal-400 dark:hover:border-teal-600'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    {settled ? (
                      <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0" />
                    ) : (
                      <Circle className="w-5 h-5 text-slate-300 dark:text-slate-600 shrink-0" />
                    )}
                    <div className="flex items-center gap-2 flex-wrap">
                      <span
                        className={`font-bold text-sm sm:text-base ${
                          settled
                            ? 'line-through text-slate-400'
                            : 'text-slate-900 dark:text-white'
                        }`}
                      >
                        {t.fromName}
                      </span>
                      <span className="inline-flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded-full bg-teal-100 dark:bg-teal-950 text-teal-700 dark:text-teal-300">
                        轉給 <ArrowRight className="w-3 h-3" />
                      </span>
                      <span
                        className={`font-bold text-sm sm:text-base ${
                          settled
                            ? 'line-through text-slate-400'
                            : 'text-slate-900 dark:text-white'
                        }`}
                      >
                        {t.toName}
                      </span>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <span
                      className={`text-base sm:text-lg font-extrabold ${
                        settled
                          ? 'line-through text-slate-400'
                          : 'text-teal-700 dark:text-teal-400'
                      }`}
                    >
                      {formatMoney(t.amount, trip.baseCurrency)}
                    </span>
                    {settled && (
                      <div className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                        已結清
                      </div>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Member Breakdown */}
      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden shadow-xs">
        <div className="px-4 sm:px-5 py-3.5 border-b border-slate-100 dark:border-slate-800">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">
            個人帳務總表
          </h3>
        </div>
        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {report.memberSummaries.map((m) => (
            <div
              key={m.memberId}
              className="px-4 sm:px-5 py-3.5 flex items-center justify-between gap-3"
            >
              <div className="flex items-center gap-3 min-w-0">
                <span
                  className="w-9 h-9 rounded-full flex items-center justify-center text-white text-sm font-bold shrink-0"
                  style={{ backgroundColor: m.color }}
                >
                  {m.name.slice(0, 1)}
                </span>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="font-bold text-sm text-slate-900 dark:text-white truncate">
                      {m.name}
                    </span>
                    {m.memberId === report.poolCustodianId && trip.poolEnabled && (
                      <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-amber-100 dark:bg-amber-950 text-amber-700 dark:text-amber-300">
                        財務長
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    實付 {formatMoney(m.totalPaid, trip.baseCurrency)} · 應攤{' '}
                    {formatMoney(m.totalShare, trip.baseCurrency)}
                    {m.poolRemainingHeld !== 0 && (
                      <span>
                        {' '}
                        · 保管剩餘公費 {formatMoney(m.poolRemainingHeld, trip.baseCurrency)}
                      </span>
                    )}
                  </p>
                </div>
              </div>
              <div className="text-right shrink-0">
                <span
                  className={`text-sm sm:text-base font-extrabold ${
                    m.netBalance > 0
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : m.netBalance < 0
                        ? 'text-rose-600 dark:text-rose-400'
                        : 'text-slate-400'
                  }`}
                >
                  {formatMoney(m.netBalance, trip.baseCurrency, true)}
                </span>
                <div className="text-[11px] text-slate-400">
                  {m.netBalance > 0 ? '應收回' : m.netBalance < 0 ? '需補繳' : '已平衡'}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Category Chart */}
      {report.categorySummaries.length > 0 && (
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 sm:p-5 space-y-4 shadow-xs">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <PieChart className="w-4 h-4 text-teal-600 dark:text-teal-400" />
            花費分類統計
          </h3>
          <div className="flex flex-col sm:flex-row items-center gap-6">
            {/* SVG Donut */}
            <div className="relative w-36 h-36 shrink-0">
              <svg viewBox="0 0 140 140" className="w-full h-full -rotate-90">
                <circle
                  cx="70"
                  cy="70"
                  r={radius}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="18"
                  className="text-slate-100 dark:text-slate-800"
                />
                {report.categorySummaries.map((cat) => {
                  const meta = CATEGORY_MAP[cat.category];
                  const dashLength = (cat.percentage / 100) * circumference;
                  const dashOffset = -(cumulativePercent / 100) * circumference;
                  cumulativePercent += cat.percentage;
                  return (
                    <circle
                      key={cat.category}
                      cx="70"
                      cy="70"
                      r={radius}
                      fill="none"
                      stroke={meta.color}
                      strokeWidth="18"
                      strokeDasharray={`${dashLength} ${circumference}`}
                      strokeDashoffset={dashOffset}
                    />
                  );
                })}
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className="text-[10px] text-slate-400">總計</span>
                <span className="text-xs font-extrabold text-slate-900 dark:text-white">
                  {formatMoney(report.totalExpenses, trip.baseCurrency)}
                </span>
              </div>
            </div>

            {/* Category Bars */}
            <div className="flex-1 w-full space-y-2.5">
              {report.categorySummaries.map((cat) => {
                const meta = CATEGORY_MAP[cat.category];
                return (
                  <div key={cat.category} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="inline-flex items-center gap-1.5 font-semibold text-slate-700 dark:text-slate-200">
                        <span
                          className={`p-1 rounded-md ${meta.bgClass} ${meta.textClass}`}
                        >
                          <CategoryIcon category={cat.category} className="w-3 h-3" />
                        </span>
                        {meta.label}
                        <span className="text-slate-400 font-normal">({cat.count}筆)</span>
                      </span>
                      <span className="font-bold text-slate-900 dark:text-white">
                        {formatMoney(cat.amount, trip.baseCurrency)}{' '}
                        <span className="text-slate-400 font-normal">{cat.percentage}%</span>
                      </span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all"
                        style={{ width: `${cat.percentage}%`, backgroundColor: meta.color }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Export / Backup Actions */}
      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="text-xs text-slate-500 dark:text-slate-400">
          資料皆安全儲存在本機瀏覽器，建議旅程結束後匯出備份：
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
          >
            <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
            匯出 CSV (Excel)
          </button>
          <button
            type="button"
            onClick={handleExportJson}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
          >
            <Download className="w-4 h-4 text-teal-600" />
            備份 JSON
          </button>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
          >
            <Upload className="w-4 h-4 text-blue-600" />
            匯入還原
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            onChange={handleFileChange}
            className="hidden"
          />
        </div>
      </div>
    </div>
  );
}
