import { useState } from 'react';
import { X, Cloud, Copy, CheckCircle2, ChevronDown } from 'lucide-react';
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
  const [enabling, setEnabling] = useState(false);
  const [showJoin, setShowJoin] = useState(false);
  const [joinInput, setJoinInput] = useState('');
  const [joining, setJoining] = useState(false);
  const [joinError, setJoinError] = useState<string | null>(null);

  const copyShareInvite = async (tripId: string) => {
    const url = buildShareUrl(tripId);
    const text = `✈️ 【${trip.name}】旅遊記帳本，點開就能即時看帳＆一起記帳：\n${url}`;
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    }
    onNotify('已複製分享連結！直接貼到 LINE 群組即可');
  };

  const handleOneClickShare = async () => {
    if (trip.isShared) {
      await copyShareInvite(trip.id);
      return;
    }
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
      setJoinError('請貼上旅伴傳來的完整連結');
      return;
    }
    setJoining(true);
    try {
      const found = await fetchCloudTripOnce(id);
      if (!found) {
        setJoinError('找不到這本帳本，請確認連結是否正確');
        return;
      }
      onJoinCloudTrip(found);
      onClose();
    } catch {
      setJoinError('連線失敗，請稍後再試');
    } finally {
      setJoining(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/60 backdrop-blur-xs p-0 sm:p-4">
      <div className="w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl bg-white dark:bg-slate-900 shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden">
        {/* Clean Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 dark:border-slate-800">
          <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Cloud className="w-5 h-5 text-teal-600 dark:text-teal-400" />
            分享給旅伴
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-full text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Ultra-Simple Body */}
        <div className="p-5 space-y-4">
          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            {trip.isShared ? (
              <>
                <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-bold mr-1">
                  <CheckCircle2 className="w-4 h-4" /> 已開啟同步！
                </span>
                按下方按鈕複製連結貼到 LINE 群組，旅伴點開就能直接看帳＆一起記帳（斷網也能用）。
              </>
            ) : (
              <>
                開啟後把連結貼到 LINE 群組，旅伴免登入點開就能
                <strong className="text-slate-900 dark:text-white">即時看帳＆一起記帳</strong>
                （出國斷網也能用）。
              </>
            )}
          </p>

          <button
            type="button"
            onClick={handleOneClickShare}
            disabled={enabling}
            className="w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-teal-600 hover:bg-teal-700 disabled:opacity-60 text-white py-3.5 text-sm sm:text-base font-bold shadow-sm transition-colors cursor-pointer"
          >
            {trip.isShared ? (
              <>
                <Copy className="w-4 h-4" />
                複製分享連結（貼到 LINE 群組）
              </>
            ) : (
              <>
                <Cloud className="w-4 h-4" />
                {enabling ? '開啟中...' : '開啟同步並產生分享連結'}
              </>
            )}
          </button>

          {/* Subtle collapsible join link for edge case */}
          <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
            <button
              type="button"
              onClick={() => setShowJoin((v) => !v)}
              className="w-full flex items-center justify-center gap-1 text-xs text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 py-1 cursor-pointer"
            >
              <span>已有旅伴傳連結給我？點這裡貼上加入</span>
              <ChevronDown
                className={`w-3.5 h-3.5 transition-transform ${showJoin ? 'rotate-180' : ''}`}
              />
            </button>

            {showJoin && (
              <form onSubmit={handleJoin} className="mt-2.5 flex gap-2">
                <input
                  type="text"
                  required
                  placeholder="貼上分享連結..."
                  value={joinInput}
                  onChange={(e) => setJoinInput(e.target.value)}
                  className="flex-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
                <button
                  type="submit"
                  disabled={joining}
                  className="rounded-xl bg-slate-900 dark:bg-amber-400 text-white dark:text-slate-900 px-4 py-2 text-xs font-bold shrink-0 cursor-pointer"
                >
                  {joining ? '加入中' : '加入'}
                </button>
              </form>
            )}
            {joinError && (
              <p className="text-xs text-rose-500 text-center mt-1.5">{joinError}</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
