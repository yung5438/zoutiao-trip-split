import { useEffect, useRef, useState } from 'react';
import {
  X,
  QrCode,
  Sparkles,
  Image as ImageIcon,
  Flashlight,
  Camera,
  Loader2,
  CheckCircle2,
  AlertTriangle,
  WifiOff,
} from 'lucide-react';
import type QrScannerType from 'qr-scanner';
import {
  ParsedReceipt,
  isTaiwanRightQR,
  mergeTaiwanRightQR,
  parseReceiptQR,
} from '../utils/receiptParser';
import { formatMoney } from '../constants/currencies';

interface ReceiptScannerProps {
  defaultCurrency: string;
  onClose: () => void;
  onScanned: (result: ParsedReceipt) => void;
  onAttachRawNote: (rawText: string) => void;
}

type ScanMode = 'qr' | 'ai';

export function ReceiptScanner({
  defaultCurrency,
  onClose,
  onScanned,
  onAttachRawNote,
}: ReceiptScannerProps) {
  const [mode, setMode] = useState<ScanMode>('qr');
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const scannerRef = useRef<QrScannerType | null>(null);
  const qrCameraInputRef = useRef<HTMLInputElement | null>(null);
  const qrFileInputRef = useRef<HTMLInputElement | null>(null);
  const aiFileInputRef = useRef<HTMLInputElement | null>(null);

  const isLineBrowser = /\bLine\//i.test(navigator.userAgent);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [hasFlash, setHasFlash] = useState(false);
  const [flashOn, setFlashOn] = useState(false);
  const [showSlowTip, setShowSlowTip] = useState(false);

  // Two-step Taiwan e-Invoice state (left QR scanned, optionally scan right QR)
  const [pendingLeft, setPendingLeft] = useState<ParsedReceipt | null>(null);
  const [waitingRightQR, setWaitingRightQR] = useState(false);
  const pendingLeftRef = useRef<ParsedReceipt | null>(null);
  const waitingRightRef = useRef(false);
  const [unknownRaw, setUnknownRaw] = useState<string | null>(null);

  useEffect(() => {
    pendingLeftRef.current = pendingLeft;
  }, [pendingLeft]);

  useEffect(() => {
    waitingRightRef.current = waitingRightQR;
  }, [waitingRightQR]);

  // AI Photo recognition state
  const [aiPreviewUrl, setAiPreviewUrl] = useState<string | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);

  const handleDecodedText = (raw: string) => {
    const trimmed = raw.trim();
    if (!trimmed) return;

    // Step 2: waiting for Taiwan e-Invoice Right QR
    if (waitingRightRef.current && pendingLeftRef.current) {
      if (isTaiwanRightQR(trimmed)) {
        const merged = mergeTaiwanRightQR(pendingLeftRef.current, trimmed);
        scannerRef.current?.stop();
        onScanned(merged);
      }
      return;
    }

    // Ignore right QR if left hasn't been scanned yet
    if (isTaiwanRightQR(trimmed)) {
      return;
    }

    const parsed = parseReceiptQR(trimmed);
    if (parsed.kind === 'unknown') {
      scannerRef.current?.pause();
      setUnknownRaw(trimmed);
      return;
    }

    if (parsed.kind === 'tw_invoice' && parsed.hasMoreItemsInRightQR) {
      scannerRef.current?.pause();
      setPendingLeft(parsed);
      return;
    }

    scannerRef.current?.stop();
    onScanned(parsed);
  };

  // Start / stop live QR camera when mode === 'qr'
  useEffect(() => {
    if (mode !== 'qr') return;

    let active = true;
    let slowTimer: number | undefined;
    setCameraError(null);
    setShowSlowTip(false);

    (async () => {
      try {
        const QrScanner = (await import('qr-scanner')).default;
        if (!active || !videoRef.current) return;

        const scanner = new QrScanner(
          videoRef.current,
          (result) => {
            if (active) handleDecodedText(result.data);
          },
          {
            preferredCamera: 'environment',
            highlightScanRegion: true,
            highlightCodeOutline: true,
            maxScansPerSecond: 6,
          }
        );
        scannerRef.current = scanner;
        await scanner.start();

        if (!active) {
          scanner.destroy();
          return;
        }
        const flashAvailable = await scanner.hasFlash().catch(() => false);
        if (active) setHasFlash(flashAvailable);

        slowTimer = window.setTimeout(() => {
          if (active) setShowSlowTip(true);
        }, 15000);
      } catch {
        if (active) {
          setCameraError(
            isLineBrowser
              ? '偵測到您正使用 LINE 內建瀏覽器（LINE 限制即時鏡頭），請直接點下方「拍照掃描 QR」即可使用！或點右下角「⋮ → 以預設瀏覽器開啟」。'
              : '無法開啟即時鏡頭（請確認已允許瀏覽器相機權限），您可直接點下方「拍照掃描 QR」或「相簿選圖」。'
          );
        }
      }
    })();

    return () => {
      active = false;
      if (slowTimer) window.clearTimeout(slowTimer);
      if (scannerRef.current) {
        scannerRef.current.destroy();
        scannerRef.current = null;
      }
      setFlashOn(false);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode]);

  // Keep latest waitingRightQR / pendingLeft accessible in callback by restarting handler if needed
  const handleToggleFlash = async () => {
    if (!scannerRef.current || !hasFlash) return;
    try {
      await scannerRef.current.toggleFlash();
      setFlashOn(scannerRef.current.isFlashOn());
    } catch {
      // ignore
    }
  };

  const handleQrFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    try {
      const QrScanner = (await import('qr-scanner')).default;
      const res = await QrScanner.scanImage(file, { returnDetailedScanResult: true });
      handleDecodedText(res.data);
    } catch {
      setCameraError('照片中找不到清楚的 QR Code，請重新拍清楚一點，或切換「AI 拍照辨識」。');
    }
  };

  const handleAiPhotoSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setAiError(null);
    if (aiPreviewUrl) URL.revokeObjectURL(aiPreviewUrl);
    const preview = URL.createObjectURL(file);
    setAiPreviewUrl(preview);
    setAiLoading(true);

    try {
      const { analyzeReceiptWithAI } = await import('../utils/aiReceipt');
      const result = await analyzeReceiptWithAI(file, defaultCurrency);
      if (!result.amount) {
        setAiError('AI 無法辨識出明確總金額，請拍更清楚的收據照片再試一次。');
        return;
      }
      onScanned(result);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'AI 辨識失敗，請稍後再試。';
      setAiError(msg);
    } finally {
      setAiLoading(false);
    }
  };

  useEffect(() => {
    return () => {
      if (aiPreviewUrl) URL.revokeObjectURL(aiPreviewUrl);
    };
  }, [aiPreviewUrl]);

  return (
    <div className="fixed inset-0 z-[60] flex flex-col bg-slate-950 text-white">
      {/* Top Bar */}
      <div className="flex items-center justify-between px-4 py-3 bg-slate-900/90 border-b border-white/10">
        <div className="inline-flex rounded-xl bg-white/10 p-1 text-xs font-bold">
          <button
            type="button"
            onClick={() => {
              setMode('qr');
              setUnknownRaw(null);
              setPendingLeft(null);
              setWaitingRightQR(false);
            }}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
              mode === 'qr' ? 'bg-teal-600 text-white' : 'text-slate-300'
            }`}
          >
            <QrCode className="w-3.5 h-3.5 shrink-0" />
            掃描 QR
          </button>
          <button
            type="button"
            onClick={() => setMode('ai')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
              mode === 'ai' ? 'bg-amber-400 text-slate-950' : 'text-slate-300'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5 shrink-0" />
            AI 拍照辨識
          </button>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="p-2 rounded-full bg-white/10 hover:bg-white/20 text-white cursor-pointer"
          aria-label="關閉掃描器"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* MODE 1: LIVE QR SCANNER */}
      {mode === 'qr' && (
        <div className="relative flex-1 flex flex-col overflow-hidden">
          <video
            ref={videoRef}
            className="w-full h-full object-cover"
            playsInline
            muted
          />

          {/* Guide Overlay */}
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-between py-6 px-4">
            <div className="rounded-full bg-black/65 backdrop-blur-xs px-4 py-2 text-xs sm:text-sm font-bold text-center">
              {waitingRightQR
                ? '👉 請對準收據「右邊」的 QR Code 補齊品項'
                : '🇹🇼 請對準電子發票「左邊」的 QR Code（離線可用）'}
            </div>

            {showSlowTip && !cameraError && !pendingLeft && !unknownRaw && (
              <div className="rounded-2xl bg-amber-500/90 text-slate-950 px-4 py-2 text-xs font-bold shadow-lg text-center max-w-xs">
                掃不到嗎？試試看拉遠一點、開閃光燈，或改用下方「從相簿選照片」
              </div>
            )}
          </div>

          {/* Camera Error / LINE In-App Browser Friendly Fallback */}
          {cameraError && (
            <div className="absolute inset-x-4 top-24 rounded-2xl bg-slate-900/95 border border-teal-500/50 p-5 text-xs sm:text-sm text-slate-100 text-center space-y-4 shadow-2xl">
              <AlertTriangle className="w-6 h-6 text-amber-400 mx-auto" />
              <p className="leading-relaxed">{cameraError}</p>
              <button
                type="button"
                onClick={() => qrCameraInputRef.current?.click()}
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-teal-600 hover:bg-teal-500 text-white py-3.5 text-sm font-extrabold shadow-md cursor-pointer"
              >
                <Camera className="w-5 h-5" />
                直接拍照掃描 QR Code
              </button>
            </div>
          )}

          {/* Pending Left QR -> Ask whether to scan Right QR */}
          {pendingLeft && !waitingRightQR && (
            <div className="absolute inset-x-4 bottom-24 rounded-2xl bg-slate-900/95 border border-teal-500/60 p-4 space-y-3 shadow-2xl">
              <div className="flex items-start gap-2.5">
                <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                <div className="text-xs sm:text-sm">
                  <p className="font-bold text-white">
                    已讀取發票 {pendingLeft.receiptNo}（
                    {formatMoney(pendingLeft.amount ?? 0, 'TWD')}）
                  </p>
                  <p className="text-slate-300 mt-0.5">
                    這張發票還有更多品項在右邊 QR，要繼續掃右邊補齊品項，還是直接使用？
                  </p>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    scannerRef.current?.stop();
                    onScanned(pendingLeft);
                  }}
                  className="rounded-xl bg-teal-600 hover:bg-teal-700 text-white py-2.5 text-xs sm:text-sm font-bold cursor-pointer"
                >
                  直接帶入記帳
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setWaitingRightQR(true);
                    void scannerRef.current?.start();
                  }}
                  className="rounded-xl bg-white/15 hover:bg-white/25 text-white py-2.5 text-xs sm:text-sm font-bold cursor-pointer"
                >
                  繼續掃右邊 QR
                </button>
              </div>
            </div>
          )}

          {/* Unknown QR Fallback */}
          {unknownRaw && (
            <div className="absolute inset-x-4 bottom-24 rounded-2xl bg-slate-900/95 border border-amber-500/60 p-4 space-y-3 shadow-2xl">
              <p className="text-xs sm:text-sm font-bold text-amber-300">
                這個 QR Code 不是可辨識的收據格式
              </p>
              <p className="text-xs text-slate-300 break-all line-clamp-3 bg-white/5 rounded-lg p-2 font-mono">
                {unknownRaw}
              </p>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    scannerRef.current?.stop();
                    onAttachRawNote(unknownRaw);
                  }}
                  className="rounded-xl bg-amber-400 text-slate-950 py-2.5 text-xs sm:text-sm font-bold cursor-pointer"
                >
                  把內容放到備註
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setUnknownRaw(null);
                    void scannerRef.current?.start();
                  }}
                  className="rounded-xl bg-white/15 hover:bg-white/25 text-white py-2.5 text-xs sm:text-sm font-bold cursor-pointer"
                >
                  重新掃描
                </button>
              </div>
            </div>
          )}

          {/* Bottom Controls */}
          <div className="bg-slate-900/95 border-t border-white/10 px-4 py-4 flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => qrCameraInputRef.current?.click()}
              className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-teal-600 hover:bg-teal-500 text-white py-3 text-xs sm:text-sm font-bold cursor-pointer"
            >
              <Camera className="w-4 h-4" />
              拍照掃描
            </button>
            <button
              type="button"
              onClick={() => qrFileInputRef.current?.click()}
              className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-white/15 hover:bg-white/25 py-3 text-xs sm:text-sm font-bold cursor-pointer"
            >
              <ImageIcon className="w-4 h-4" />
              相簿選圖
            </button>
            {hasFlash && (
              <button
                type="button"
                onClick={handleToggleFlash}
                className={`inline-flex items-center justify-center gap-1 rounded-xl px-3.5 py-3 text-xs sm:text-sm font-bold cursor-pointer ${
                  flashOn ? 'bg-amber-400 text-slate-950' : 'bg-white/15 text-white'
                }`}
              >
                <Flashlight className="w-4 h-4" />
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl bg-white/10 hover:bg-white/20 px-3.5 py-3 text-xs sm:text-sm font-bold cursor-pointer"
            >
              取消
            </button>
            <input
              ref={qrCameraInputRef}
              type="file"
              accept="image/*"
              capture="environment"
              onChange={handleQrFileSelect}
              className="hidden"
            />
            <input
              ref={qrFileInputRef}
              type="file"
              accept="image/*"
              onChange={handleQrFileSelect}
              className="hidden"
            />
          </div>
        </div>
      )}

      {/* MODE 2: AI PHOTO RECOGNITION (FOREIGN RECEIPTS) */}
      {mode === 'ai' && (
        <div className="flex-1 overflow-y-auto p-5 flex flex-col items-center justify-center gap-5 max-w-md mx-auto w-full">
          {!navigator.onLine && (
            <div className="w-full rounded-2xl bg-amber-500/20 border border-amber-400/50 p-3.5 text-xs text-amber-200 flex items-center gap-2">
              <WifiOff className="w-4 h-4 shrink-0" />
              <span>目前處於離線狀態，AI 拍照辨識需要網路連線（國內發票請切換左側「掃描 QR 收據」）。</span>
            </div>
          )}

          <div className="text-center space-y-2">
            <div className="w-14 h-14 rounded-2xl bg-amber-400/20 border border-amber-400/40 text-amber-300 flex items-center justify-center mx-auto">
              <Sparkles className="w-7 h-7" />
            </div>
            <h3 className="text-lg font-extrabold text-white">
              國外收據 AI 拍照辨識
            </h3>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              支援日本、韓國、越南、泰國、歐美等各國收據。拍下收據照片，Gemini AI 自動辨識<strong>金額、幣別、店名與日期</strong>並帶入記帳。
            </p>
          </div>

          {aiPreviewUrl && (
            <div className="relative w-full max-h-64 rounded-2xl overflow-hidden border border-white/15 bg-slate-900 flex items-center justify-center">
              <img
                src={aiPreviewUrl}
                alt="收據預覽"
                className="max-h-64 object-contain"
              />
              {aiLoading && (
                <div className="absolute inset-0 bg-slate-950/75 backdrop-blur-xs flex flex-col items-center justify-center gap-2.5">
                  <Loader2 className="w-8 h-8 text-amber-400 animate-spin" />
                  <p className="text-xs sm:text-sm font-bold text-amber-300">
                    AI 正在辨識收據金額與幣別...
                  </p>
                </div>
              )}
            </div>
          )}

          {aiError && (
            <div className="w-full rounded-2xl bg-rose-950/80 border border-rose-500/50 p-3.5 text-xs text-rose-200 text-center">
              {aiError}
            </div>
          )}

          <button
            type="button"
            disabled={aiLoading || !navigator.onLine}
            onClick={() => aiFileInputRef.current?.click()}
            className="w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-amber-400 hover:bg-amber-300 disabled:opacity-50 text-slate-950 py-4 text-sm sm:text-base font-extrabold shadow-lg cursor-pointer"
          >
            <Camera className="w-5 h-5" />
            {aiLoading ? '辨識中...' : '拍照或選取收據照片'}
          </button>

          <p className="text-[11px] text-slate-400 text-center">
            照片將傳送至 Google Gemini AI 進行辨識，不會儲存在帳本中。
          </p>

          <input
            ref={aiFileInputRef}
            type="file"
            accept="image/*"
            capture="environment"
            onChange={handleAiPhotoSelect}
            className="hidden"
          />
        </div>
      )}
    </div>
  );
}
