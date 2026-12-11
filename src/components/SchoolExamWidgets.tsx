import { useState } from 'react';
import { AlertTriangle, CheckCircle2, KeyRound, Loader2, RefreshCw, Users } from 'lucide-react';
import type { StorageStatus } from '../lib/schoolClient';

export interface SchoolParticipantInput {
  studentName: string;
  studentGroup: string;
  sessionCode: string;
}

interface SchoolPreStartFieldsProps {
  value: SchoolParticipantInput;
  onChange: (next: SchoolParticipantInput) => void;
  error?: string | null;
  requireNameAlways?: boolean;
}

export function SchoolPreStartFields({
  value,
  onChange,
  error,
  requireNameAlways = false,
}: SchoolPreStartFieldsProps) {
  const hasSessionCode = value.sessionCode.trim().length > 0;
  const needName = requireNameAlways || hasSessionCode;

  return (
    <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4 dark:border-white/[0.1] dark:bg-white/[0.03]">
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-slate-600 dark:text-zinc-300">
          Данные участника и школьная сессия
        </p>
        <span className="text-xs text-slate-500 dark:text-zinc-400">
          {needName ? 'Имя обязательно' : 'Для себя — можно пропустить'}
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className="block text-xs font-medium text-slate-700 dark:text-zinc-300 mb-1">
            Имя и фамилия {needName ? <span className="text-red-600 dark:text-red-400">*</span> : ''}
          </label>
          <input
            type="text"
            value={value.studentName}
            onChange={(e) => onChange({ ...value, studentName: e.target.value })}
            placeholder="Например: Алия Нурланова"
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-950 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-500/20 dark:border-white/[0.14] dark:bg-[#09090B] dark:text-white dark:placeholder:text-zinc-500"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-700 dark:text-zinc-300 mb-1">
            Класс / группа
          </label>
          <div className="relative">
            <Users className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400 dark:text-zinc-500" />
            <input
              type="text"
              value={value.studentGroup}
              onChange={(e) => onChange({ ...value, studentGroup: e.target.value })}
              placeholder="Например: 11A"
              className="w-full rounded-lg border border-slate-300 bg-white pl-8 pr-3 py-2 text-sm text-slate-950 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-500/20 dark:border-white/[0.14] dark:bg-[#09090B] dark:text-white dark:placeholder:text-zinc-500"
            />
          </div>
        </div>
      </div>

      <div>
        <label className="block text-xs font-medium text-slate-700 dark:text-zinc-300 mb-1">
          Код сессии (если сдаёте от школы / класса)
        </label>
        <div className="relative">
          <KeyRound className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400 dark:text-zinc-500" />
          <input
            type="text"
            value={value.sessionCode}
            onChange={(e) => onChange({ ...value, sessionCode: e.target.value.toUpperCase() })}
            placeholder="Например: SCH-4821"
            className="w-full rounded-lg border border-slate-300 bg-white pl-8 pr-3 py-2 font-mono-tabular text-sm uppercase tracking-wider text-slate-950 placeholder:normal-case placeholder:tracking-normal placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-500/20 dark:border-white/[0.14] dark:bg-[#09090B] dark:text-white dark:placeholder:text-zinc-500"
          />
        </div>
      </div>

      {error && (
        <p className="text-xs font-medium text-red-600 dark:text-red-400" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

interface SchoolSaveStatusBannerProps {
  status: 'idle' | 'saving' | 'saved' | 'error';
  error: string | null;
  storageStatus: StorageStatus | null;
  sessionCode?: string;
  onRetry?: () => void;
}

export function SchoolSaveStatusBanner({
  status,
  error,
  storageStatus,
  sessionCode,
  onRetry,
}: SchoolSaveStatusBannerProps) {
  const [dismissedWarning, setDismissedWarning] = useState(false);

  if (status === 'idle' || !sessionCode?.trim()) return null;

  return (
    <div className="space-y-2">
      {status === 'saving' && (
        <div className="flex items-center gap-2 rounded-xl border border-blue-200 bg-blue-50/70 px-4 py-2.5 text-sm text-blue-800 dark:border-blue-500/30 dark:bg-blue-500/10 dark:text-blue-200">
          <Loader2 className="h-4 w-4 animate-spin shrink-0" />
          <span>Сохраняем результат в журнал…</span>
        </div>
      )}

      {status === 'saved' && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50/80 px-4 py-2.5 text-sm text-emerald-900 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-200">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
            <span>
              Результат сохранён в таблицу результатов
              {sessionCode ? ` (сессия ${sessionCode})` : ''}.
            </span>
          </div>
        </div>
      )}

      {status === 'error' && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-sm text-red-800 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-200"
        >
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>{error || 'Не удалось сохранить результат в журнал.'}</span>
          </div>
          {onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className="inline-flex items-center gap-1.5 rounded-lg border border-red-300 bg-white px-3 py-1 text-xs font-semibold text-red-800 hover:bg-red-50 dark:border-red-500/40 dark:bg-[#111114] dark:text-red-200 cursor-pointer"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>Повторить</span>
            </button>
          )}
        </div>
      )}

      {storageStatus && !storageStatus.persistent && storageStatus.warning && !dismissedWarning && (
        <div className="flex items-start justify-between gap-2 rounded-xl border border-amber-300 bg-amber-50/90 px-4 py-2.5 text-xs text-amber-950 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200">
          <div className="flex items-start gap-2">
            <AlertTriangle className="h-4 w-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
            <span>{storageStatus.warning}</span>
          </div>
          <button
            type="button"
            onClick={() => setDismissedWarning(true)}
            className="text-xs font-medium underline shrink-0 cursor-pointer"
          >
            Скрыть
          </button>
        </div>
      )}
    </div>
  );
}
