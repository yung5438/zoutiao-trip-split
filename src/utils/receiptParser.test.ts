import { describe, expect, it } from 'vitest';
import {
  isTaiwanRightQR,
  mergeTaiwanRightQR,
  parseReceiptQR,
} from './receiptParser';

// Helper to build a valid 77-char Taiwan e-Invoice Left QR prefix
function makeTwLeftPrefix(invNo: string, rocDate: string, totalAmount: number): string {
  const rand = '1234';
  const salesHex = totalAmount.toString(16).padStart(8, '0');
  const totalHex = totalAmount.toString(16).padStart(8, '0');
  const buyer = '00000000';
  const seller = '12345678';
  const aes = 'ABCDEFGHIJKLMNOPQRSTUVWX'; // 24 chars
  return `${invNo}${rocDate}${rand}${salesHex}${totalHex}${buyer}${seller}${aes}`;
}

describe('receiptParser', () => {
  it('parses Taiwan e-Invoice left QR with UTF-8 items', () => {
    const prefix = makeTwLeftPrefix('AB12345678', '1151229', 350);
    const raw = `${prefix}:**********:3:2:1:御飯糰:2:45:拿鐵咖啡:1:65`;
    const res = parseReceiptQR(raw);

    expect(res.kind).toBe('tw_invoice');
    expect(res.amount).toBe(350);
    expect(res.currency).toBe('TWD');
    expect(res.date).toBe('2026-12-29');
    expect(res.receiptNo).toBe('AB-12345678');
    expect(res.items).toEqual([
      { name: '御飯糰', qty: 2, price: 45 },
      { name: '拿鐵咖啡', qty: 1, price: 65 },
    ]);
    expect(res.title).toBe('御飯糰 等 2 項');
    expect(res.hasMoreItemsInRightQR).toBe(true);
  });

  it('parses Taiwan e-Invoice left QR with Base64-encoded items', () => {
    const prefix = makeTwLeftPrefix('CD87654321', '1150105', 120);
    // UTF-8 Base64 for "茶葉蛋"
    const teaEggB64 = btoa(
      String.fromCharCode(...new TextEncoder().encode('茶葉蛋'))
    );
    const raw = `${prefix}:**********:1:1:2:${teaEggB64}:2:13`;
    const res = parseReceiptQR(raw);

    expect(res.kind).toBe('tw_invoice');
    expect(res.amount).toBe(120);
    expect(res.date).toBe('2026-01-05');
    expect(res.items).toEqual([{ name: '茶葉蛋', qty: 2, price: 13 }]);
    expect(res.title).toBe('茶葉蛋');
    expect(res.hasMoreItemsInRightQR).toBe(false);
  });

  it('merges Taiwan e-Invoice right QR items cleanly', () => {
    const prefix = makeTwLeftPrefix('EF11223344', '1151229', 500);
    const left = parseReceiptQR(`${prefix}:**********:2:1:1:牛肉麵:1:250`);
    const rightRaw = '**:燙青菜:1:50:滷味拼盤:1:200';

    expect(isTaiwanRightQR(rightRaw)).toBe(true);
    const merged = mergeTaiwanRightQR(left, rightRaw);

    expect(merged.items).toHaveLength(3);
    expect(merged.items[1]).toEqual({ name: '燙青菜', qty: 1, price: 50 });
    expect(merged.title).toBe('牛肉麵 等 3 項');
    expect(merged.hasMoreItemsInRightQR).toBe(false);
  });

  it('parses Taiwan e-Invoice without item details safely', () => {
    const prefix = makeTwLeftPrefix('GH99887766', '1150815', 1280);
    const res = parseReceiptQR(prefix);

    expect(res.kind).toBe('tw_invoice');
    expect(res.amount).toBe(1280);
    expect(res.date).toBe('2026-08-15');
    expect(res.items).toEqual([]);
    expect(res.title).toBe('發票 GH-99887766');
  });

  it('parses China VAT invoice QR code', () => {
    const raw = '01,04,031001900111,88776655,268.50,20261229,123456,ABCD';
    const res = parseReceiptQR(raw);

    expect(res.kind).toBe('cn_invoice');
    expect(res.amount).toBe(268.5);
    expect(res.currency).toBe('CNY');
    expect(res.date).toBe('2026-12-29');
    expect(res.receiptNo).toBe('88776655');
  });

  it('handles unknown/malformed QR strings gracefully without throwing', () => {
    expect(parseReceiptQR('https://example.com/promo').kind).toBe('unknown');
    expect(parseReceiptQR('').kind).toBe('unknown');
    expect(parseReceiptQR('RANDOM_GARBAGE_123').kind).toBe('unknown');
  });
});
