import { Moon, Sun, Monitor } from 'lucide-react';
import { ThemePreference } from '../utils/storage';

interface ThemeToggleProps {
  theme: ThemePreference;
  onChange: (theme: ThemePreference) => void;
}

export function ThemeToggle({ theme, onChange }: ThemeToggleProps) {
  const nextTheme = (): ThemePreference => {
    if (theme === 'system') return 'dark';
    if (theme === 'dark') return 'light';
    return 'system';
  };

  const label =
    theme === 'system' ? '跟隨系統' : theme === 'dark' ? '暗黑模式' : '亮色模式';

  return (
    <button
      type="button"
      onClick={() => onChange(nextTheme())}
      title={`切換主題（目前：${label}）`}
      aria-label={`切換主題（目前：${label}）`}
      className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 dark:border-slate-700 bg-white/80 dark:bg-slate-800/80 px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors cursor-pointer"
    >
      {theme === 'dark' ? (
        <Moon className="w-3.5 h-3.5 text-amber-400" />
      ) : theme === 'light' ? (
        <Sun className="w-3.5 h-3.5 text-amber-500" />
      ) : (
        <Monitor className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
      )}
      <span className="hidden sm:inline">{label}</span>
    </button>
  );
}
