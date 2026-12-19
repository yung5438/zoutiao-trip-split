import { POOL_PAYER_ID, SettlementReport, Trip } from '../types';
import { CATEGORY_MAP, formatMoney } from '../constants/currencies';

/**
 * Formats a clean, LINE-friendly settlement report in Traditional Chinese.
 */
export function generateLineSettlementText(trip: Trip, report: SettlementReport): string {
  const lines: string[] = [];
  const base = trip.baseCurrency;

  lines.push(`✈️ 【${trip.name}】旅遊結算報表`);
  if (trip.destination) {
    lines.push(`📍 地點：${trip.destination}`);
  }
  lines.push(`💰 旅程總花費：${formatMoney(report.totalExpenses, base)}（共 ${trip.expenses.length} 筆）`);

  if (trip.poolEnabled && (report.poolTotalContributed > 0 || report.poolTotalSpent > 0)) {
    const custodianName =
      trip.members.find((m) => m.id === report.poolCustodianId)?.name ?? '財務長';
    lines.push(
      `🏦 公費池：入金 ${formatMoney(report.poolTotalContributed, base)} / 支出 ${formatMoney(
        report.poolTotalSpent,
        base
      )} / 剩餘 ${formatMoney(report.poolRemaining, base)}（由 ${custodianName} 保管）`
    );
  }

  lines.push('');
  lines.push('📊 【個人帳務明細】');
  for (const m of report.memberSummaries) {
    const status =
      m.netBalance > 0
        ? `應收回 ${formatMoney(m.netBalance, base)}`
        : m.netBalance < 0
          ? `需補繳 ${formatMoney(Math.abs(m.netBalance), base)}`
          : '已結清';
    lines.push(
      `• ${m.name}：實付 ${formatMoney(m.totalPaid, base)}｜應攤 ${formatMoney(
        m.totalShare,
        base
      )} → ${status}`
    );
  }

  lines.push('');
  lines.push('💸 【最佳化轉帳清單】（最少轉帳次數）');
  if (report.transfers.length === 0) {
    lines.push('🎉 全員帳目已完全平衡，無需轉帳！');
  } else {
    report.transfers.forEach((t, idx) => {
      const done = trip.settledTransferKeys.includes(t.key) ? ' ✅已結清' : '';
      lines.push(`${idx + 1}. ${t.fromName} ➜ ${t.toName}：${formatMoney(t.amount, base)}${done}`);
    });
  }

  lines.push('');
  lines.push('— 由「走跳記帳管家」一鍵產生');
  return lines.join('\n');
}

function escapeCsvCell(val: string | number): string {
  const str = String(val ?? '');
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

/**
 * Generates CSV content (with UTF-8 BOM) for Excel compatibility.
 */
export function generateTripCsv(trip: Trip): string {
  const memberMap = Object.fromEntries(trip.members.map((m) => [m.id, m.name]));
  const headers = [
    '日期',
    '項目',
    '分類',
    '原始幣別',
    '原始金額',
    `匯率(對${trip.baseCurrency})`,
    `折合${trip.baseCurrency}`,
    '付款人',
    '分攤方式',
    '分攤旅伴',
    '備註',
  ];

  const rows = trip.expenses.map((exp) => {
    const payerName =
      exp.payerId === POOL_PAYER_ID ? '公費池' : (memberMap[exp.payerId] ?? '未知');
    const participants =
      exp.splitType === 'custom' && exp.customSplits
        ? Object.entries(exp.customSplits)
            .filter(([, v]) => v > 0)
            .map(([id, v]) => `${memberMap[id] ?? id}(${v})`)
            .join('、')
        : exp.participantIds.map((id) => memberMap[id] ?? id).join('、');

    return [
      exp.date,
      exp.title,
      CATEGORY_MAP[exp.category]?.label ?? exp.category,
      exp.currency,
      exp.amount,
      exp.rateToBase,
      Math.round(exp.amount * exp.rateToBase * 100) / 100,
      payerName,
      exp.splitType === 'equal' ? 'AA平均' : '自訂金額',
      participants,
      exp.note ?? '',
    ]
      .map(escapeCsvCell)
      .join(',');
  });

  return '\uFEFF' + [headers.map(escapeCsvCell).join(','), ...rows].join('\r\n');
}

export function triggerFileDownload(content: string, filename: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
