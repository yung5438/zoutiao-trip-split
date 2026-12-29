import { useState } from 'react';
import { X, Check, Wallet, Trash2, ScanLine, AlertTriangle, ReceiptText } from 'lucide-react';
import {
  Expense,
  ExpenseCategory,
  POOL_PAYER_ID,
  ReceiptItem,
  SplitType,
  Trip,
} from '../types';
import { CATEGORIES, CURRENCIES, formatMoney } from '../constants/currencies';
import { CategoryIcon } from './CategoryIcon';
import { generateId, getTodayISO } from '../utils/storage';
import { ReceiptScanner } from './ReceiptScanner';
import { ParsedReceipt } from '../utils/receiptParser';

interface ExpenseModalProps {
  trip: Trip;
  initialExpense?: Expense;
  onClose: () => void;
  onSave: (expense: Expense) => void;
  onDelete?: (expenseId: string) => void;
}

const QUICK_TITLES = ['午餐', '晚餐', '早餐/咖啡', '計程車', '交通票券', '住宿', '門票', '伴手禮'];

export function ExpenseModal({
  trip,
  initialExpense,
  onClose,
  onSave,
  onDelete,
}: ExpenseModalProps) {
  const [title, setTitle] = useState(initialExpense?.title ?? '');
  const [amountStr, setAmountStr] = useState(
    initialExpense ? String(initialExpense.amount) : ''
  );
  const defaultCurrency = initialExpense?.currency ?? trip.localCurrency ?? trip.baseCurrency;
  const [currency, setCurrency] = useState(defaultCurrency);
  const [rateStr, setRateStr] = useState(
    String(
      initialExpense?.rateToBase ??
        (defaultCurrency === trip.baseCurrency ? 1 : (trip.exchangeRates[defaultCurrency] ?? 1))
    )
  );
  const [category, setCategory] = useState<ExpenseCategory>(
    initialExpense?.category ?? 'food'
  );
  const [payerId, setPayerId] = useState(
    initialExpense?.payerId ?? trip.members[0]?.id ?? POOL_PAYER_ID
  );
  const [splitType, setSplitType] = useState<SplitType>(
    initialExpense?.splitType ?? 'equal'
  );
  const [participantIds, setParticipantIds] = useState<string[]>(
    initialExpense?.participantIds ?? trip.members.map((m) => m.id)
  );
  const [customSplits, setCustomSplits] = useState<Record<string, string>>(() => {
    const map: Record<string, string> = {};
    for (const m of trip.members) {
      map[m.id] =
        initialExpense?.customSplits?.[m.id] !== undefined
          ? String(initialExpense.customSplits[m.id])
          : '';
    }
    return map;
  });
  const [date, setDate] = useState(initialExpense?.date ?? getTodayISO());
  const [note, setNote] = useState(initialExpense?.note ?? '');
  const [receiptNo, setReceiptNo] = useState<string | undefined>(initialExpense?.receiptNo);
  const [receiptItems, setReceiptItems] = useState<ReceiptItem[]>(
    initialExpense?.receiptItems ?? []
  );
  const [scannerOpen, setScannerOpen] = useState(false);
  const [scanSuccessMsg, setScanSuccessMsg] = useState<string | null>(null);

  const duplicateExpense = receiptNo
    ? trip.expenses.find(
        (e) => e.id !== initialExpense?.id && e.receiptNo && e.receiptNo === receiptNo
      )
    : undefined;
  const duplicatePayerName = duplicateExpense
    ? duplicateExpense.payerId === POOL_PAYER_ID
      ? '公費池'
      : (trip.members.find((m) => m.id === duplicateExpense.payerId)?.name ?? '旅伴')
    : '';

  const handleReceiptScanned = (parsed: ParsedReceipt) => {
    setScannerOpen(false);
    if (parsed.amount !== undefined && parsed.amount > 0) {
      setAmountStr(String(parsed.amount));
    }
    if (parsed.currency) {
      setCurrency(parsed.currency);
      const nextRate =
        parsed.currency === trip.baseCurrency
          ? 1
          : (trip.exchangeRates[parsed.currency] ?? 1);
      setRateStr(String(nextRate));
    }
    if (parsed.title) {
      setTitle(parsed.title);
    }
    if (parsed.date) {
      setDate(parsed.date);
    }
    // User confirmed default category for scanned receipts: 餐飲美食 ('food')
    setCategory('food');
    if (parsed.receiptNo) {
      setReceiptNo(parsed.receiptNo);
      if (!note.trim()) {
        setNote(`發票 ${parsed.receiptNo}`);
      }
    }
    if (parsed.items.length > 0) {
      setReceiptItems(parsed.items.slice(0, 20));
    }
    setScanSuccessMsg(
      parsed.kind === 'ai_receipt'
        ? '✨ AI 已自動帶入國外收據資訊，請確認付款人與分攤人！'
        : '✅ 已讀取收據 QR Code 並自動帶入欄位，請確認付款人與分攤人！'
    );
  };

  const handleAttachRawNote = (rawText: string) => {
    setScannerOpen(false);
    setNote((prev) => (prev ? `${prev} | ${rawText}` : rawText));
  };

  const parsedAmount = parseFloat(amountStr) || 0;
  const parsedRate = currency === trip.baseCurrency ? 1 : parseFloat(rateStr) || 0;
  const convertedBase = parsedAmount * parsedRate;

  const handleCurrencyChange = (nextCurrency: string) => {
    setCurrency(nextCurrency);
    const nextRate = nextCurrency === trip.baseCurrency ? 1 : (trip.exchangeRates[nextCurrency] ?? 1);
    setRateStr(String(nextRate));
  };

  const toggleParticipant = (id: string) => {
    setParticipantIds((prev) => {
      if (prev.includes(id)) {
        if (prev.length === 1) return prev; // Keep at least 1 participant
        return prev.filter((p) => p !== id);
      }
      return [...prev, id];
    });
  };

  const selectAllParticipants = () => {
    setParticipantIds(trip.members.map((m) => m.id));
  };

  const customSum = Object.values(customSplits).reduce((acc, v) => acc + (parseFloat(v) || 0), 0);
  const customDiff = Math.round((parsedAmount - customSum) * 100) / 100;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (parsedAmount <= 0 || !title.trim()) return;
    if (currency !== trip.baseCurrency && parsedRate <= 0) return;

    let finalCustomSplits: Record<string, number> | undefined;
    if (splitType === 'custom') {
      finalCustomSplits = {};
      for (const [id, val] of Object.entries(customSplits)) {
        const num = parseFloat(val) || 0;
        if (num > 0) finalCustomSplits[id] = num;
      }
      if (Object.keys(finalCustomSplits).length === 0) return;
    }

    if (duplicateExpense) {
      const ok = window.confirm(
        `這張發票（${receiptNo}）已由 ${duplicatePayerName} 記過了，確定還要再記一次嗎？`
      );
      if (!ok) return;
    }

    const expense: Expense = {
      id: initialExpense?.id ?? generateId('exp'),
      title: title.trim(),
      category,
      amount: parsedAmount,
      currency,
      rateToBase: currency === trip.baseCurrency ? 1 : parsedRate,
      payerId,
      splitType,
      participantIds: splitType === 'equal' ? participantIds : Object.keys(finalCustomSplits ?? {}),
      customSplits: finalCustomSplits,
      date,
      note: note.trim() || undefined,
      receiptNo: receiptNo || undefined,
      receiptItems: receiptItems.length > 0 ? receiptItems.slice(0, 20) : undefined,
      createdAt: initialExpense?.createdAt ?? Date.now(),
    };

    onSave(expense);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/60 backdrop-blur-xs p-0 sm:p-4 overflow-hidden">
      <div className="w-full max-w-full sm:max-w-lg max-h-[90dvh] flex flex-col rounded-t-3xl sm:rounded-2xl bg-white dark:bg-slate-900 shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-4 sm:px-5 py-3.5 sm:py-4 border-b border-slate-100 dark:border-slate-800 shrink-0">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            {initialExpense ? '編輯花費' : '記一筆花費'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-full text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="overflow-y-auto overflow-x-hidden p-4 sm:p-5 space-y-4 sm:space-y-5">
          {/* Scan Receipt QR / AI Photo Button */}
          <div className="space-y-2">
            <button
              type="button"
              onClick={() => setScannerOpen(true)}
              className="w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-[#1d1e22] dark:bg-amber-400 hover:bg-slate-800 dark:hover:bg-amber-300 text-amber-300 dark:text-slate-950 py-3 px-4 text-sm font-extrabold shadow-xs transition-colors cursor-pointer"
            >
              <ScanLine className="w-4 h-4" />
              <span>掃描收據 QR ／ AI 拍照辨識（國內外適用）</span>
            </button>

            {scanSuccessMsg && (
              <p className="text-xs font-semibold text-teal-700 dark:text-teal-400 bg-teal-50 dark:bg-teal-950/40 border border-teal-200 dark:border-teal-800 rounded-xl px-3 py-2">
                {scanSuccessMsg}
              </p>
            )}

            {duplicateExpense && (
              <div className="flex items-start gap-2 text-xs font-semibold text-amber-800 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-700 rounded-xl px-3 py-2.5">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
                <span>
                  提醒：這張發票（{receiptNo}）已由 <strong>{duplicatePayerName}</strong> 記過（
                  {duplicateExpense.title}），請確認是否重複記帳！
                </span>
              </div>
            )}
          </div>

          {/* Amount & Currency */}
          <div className="rounded-2xl bg-teal-50/70 dark:bg-teal-950/30 border border-teal-200/80 dark:border-teal-800/60 p-3.5 sm:p-4 space-y-3">
            <div className="flex items-center gap-2 min-w-0">
              <select
                value={currency}
                onChange={(e) => handleCurrencyChange(e.target.value)}
                className="shrink-0 w-24 sm:w-28 rounded-xl border border-teal-200 dark:border-teal-800 bg-white dark:bg-slate-900 px-2.5 py-2.5 text-sm font-bold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-500"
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
                placeholder="輸入金額"
                value={amountStr}
                onChange={(e) => setAmountStr(e.target.value)}
                className="min-w-0 w-full flex-1 text-right text-xl sm:text-2xl font-extrabold tracking-tight bg-white dark:bg-slate-900 rounded-xl border border-teal-200 dark:border-teal-800 px-3 py-2 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-500"
              />
            </div>

            {currency !== trip.baseCurrency && (
              <div className="flex items-center justify-between flex-wrap text-xs text-teal-800 dark:text-teal-300 gap-2">
                <div className="flex items-center gap-1.5">
                  <span>匯率 1 {currency} =</span>
                  <input
                    type="number"
                    step="any"
                    min="0"
                    value={rateStr}
                    onChange={(e) => setRateStr(e.target.value)}
                    className="w-20 rounded-md border border-teal-300 dark:border-teal-700 bg-white dark:bg-slate-900 px-1.5 py-0.5 text-right font-mono text-slate-900 dark:text-white"
                  />
                  <span>{trip.baseCurrency}</span>
                </div>
                <span className="font-bold">
                  折合 {formatMoney(convertedBase, trip.baseCurrency)}
                </span>
              </div>
            )}
          </div>

          {/* Title & Quick Chips */}
          <div className="space-y-2">
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400">
              花費項目 *
            </label>
            <input
              type="text"
              required
              placeholder="例如：新宿燒肉晚餐、機場巴士"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 py-2.5 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-500"
            />
            <div className="flex flex-wrap gap-1.5">
              {QUICK_TITLES.map((qt) => (
                <button
                  key={qt}
                  type="button"
                  onClick={() => setTitle(qt)}
                  className="text-xs px-2.5 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-teal-100 dark:hover:bg-teal-900/50 hover:text-teal-700 dark:hover:text-teal-300 transition-colors cursor-pointer"
                >
                  {qt}
                </button>
              ))}
            </div>
          </div>

          {/* Category */}
          <div className="space-y-2">
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400">
              分類
            </label>
            <div className="grid grid-cols-3 gap-2">
              {CATEGORIES.map((cat) => {
                const active = category === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setCategory(cat.id)}
                    className={`flex items-center justify-center gap-1.5 rounded-xl py-2 px-2 text-xs font-semibold border transition-all cursor-pointer ${
                      active
                        ? 'border-teal-600 bg-teal-50 dark:bg-teal-950/50 text-teal-700 dark:text-teal-300 ring-1 ring-teal-600'
                        : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/60 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                    }`}
                  >
                    <CategoryIcon category={cat.id} className="w-3.5 h-3.5" />
                    <span>{cat.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Payer (誰先付) */}
          <div className="space-y-2">
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400">
              由誰先付？
            </label>
            <div className="flex flex-wrap gap-2">
              {trip.poolEnabled && (
                <button
                  type="button"
                  onClick={() => setPayerId(POOL_PAYER_ID)}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-sm font-semibold border transition-all cursor-pointer ${
                    payerId === POOL_PAYER_ID
                      ? 'border-amber-500 bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 ring-1 ring-amber-500'
                      : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  <Wallet className="w-4 h-4" />
                  公費池
                </button>
              )}
              {trip.members.map((m) => {
                const active = payerId === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setPayerId(m.id)}
                    className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-sm font-semibold border transition-all cursor-pointer ${
                      active
                        ? 'border-teal-600 bg-teal-600 text-white shadow-xs'
                        : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700'
                    }`}
                  >
                    <span
                      className="w-2.5 h-2.5 rounded-full border border-white/60"
                      style={{ backgroundColor: m.color }}
                    />
                    {m.name}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Split Method (AA vs Custom) */}
          <div className="space-y-2.5 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 bg-slate-50/50 dark:bg-slate-800/30">
            <div className="flex items-center justify-between">
              <div className="inline-flex rounded-lg bg-slate-200/80 dark:bg-slate-800 p-0.5 text-xs font-semibold">
                <button
                  type="button"
                  onClick={() => setSplitType('equal')}
                  className={`px-3 py-1.5 rounded-md transition-colors cursor-pointer ${
                    splitType === 'equal'
                      ? 'bg-white dark:bg-slate-700 text-teal-700 dark:text-teal-300 shadow-xs'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  AA 平均分攤
                </button>
                <button
                  type="button"
                  onClick={() => setSplitType('custom')}
                  className={`px-3 py-1.5 rounded-md transition-colors cursor-pointer ${
                    splitType === 'custom'
                      ? 'bg-white dark:bg-slate-700 text-teal-700 dark:text-teal-300 shadow-xs'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  自訂金額
                </button>
              </div>

              {splitType === 'equal' && (
                <button
                  type="button"
                  onClick={selectAllParticipants}
                  className="text-xs font-medium text-teal-600 dark:text-teal-400 hover:underline cursor-pointer"
                >
                  全選（{trip.members.length} 人）
                </button>
              )}
            </div>

            {splitType === 'equal' ? (
              <>
                <div className="flex flex-wrap gap-2">
                  {trip.members.map((m) => {
                    const selected = participantIds.includes(m.id);
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => toggleParticipant(m.id)}
                        className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold border transition-all cursor-pointer ${
                          selected
                            ? 'border-teal-600 bg-teal-50 dark:bg-teal-950/60 text-teal-800 dark:text-teal-200'
                            : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-400 line-through'
                        }`}
                      >
                        {selected && <Check className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />}
                        {m.name}
                      </button>
                    );
                  })}
                </div>
                {parsedAmount > 0 && participantIds.length > 0 && (
                  <p className="text-xs text-slate-600 dark:text-slate-400">
                    共 <strong className="text-slate-900 dark:text-white">{participantIds.length}</strong> 人平分，每人{' '}
                    <strong className="text-teal-700 dark:text-teal-400">
                      {formatMoney(parsedAmount / participantIds.length, currency)}
                    </strong>
                    {currency !== trip.baseCurrency && (
                      <span>
                        （約 {formatMoney(convertedBase / participantIds.length, trip.baseCurrency)}）
                      </span>
                    )}
                  </p>
                )}
              </>
            ) : (
              <div className="space-y-2">
                {trip.members.map((m) => (
                  <div key={m.id} className="flex items-center justify-between gap-3">
                    <span className="text-sm font-medium text-slate-700 dark:text-slate-200">
                      {m.name}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs text-slate-400">{currency}</span>
                      <input
                        type="number"
                        step="any"
                        min="0"
                        placeholder="0"
                        value={customSplits[m.id] ?? ''}
                        onChange={(e) =>
                          setCustomSplits((prev) => ({ ...prev, [m.id]: e.target.value }))
                        }
                        className="w-28 text-right rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-sm text-slate-900 dark:text-white"
                      />
                    </div>
                  </div>
                ))}
                <div className="text-xs text-right pt-1">
                  {Math.abs(customDiff) < 0.01 ? (
                    <span className="text-emerald-600 dark:text-emerald-400 font-semibold">
                      ✓ 金額已完全分配
                    </span>
                  ) : (
                    <span className="text-amber-600 dark:text-amber-400">
                      尚餘 {formatMoney(customDiff, currency)} 未分配（儲存時將依比例自動歸一化）
                    </span>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Date & Note */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                消費日期
              </label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                備註（選填）
              </label>
              <input
                type="text"
                placeholder="例如：現金支付、含稅"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-white"
              />
            </div>
          </div>

          {/* Parsed Receipt Line Items Preview */}
          {receiptItems.length > 0 && (
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 p-3.5 space-y-2">
              <div className="flex items-center justify-between text-xs font-bold text-slate-700 dark:text-slate-200">
                <span className="inline-flex items-center gap-1.5">
                  <ReceiptText className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
                  收據品項明細（{receiptItems.length} 項）
                </span>
                {receiptNo && (
                  <span className="font-mono text-[11px] text-slate-400">{receiptNo}</span>
                )}
              </div>
              <ul className="space-y-1 max-h-32 overflow-y-auto text-xs text-slate-600 dark:text-slate-300">
                {receiptItems.map((it, idx) => (
                  <li key={idx} className="flex items-center justify-between gap-2">
                    <span className="truncate">
                      {it.name} × {it.qty}
                    </span>
                    <span className="font-mono shrink-0">
                      {formatMoney(it.price, currency)}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Footer Buttons */}
          <div className="flex items-center justify-between pt-2">
            {initialExpense && onDelete ? (
              <button
                type="button"
                onClick={() => {
                  if (window.confirm('確定要刪除這筆花費嗎？')) {
                    onDelete(initialExpense.id);
                  }
                }}
                className="inline-flex items-center gap-1 text-sm font-medium text-rose-600 dark:text-rose-400 hover:underline cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
                刪除
              </button>
            ) : (
              <span />
            )}

            <div className="flex gap-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl px-4 py-2.5 text-sm font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                取消
              </button>
              <button
                type="submit"
                className="rounded-xl bg-teal-600 hover:bg-teal-700 text-white px-6 py-2.5 text-sm font-semibold shadow-sm cursor-pointer"
              >
                {initialExpense ? '儲存修改' : '確認記帳'}
              </button>
            </div>
          </div>
        </form>
      </div>

      {scannerOpen && (
        <ReceiptScanner
          defaultCurrency={currency}
          onClose={() => setScannerOpen(false)}
          onScanned={handleReceiptScanned}
          onAttachRawNote={handleAttachRawNote}
        />
      )}
    </div>
  );
}
