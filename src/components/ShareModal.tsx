import { useState } from 'react';
import { X, Cloud, Copy, Link2, CheckCircle2, WifiOff, Users, LogIn } from 'lucide-react';
import { Trip } from '../types';
import {
  buildShareUrl,
  extractTripIdFromInput,
  fetchCloudTripOnce,
} from '../utils/firebase';

interface ShareModalProps {
  trip: Trip;
  onClose: () => void;
  onEnableShare: () => Promise<void>;
  onJoinCloudTrip: (trip: Trip) => void;
  onNotify: (msg: string) => void;
}

export function ShareModal({
  trip,
  onClose,
  onEnableShare,
  onJoinCloudTrip,
  onNotify,
}: ShareModalProps) {
  const [tab, setTab] = useState<'share' | 'join'>('share');
  const [enabling, setEnabling] = useState(false);
  const [joinInput, setJoinInput] = useState('');
  const [joining, setJoining] = useState(false);
  const [joinError, setJoinError] = useState<string | null>(null);

  const shareUrl = trip.isShared ? buildShareUrl(trip.id) : '';

  const copyText = async (text: string, msg: string) => {
    try {
      await navigator.clipboard.writeText(text);
      onNotify(msg);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      onNotify(msg);
    }
  };

  const handleEnable = async () => {
    setEnabling(true);
    try {
      await onEnableShare();
    } finally {
      setEnabling(false);
    }
  };

  const handleJoin = async (e: React.FormEvent) => {
    e.preventDefault();
    setJoinError(null);
    const id = extractTripIdFromInput(joinInput);
    if (!id) {
      setJoinError('請貼上完整的分享連結或 20 碼旅程代碼（例如 trp_...）');
      return;
    }
    setJoining(true);
    try {
      const found = await fetchCloudTripOnce(id);
      if (!found) {
        setJoinError('找不到這趟共享旅程，請確認連結或代碼是否正確。');
        return;
      }
      onJoinCloudTrip(found);
      onClose();
    } catch {
      setJoinError('連線失敗，請確認網路狀態後再試一次。');
    } finally {
      setJoining(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/60 backdrop-blur-xs p-0 sm:p-4">
      <div className="w-full sm:max-w-lg rounded-t-3xl sm:rounded-2xl bg-white dark:bg-slate-900 shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden">
        {/* Header */}
        <div className="px-5 pt-4 pb-3 border-b border-slate-100 dark:border-slate-800 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Cloud className="w-5 h-5 text-teal-600 dark:text-teal-400" />
              多人即時同步與分享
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
              onClick={() => setTab('share')}
              className={`py-2 rounded-lg transition-all cursor-pointer ${
                tab === 'share'
                  ? 'bg-white dark:bg-slate-700 text-teal-700 dark:text-teal-300 shadow-xs'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              分享目前旅程
            </button>
            <button
              type="button"
              onClick={() => setTab('join')}
              className={`py-2 rounded-lg transition-all cursor-pointer ${
                tab === 'join'
                  ? 'bg-white dark:bg-slate-700 text-teal-700 dark:text-teal-300 shadow-xs'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              加入旅伴的帳本
            </button>
          </div>
        </div>

        <div className="p-5 space-y-4">
          {tab === 'share' ? (
            trip.isShared ? (
              <div className="space-y-4">
                <div className="rounded-2xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 p-4 space-y-1.5">
                  <div className="flex items-center gap-2 text-sm font-bold text-emerald-800 dark:text-emerald-300">
                    <CheckCircle2 className="w-4 h-4" />
                    「{trip.name}」已開啟雲端即時同步！
                  </div>
                  <p className="text-xs text-emerald-700/90 dark:text-emerald-300/80 leading-relaxed">
                    把下方連結貼到 LINE 群組，所有旅伴免註冊登入即可即時看帳與共同記帳；出國斷網時也能離線看帳記帳，連網後自動同步。
                  </p>
                </div>

                <div className="space-y-2">
                  <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400">
                    專屬分享連結
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      readOnly
                      value={shareUrl}
                      onFocus={(e) => e.target.select()}
                      className="flex-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-xs font-mono text-slate-700 dark:text-slate-200"
                    />
                    <button
                      type="button"
                      onClick={() => copyText(shareUrl, '已複製分享連結！')}
                      className="inline-flex items-center gap-1 rounded-xl bg-teal-600 hover:bg-teal-700 text-white px-3.5 py-2 text-xs font-bold shrink-0 cursor-pointer"
                    >
                      <Copy className="w-3.5 h-3.5" />
                      複製
                    </button>
                  </div>
                </div>

                <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-slate-800/60 rounded-xl px-3.5 py-2.5">
                  <span>旅程邀請碼</span>
                  <button
                    type="button"
                    onClick={() => copyText(trip.id, '已複製旅程邀請碼！')}
                    className="font-mono font-bold text-slate-800 dark:text-slate-200 hover:text-teal-600 cursor-pointer"
                  >
                    {trip.id}
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() =>
                    copyText(
                      `✈️ 邀請你加入「${trip.name}」走跳記帳管家！\n點開連結就能即時看帳＆一起記帳（出國斷網也能離線使用）：\n${shareUrl}`,
                      '已複製 LINE 邀請訊息，直接貼到群組即可！'
                    )
                  }
                  className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#1d1e22] dark:bg-amber-400 hover:bg-slate-800 dark:hover:bg-amber-300 text-white dark:text-slate-900 py-3 text-sm font-bold shadow-sm cursor-pointer"
                >
                  <Link2 className="w-4 h-4" />
                  一鍵複製 LINE 群組邀請訊息
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 p-4 space-y-2.5">
                  <p className="text-sm font-bold text-slate-900 dark:text-white">
                    開啟「{trip.name}」雲端同步後：
                  </p>
                  <ul className="space-y-2 text-xs text-slate-600 dark:text-slate-300">
                    <li className="flex items-start gap-2">
                      <Users className="w-4 h-4 text-teal-600 shrink-0 mt-0.5" />
                      <span>所有旅伴點開連結即可**即時線上看帳與共同記帳**，完全免註冊帳號。</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <WifiOff className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                      <span>內建離線快取，出國沒網路一樣能看帳、記帳，連上 Wi-Fi 自動同步。</span>
                    </li>
                  </ul>
                </div>

                <button
                  type="button"
                  onClick={handleEnable}
                  disabled={enabling}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-teal-600 hover:bg-teal-700 disabled:opacity-60 text-white py-3 text-sm font-bold shadow-sm cursor-pointer"
                >
                  <Cloud className="w-4 h-4" />
                  {enabling ? '正在開啟雲端同步...' : '立即開啟雲端即時同步並產生連結'}
                </button>
              </div>
            )
          ) : (
            <form onSubmit={handleJoin} className="space-y-4">
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400">
                  貼上旅伴傳來的「分享連結」或「旅程代碼」
                </label>
                <input
                  type="text"
                  required
                  placeholder="https://.../?trip=trp_xxxx 或 trp_xxxx"
                  value={joinInput}
                  onChange={(e) => setJoinInput(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
                {joinError && (
                  <p className="text-xs text-rose-600 dark:text-rose-400">{joinError}</p>
                )}
              </div>

              <button
                type="submit"
                disabled={joining}
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-teal-600 hover:bg-teal-700 disabled:opacity-60 text-white py-3 text-sm font-bold shadow-sm cursor-pointer"
              >
                <LogIn className="w-4 h-4" />
                {joining ? '正在加入帳本...' : '加入共享帳本'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
