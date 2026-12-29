import { ReceiptItem } from '../types';

export interface ParsedReceipt {
  kind: 'tw_invoice' | 'cn_invoice' | 'ai_receipt' | 'unknown';
  amount?: number;
  currency?: string;
  date?: string; // YYYY-MM-DD
  title?: string;
  receiptNo?: string;
  items: ReceiptItem[];
  /** For Taiwan e-Invoice: true if total items exceed items parsed from left QR */
  hasMoreItemsInRightQR?: boolean;
  /** Encoding hint from Taiwan left QR (0=Big5, 1=UTF-8, 2=Base64) */
  twEncoding?: string;
  rawText?: string;
}

const MAX_RECEIPT_ITEMS = 20;

function decodeBase64Utf8(b64: string): string {
  try {
    const cleaned = b64.trim();
    if (!cleaned) return '';
    const binary = atob(cleaned);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return new TextDecoder('utf-8', { fatal: false }).decode(bytes).trim();
  } catch {
    return b64.trim();
  }
}

function decodeItemName(rawName: string, encoding: string): string {
  const trimmed = rawName.trim();
  if (!trimmed) return '';
  if (encoding === '2') {
    return decodeBase64Utf8(trimmed);
  }
  return trimmed;
}

function parseItemTriplets(tokens: string[], encoding: string): ReceiptItem[] {
  const items: ReceiptItem[] = [];
  for (let i = 0; i + 2 < tokens.length && items.length < MAX_RECEIPT_ITEMS; i += 3) {
    const name = decodeItemName(tokens[i], encoding);
    const qty = parseFloat(tokens[i + 1]);
    const price = parseFloat(tokens[i + 2]);
    if (name && Number.isFinite(qty) && Number.isFinite(price)) {
      items.push({ name, qty, price });
    }
  }
  return items;
}

export function buildTitleFromItems(items: ReceiptItem[], fallback: string): string {
  if (items.length === 0) return fallback;
  const first = items[0].name.slice(0, 18);
  if (items.length === 1) return first;
  return `${first} 等 ${items.length} 項`;
}

/**
 * Checks whether a raw QR string is a Taiwan e-Invoice Right QR code (starts with `**`).
 */
export function isTaiwanRightQR(raw: string): boolean {
  return raw.trim().startsWith('**');
}

/**
 * Parses Taiwan e-Invoice Right QR code (`**...`) into additional line items.
 */
export function parseTaiwanRightQR(raw: string, encoding = '1'): ReceiptItem[] {
  const trimmed = raw.trim();
  if (!trimmed.startsWith('**')) return [];
  let body = trimmed.slice(2);
  if (body.startsWith(':')) body = body.slice(1);
  if (!body) return [];
  const tokens = body.split(':');
  return parseItemTriplets(tokens, encoding);
}

/**
 * Merges right QR items into an already-parsed Taiwan e-Invoice Left QR result.
 */
export function mergeTaiwanRightQR(left: ParsedReceipt, rightRaw: string): ParsedReceipt {
  const extra = parseTaiwanRightQR(rightRaw, left.twEncoding ?? '1');
  const merged = [...left.items, ...extra].slice(0, MAX_RECEIPT_ITEMS);
  return {
    ...left,
    items: merged,
    title: buildTitleFromItems(merged, left.title ?? '電子發票消費'),
    hasMoreItemsInRightQR: false,
  };
}

/**
 * Parses Taiwan Ministry of Finance e-Invoice Left QR code.
 * Spec:
 * - [0..9]   10 chars: Invoice No (2 uppercase letters + 8 digits)
 * - [10..16]  7 chars: ROC Date (YYYMMDD)
 * - [17..20]  4 chars: Random code
 * - [21..28]  8 chars: Sales amount (hex)
 * - [29..36]  8 chars: Total amount including tax (hex)
 * - [37..44]  8 chars: Buyer Tax ID
 * - [45..52]  8 chars: Seller Tax ID
 * - [53..76] 24 chars: AES verification code
 * - [77..]    optional `:custom:totalCount:qrCount:encoding:name:qty:price...`
 */
