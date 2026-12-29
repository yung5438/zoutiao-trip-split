import { getAI, getGenerativeModel, GoogleAIBackend, Schema } from 'firebase/ai';
import { app } from './firebase';
import { ParsedReceipt } from './receiptParser';
import { CURRENCIES } from '../constants/currencies';

const SUPPORTED_CODES = new Set(CURRENCIES.map((c) => c.code));

/**
 * Resizes and compresses a receipt photo to JPEG (~1280px max width) for fast mobile uploads.
 */
async function compressImageToBase64(file: File): Promise<{ base64: string; mimeType: string }> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(url);
      const maxDim = 1280;
      let { width, height } = img;
      if (width > maxDim || height > maxDim) {
        const ratio = Math.min(maxDim / width, maxDim / height);
        width = Math.round(width * ratio);
        height = Math.round(height * ratio);
      }
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        reject(new Error('Canvas context unavailable'));
        return;
      }
      ctx.drawImage(img, 0, 0, width, height);
      const dataUrl = canvas.toDataURL('image/jpeg', 0.8);
      const base64 = dataUrl.split(',')[1] ?? '';
      resolve({ base64, mimeType: 'image/jpeg' });
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('無法讀取圖片檔案'));
    };
    img.src = url;
  });
}

const receiptResponseSchema = Schema.object({
  properties: {
    title: Schema.string({
      description: 'Store name or concise Traditional Chinese description of the purchase (max 20 chars)',
    }),
    amount: Schema.number({
      description: 'Final total amount paid on the receipt (tax included)',
    }),
    currency: Schema.string({
      description: '3-letter ISO currency code such as JPY, KRW, VND, THB, USD, EUR, TWD, HKD, SGD, CNY, GBP, AUD',
    }),
    date: Schema.string({
      description: 'Receipt date in YYYY-MM-DD format if visible, otherwise empty string',
    }),
    receiptNo: Schema.string({
      description: 'Receipt or invoice number if visible, otherwise empty string',
    }),
    items: Schema.array({
      items: Schema.object({
        properties: {
          name: Schema.string(),
          qty: Schema.number(),
          price: Schema.number(),
        },
        required: ['name', 'qty', 'price'],
      }),
      description: 'Up to 10 key line items on the receipt',
    }),
  },
  required: ['title', 'amount', 'currency'],
});

interface AiReceiptJson {
  title?: string;
  amount?: number;
  currency?: string;
  date?: string;
  receiptNo?: string;
  items?: { name: string; qty: number; price: number }[];
}

/**
 * Analyzes a domestic or foreign receipt photo using Firebase AI Logic (Gemini 2.5 Flash).
 */
export async function analyzeReceiptWithAI(
  file: File,
  defaultCurrency: string
): Promise<ParsedReceipt> {
  if (!navigator.onLine) {
    throw new Error('目前處於離線狀態，AI 拍照辨識需要網路連線。');
  }

  const { base64, mimeType } = await compressImageToBase64(file);

  const ai = getAI(app, { backend: new GoogleAIBackend() });
  const model = getGenerativeModel(ai, {
    model: 'gemini-2.5-flash',
    generationConfig: {
      responseMimeType: 'application/json',
      responseSchema: receiptResponseSchema,
    },
  });

  const prompt = [
    '你是一位精通各國收據的旅遊記帳助手。請辨識這張收據照片中的消費資訊：',
    '1. 找出最終「含稅實付總金額」(amount)，不要抓成找零或小計。',
    `2. 判斷幣別 (currency)，限用三碼英文代號（若無法判斷請回傳 ${defaultCurrency}）。`,
    '3. 用簡短繁體中文給出「店名或消費名稱」(title，20字以內，例如：一蘭拉麵、Lawson 便利商店)。',
    '4. 若看得到消費日期，轉成 YYYY-MM-DD (date)；若為民國年請加上 1911 轉西元年。',
    '5. 若有發票號碼或收據編號填入 receiptNo，並列出最多 10 項主要品項 (items)。',
  ].join('\n');

  const result = await model.generateContent([
    prompt,
    {
      inlineData: {
        data: base64,
        mimeType,
      },
    },
  ]);

  const text = result.response.text();
  const parsed = JSON.parse(text) as AiReceiptJson;

  const rawCurrency = (parsed.currency ?? defaultCurrency).toUpperCase().trim();
  const currency = SUPPORTED_CODES.has(rawCurrency) ? rawCurrency : defaultCurrency;
  const amount = typeof parsed.amount === 'number' && parsed.amount > 0 ? parsed.amount : undefined;
  const validDate =
    parsed.date && /^\d{4}-\d{2}-\d{2}$/.test(parsed.date.trim())
      ? parsed.date.trim()
      : undefined;

  const items = Array.isArray(parsed.items)
    ? parsed.items
        .filter((it) => it && typeof it.name === 'string' && Number.isFinite(it.price))
        .slice(0, 20)
        .map((it) => ({
          name: it.name.trim(),
          qty: Number.isFinite(it.qty) && it.qty > 0 ? it.qty : 1,
          price: it.price,
        }))
    : [];

  return {
    kind: 'ai_receipt',
    title: parsed.title?.trim() || '收據消費',
    amount,
    currency,
    date: validDate,
    receiptNo: parsed.receiptNo?.trim() || undefined,
    items,
  };
}
