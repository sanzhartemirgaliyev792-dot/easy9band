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
    <div className="space-y-5 rounded-[3px] border border-[#17181B]/10 bg-[#F2F3F5]/75 p-5 dark:border-[#ECEEEF]/[0.08] dark:bg-[#141518]">
      <div className="flex items-center justify-between gap-2">
        <p className="font-display text-[11px] font-bold uppercase tracking-[0.16em] text-[#17181B] dark:text-[#ECEEEF]">
          Данные участника и школьная сессия
        </p>
        <span className="font-mono-tabular text-[11px] text-[#828691] dark:text-[#6B707B]">
          {needName ? 'Имя обязательно' : 'Опционально'}
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block font-display text-[10px] font-semibold uppercase tracking-[0.16em] text-[#828691] dark:text-[#787C87] mb-1">
            Имя и фамилия {needName ? <span className="text-[#17181B] dark:text-[#ECEEEF]">*</span> : ''}
          </label>
          <input
            type="text"
            value={value.studentName}
            onChange={(e) => onChange({ ...value, studentName: e.target.value })}
            placeholder="Например: Алия Нурланова"
            className="studio-underline-input w-full py-2 text-sm text-[#17181B] placeholder:text-[#828691] dark:text-[#ECEEEF] dark:placeholder:text-[#656973]"
          />
        </div>

        <div>
          <label className="block font-display text-[10px] font-semibold uppercase tracking-[0.16em] text-[#828691] dark:text-[#787C87] mb-1">
            Класс / группа
          </label>
          <div className="relative">
            <Users className="pointer-events-none absolute left-0 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#828691] dark:text-[#656973]" />
            <input
              type="text"
              value={value.studentGroup}
              onChange={(e) => onChange({ ...value, studentGroup: e.target.value })}
              placeholder="Например: 11A"
              className="studio-underline-input w-full pl-6 py-2 text-sm text-[#17181B] placeholder:text-[#828691] dark:text-[#ECEEEF] dark:placeholder:text-[#656973]"
            />
          </div>
        </div>
      </div>

      <div>
        <label className="block font-display text-[10px] font-semibold uppercase tracking-[0.16em] text-[#828691] dark:text-[#787C87] mb-1">
          Код сессии (если сдаёте от школы / класса)
        </label>
        <div className="relative">
          <KeyRound className="pointer-events-none absolute left-0 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#828691] dark:text-[#656973]" />
          <input
            type="text"
            value={value.sessionCode}
            onChange={(e) => onChange({ ...value, sessionCode: e.target.value.toUpperCase() })}
            placeholder="Например: SCH-4821"
            className="studio-underline-input w-full pl-6 py-2 font-mono-tabular text-sm uppercase tracking-wider text-[#17181B] placeholder:normal-case placeholder:tracking-normal placeholder:text-[#828691] dark:text-[#ECEEEF] dark:placeholder:text-[#656973]"
          />
        </div>
      </div>

      {error && (
        <p className="text-xs font-medium text-rose-500 dark:text-rose-400" role="alert">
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
        <div className="flex items-center gap-2 rounded-[3px] border border-[#17181B]/15 bg-[#F2F3F5] px-4 py-2.5 text-sm text-[#17181B] dark:border-[#ECEEEF]/15 dark:bg-[#1D1F23] dark:text-[#ECEEEF]">
          <Loader2 className="h-4 w-4 animate-spin shrink-0" />
          <span>Сохраняем результат в журнал…</span>
        </div>
      )}

      {status === 'saved' && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-[3px] border border-emerald-500/35 bg-emerald-500/[0.08] px-4 py-2.5 text-sm text-emerald-800 dark:text-emerald-200">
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
          className="flex flex-wrap items-center justify-between gap-2 rounded-[3px] border border-rose-500/35 bg-rose-500/[0.08] px-4 py-2.5 text-sm text-rose-800 dark:text-rose-200"
        >
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>{error || 'Не удалось сохранить результат в журнал.'}</span>
          </div>
          {onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className="inline-flex items-center gap-1.5 rounded-[3px] border border-rose-500/40 px-3 py-1 text-xs font-semibold hover:bg-rose-500/15 cursor-pointer"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>Повторить</span>
            </button>
          )}
        </div>
      )}

      {storageStatus && !storageStatus.persistent && storageStatus.warning && !dismissedWarning && (
        <div className="flex items-start justify-between gap-2 rounded-[3px] border border-amber-500/35 bg-amber-500/[0.08] px-4 py-2.5 text-xs text-amber-900 dark:text-amber-200">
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
