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
    <div className="space-y-3.5 border border-[#D6D2C9] bg-[#F6F4F0] p-4 dark:border-[#F4F1EC]/14 dark:bg-[#0E0E0F]">
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-semibold text-[#161616] dark:text-[#F4F1EC]">
          Данные участника и школьная сессия
        </p>
        <span className="text-xs text-[#5A5751] dark:text-[#A39E93]">
          {needName ? 'Имя обязательно' : 'Для себя — можно пропустить'}
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className="block text-xs font-medium text-[#5A5751] dark:text-[#A39E93] mb-1">
            Имя и фамилия {needName ? <span className="text-[#B83B5E] dark:text-[#E47A96]">*</span> : ''}
          </label>
          <input
            type="text"
            value={value.studentName}
            onChange={(e) => onChange({ ...value, studentName: e.target.value })}
            placeholder="Например: Алия Нурланова"
            className="w-full border border-[#D6D2C9] bg-[#FCFBF8] px-3.5 py-2 text-sm text-[#161616] placeholder:text-[#8E8A82] focus:border-[#B83B5E] focus:bg-white focus:outline-none dark:border-[#F4F1EC]/16 dark:bg-[#151517] dark:text-[#F4F1EC] dark:placeholder:text-[#6E6A63] dark:focus:border-[#E47A96] transition-colors"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-[#5A5751] dark:text-[#A39E93] mb-1">
            Класс / группа
          </label>
          <div className="relative">
            <Users className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#8E8A82]" />
            <input
              type="text"
              value={value.studentGroup}
              onChange={(e) => onChange({ ...value, studentGroup: e.target.value })}
              placeholder="Например: 11A"
              className="w-full border border-[#D6D2C9] bg-[#FCFBF8] pl-9 pr-3.5 py-2 text-sm text-[#161616] placeholder:text-[#8E8A82] focus:border-[#B83B5E] focus:bg-white focus:outline-none dark:border-[#F4F1EC]/16 dark:bg-[#151517] dark:text-[#F4F1EC] dark:placeholder:text-[#6E6A63] dark:focus:border-[#E47A96] transition-colors"
            />
          </div>
        </div>
      </div>

      <div>
        <label className="block text-xs font-medium text-[#5A5751] dark:text-[#A39E93] mb-1">
          Код сессии (если сдаёте от школы / класса)
        </label>
        <div className="relative">
          <KeyRound className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#8E8A82]" />
          <input
            type="text"
            value={value.sessionCode}
            onChange={(e) => onChange({ ...value, sessionCode: e.target.value.toUpperCase() })}
            placeholder="Например: SCH-4821"
            className="w-full border border-[#D6D2C9] bg-[#FCFBF8] pl-9 pr-3.5 py-2 font-mono-tabular text-sm uppercase tracking-wider text-[#161616] placeholder:normal-case placeholder:tracking-normal placeholder:text-[#8E8A82] focus:border-[#B83B5E] focus:bg-white focus:outline-none dark:border-[#F4F1EC]/16 dark:bg-[#151517] dark:text-[#F4F1EC] dark:placeholder:text-[#6E6A63] dark:focus:border-[#E47A96] transition-colors"
          />
        </div>
      </div>

      {error && (
        <p className="text-xs font-medium text-[#B83B5E] dark:text-[#E47A96]" role="alert">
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