function parseTaiwanLeftQR(raw: string): ParsedReceipt | null {
  const text = raw.trim();
  if (text.length < 77) return null;

  const invNo = text.slice(0, 10);
  if (!/^[A-Z]{2}\d{8}$/.test(invNo)) return null;

  const rocDate = text.slice(10, 17);
  if (!/^\d{7}$/.test(rocDate)) return null;

  const totalHex = text.slice(29, 37);
  if (!/^[0-9a-fA-F]{8}$/.test(totalHex)) return null;

  const rocYear = parseInt(rocDate.slice(0, 3), 10);
  const month = parseInt(rocDate.slice(3, 5), 10);
  const day = parseInt(rocDate.slice(5, 7), 10);
  if (month < 1 || month > 12 || day < 1 || day > 31) return null;

  const year = rocYear + 1911;
  const isoDate = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
  const totalAmount = parseInt(totalHex, 16);
  const formattedInvNo = `${invNo.slice(0, 2)}-${invNo.slice(2)}`;

  let items: ReceiptItem[] = [];
  let hasMore = false;
  let encoding = '1';

  if (text.length > 77) {
    let tail = text.slice(77);
    if (tail.startsWith(':')) tail = tail.slice(1);
    const parts = tail.split(':');
    // Standard format: [0]=**********, [1]=totalCount, [2]=qrCount, [3]=encoding, [4..]=items
    if (parts.length >= 4) {
      const totalCount = parseInt(parts[1], 10);
      const qrCount = parseInt(parts[2], 10);
      encoding = parts[3]?.trim() || '1';
      items = parseItemTriplets(parts.slice(4), encoding);
      if (Number.isFinite(totalCount) && Number.isFinite(qrCount) && totalCount > qrCount) {
        hasMore = true;
      }
    }
  }

  return {
    kind: 'tw_invoice',
    amount: totalAmount,
    currency: 'TWD',
    date: isoDate,
    receiptNo: formattedInvNo,
    items,
    title: buildTitleFromItems(items, `發票 ${formattedInvNo}`),
    hasMoreItemsInRightQR: hasMore,
    twEncoding: encoding,
    rawText: text,
  };
}

/**
 * Parses China VAT invoice QR code.
 * Format: `01,<type>,<invoiceCode>,<invoiceNo>,<amount>,<YYYYMMDD>,<checkCode>,...`
 */
function parseChinaInvoiceQR(raw: string): ParsedReceipt | null {
  const text = raw.trim();
  if (!text.startsWith('01,')) return null;
  const parts = text.split(',');
  if (parts.length < 6) return null;

  const invNo = parts[3]?.trim();
  const amount = parseFloat(parts[4]);
  const rawDate = parts[5]?.trim();

  if (!Number.isFinite(amount) || amount <= 0) return null;

  let isoDate: string | undefined;
  if (/^\d{8}$/.test(rawDate)) {
    isoDate = `${rawDate.slice(0, 4)}-${rawDate.slice(4, 6)}-${rawDate.slice(6, 8)}`;
  }

  return {
    kind: 'cn_invoice',
    amount,
    currency: 'CNY',
    date: isoDate,
    receiptNo: invNo || undefined,
    items: [],
    title: invNo ? `發票 ${invNo}` : '中國發票消費',
    rawText: text,
  };
}

/**
 * Main entry point: parses any scanned receipt QR code string.
 */
export function parseReceiptQR(raw: string): ParsedReceipt {
  const trimmed = (raw ?? '').trim();
  if (!trimmed) {
    return { kind: 'unknown', items: [], rawText: '' };
  }

  const tw = parseTaiwanLeftQR(trimmed);
  if (tw) return tw;

  const cn = parseChinaInvoiceQR(trimmed);
  if (cn) return cn;

  return {
    kind: 'unknown',
    items: [],
    rawText: trimmed,
  };
}
