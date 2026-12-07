import { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  Check,
  Copy,
  Download,
  KeyRound,
  Lock,
  Plus,
  RefreshCw,
  ShieldCheck,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import {
  createTeacherSession,
  deleteTeacherSession,
  downloadResultsCsv,
  fetchTeacherAuthStatus,
  fetchTeacherResults,
  fetchTeacherSessions,
  loginTeacherAdmin,
  toggleTeacherSession,
  updateTeacherSettings,
  type SchoolResultRecord,
  type SchoolSessionView,
  type SchoolSettings,
  type StorageStatus,
} from '../lib/schoolClient';
import { formatBandValue } from '../lib/progress';
import { AppButton, EmptyState } from './ui/DesignSystem';

interface TeacherSessionsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const MODE_LABELS: Record<SchoolResultRecord['mode'], string> = {
  examination: 'Examination',
  'mock-listening': 'Mock Listening',
  'mock-reading': 'Mock Reading',
  'mock-writing': 'Mock Writing',
};

function generateClientCode(): string {
  const num = Math.floor(1000 + Math.random() * 9000);
  return `SCH-${num}`;
}

export function TeacherSessionsModal({ isOpen, onClose }: TeacherSessionsModalProps) {
  // Keep admin token strictly in React memory (never persisted in localStorage)
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [authStatus, setAuthStatus] = useState<{
    pinConfigured: boolean;
    devMode: boolean;
    storageStatus: StorageStatus;
  } | null>(null);
  const [pinInput, setPinInput] = useState('');
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<'sessions' | 'results'>('sessions');
  const [sessions, setSessions] = useState<SchoolSessionView[]>([]);
  const [settings, setSettings] = useState<SchoolSettings>({ requireSessionCodeForEvaluate: false });
  const [results, setResults] = useState<SchoolResultRecord[]>([]);
  const [storageStatus, setStorageStatus] = useState<StorageStatus | null>(null);
  const [loadingData, setLoadingData] = useState(false);
  const [dataError, setDataError] = useState<string | null>(null);

  // Create session form
  const [schoolName, setSchoolName] = useState('');
  const [codeDraft, setCodeDraft] = useState(() => generateClientCode());
  const [maxEvalInput, setMaxEvalInput] = useState('');
  const [creating, setCreating] = useState(false);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  // Results filter
  const [selectedSessionFilter, setSelectedSessionFilter] = useState<string>('');

  const loadAuthStatus = useCallback(async () => {
    try {
      const status = await fetchTeacherAuthStatus();
      setAuthStatus(status);
      setStorageStatus(status.storageStatus);
    } catch {
      // ignore initial status error
    }
  }, []);

  const loadTeacherData = useCallback(
    async (token: string, filterCode?: string) => {
      setLoadingData(true);
      setDataError(null);
      try {
        const [sessData, resData] = await Promise.all([
          fetchTeacherSessions(token),
          fetchTeacherResults(token, filterCode || undefined),
        ]);
        setSessions(sessData.sessions);
        setSettings(sessData.settings);
        setResults(resData.results);
        setStorageStatus(resData.storageStatus);
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Не удалось загрузить данные.';
        if (message.includes('PIN') || message.includes('истекла')) {
          setAdminToken(null);
        }
        setDataError(message);
      } finally {
        setLoadingData(false);
      }
    },
    [],
  );

  useEffect(() => {
    if (!isOpen) return;
    void loadAuthStatus();
  }, [isOpen, loadAuthStatus]);

  useEffect(() => {
    if (!isOpen || !adminToken) return;
    void loadTeacherData(adminToken, selectedSessionFilter);
  }, [isOpen, adminToken, selectedSessionFilter, loadTeacherData]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleLogin = async (e?: React.FormEvent) => {
    e?.preventDefault();
    setAuthLoading(true);
    setAuthError(null);
    try {
      const res = await loginTeacherAdmin(pinInput);
      setAdminToken(res.token);
      setStorageStatus(res.storageStatus);
      setPinInput('');
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Ошибка входа.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleCreateSession = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adminToken) return;
    const trimmedName = schoolName.trim();
    if (!trimmedName) {
      setDataError('Укажите название школы или группы.');
      return;
    }
    const parsedMax = maxEvalInput.trim() ? Number(maxEvalInput.trim()) : null;
    if (parsedMax !== null && (!Number.isInteger(parsedMax) || parsedMax <= 0)) {
      setDataError('Лимит проверок должен быть положительным целым числом.');
      return;
    }

    setCreating(true);
    setDataError(null);
    try {
      await createTeacherSession(adminToken, {
        schoolName: trimmedName,
        code: codeDraft.trim(),
        maxEvaluations: parsedMax,
        restrictEvaluate: true,
      });
      setSchoolName('');
      setCodeDraft(generateClientCode());
      setMaxEvalInput('');
      await loadTeacherData(adminToken, selectedSessionFilter);
    } catch (err) {
      setDataError(err instanceof Error ? err.message : 'Не удалось создать сессию.');
    } finally {
      setCreating(false);
    }
  };

  const handleToggleActive = async (session: SchoolSessionView) => {
    if (!adminToken) return;
    try {
      await toggleTeacherSession(adminToken, { code: session.code, active: !session.active });
      await loadTeacherData(adminToken, selectedSessionFilter);
    } catch (err) {
      setDataError(err instanceof Error ? err.message : 'Ошибка обновления сессии.');
    }
  };

  const handleDeleteSession = async (code: string) => {
    if (!adminToken) return;
    try {
      await deleteTeacherSession(adminToken, code);
      if (selectedSessionFilter === code) setSelectedSessionFilter('');
      await loadTeacherData(adminToken, selectedSessionFilter === code ? '' : selectedSessionFilter);
    } catch (err) {
      setDataError(err instanceof Error ? err.message : 'Ошибка удаления сессии.');
    }
  };

  const handleToggleGlobalRestrict = async () => {
    if (!adminToken) return;
    try {
      const updated = await updateTeacherSettings(adminToken, {
        requireSessionCodeForEvaluate: !settings.requireSessionCodeForEvaluate,
      });
      setSettings(updated.settings);
    } catch (err) {
      setDataError(err instanceof Error ? err.message : 'Не удалось обновить настройку квоты.');
    }
  };

  const copyCode = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCode(code);
      window.setTimeout(() => setCopiedCode(null), 1600);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Управление школьными сессиями и результатами"
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-3 sm:p-6 overflow-y-auto"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-5xl rounded-2xl border border-slate-200 bg-white text-slate-950 shadow-2xl dark:border-white/[0.14] dark:bg-[#111114] dark:text-zinc-100 overflow-hidden my-auto max-h-[92vh] flex flex-col"
      >
        {/* Modal Header */}
        <div className="flex items-center justify-between gap-3 border-b border-slate-200 dark:border-white/[0.1] px-5 py-4">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-blue-500/30 bg-blue-500/10 text-blue-600 dark:text-blue-400">
              <Users className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <h2 className="font-display text-lg font-semibold truncate">
                Кабинет организатора · Школьные сессии
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-zinc-300 truncate">
                Коды доступа, контроль AI-квоты и выгрузка результатов в Excel (CSV)
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Закрыть окно организатора"
            className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-100 dark:border-white/[0.12] dark:text-zinc-200 dark:hover:bg-white/[0.08] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-5">
          {/* Storage Warning Banner */}
          {storageStatus && !storageStatus.persistent && storageStatus.warning && (
            <div className="rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-950 dark:border-amber-500/40 dark:bg-amber-500/10 dark:text-amber-200 flex items-start gap-2.5">
              <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
              <p className="leading-relaxed">{storageStatus.warning}</p>
            </div>
          )}

          {/* Auth Screen */}
          {!adminToken ? (
            <form onSubmit={(e) => void handleLogin(e)} className="mx-auto max-w-md py-6 space-y-4">
              <div className="flex items-center gap-2.5 text-slate-900 dark:text-white">
                <Lock className="h-5 w-5 text-blue-600 dark:text-blue-400" />
                <h3 className="font-display text-xl font-semibold">Вход для преподавателя</h3>
              </div>

              {authStatus?.devMode && !authStatus.pinConfigured ? (
                <div className="rounded-xl border border-blue-200 bg-blue-50 px-4 py-3 text-sm text-blue-950 dark:border-blue-500/35 dark:bg-blue-500/10 dark:text-blue-200 space-y-1">
                  <p className="font-semibold">Режим разработки (dev)</p>
                  <p className="leading-relaxed">
                    Переменная <code className="font-mono text-xs">SESSION_ADMIN_PIN</code> не задана — вход открыт для локальной отладки. Перед публикацией обязательно задайте PIN-код в настройках окружения.
                  </p>
                </div>
              ) : (
                <p className="text-sm sm:text-base text-slate-600 dark:text-zinc-200 leading-relaxed">
                  Введите PIN-код организатора из переменной окружения <code className="font-mono text-xs">SESSION_ADMIN_PIN</code>.
                </p>
              )}

              {(!authStatus || authStatus.pinConfigured || !authStatus.devMode) && (
                <div>
                  <label htmlFor="teacher-pin-input" className="block text-sm font-medium mb-1.5">
                    PIN-код организатора
                  </label>
                  <div className="relative">
                    <KeyRound className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                    <input
                      id="teacher-pin-input"
                      type="password"
                      value={pinInput}
                      onChange={(e) => setPinInput(e.target.value)}
                      placeholder="Введите PIN…"
                      autoFocus
                      className="w-full rounded-xl border border-slate-300 bg-white pl-10 pr-3.5 py-2.5 text-base text-slate-950 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-500/20 dark:border-white/[0.14] dark:bg-[#09090B] dark:text-white"
                    />
                  </div>
                </div>
              )}

              {authError && (
                <p className="text-sm font-medium text-red-600 dark:text-red-400" role="alert">
                  {authError}
                </p>
              )}

              <AppButton type="submit" variant="primary" size="lg" disabled={authLoading} className="w-full">
                {authLoading ? 'Проверяем…' : authStatus?.devMode && !authStatus.pinConfigured ? 'Войти в dev-режиме' : 'Открыть панель'}
              </AppButton>
            </form>
          ) : (
            <>
              {/* Tabs + Refresh */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-100 p-1 dark:border-white/[0.12] dark:bg-[#09090B]">
                  <button
                    type="button"
                    onClick={() => setActiveTab('sessions')}
                    className={`rounded-lg px-3.5 py-1.5 text-sm font-medium cursor-pointer transition-colors ${
                      activeTab === 'sessions'
                        ? 'bg-white text-slate-950 shadow-xs dark:bg-white/[0.14] dark:text-white'
                        : 'text-slate-700 hover:text-slate-950 dark:text-zinc-200'
                    }`}
                  >
                    Сессии ({sessions.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('results')}
                    className={`rounded-lg px-3.5 py-1.5 text-sm font-medium cursor-pointer transition-colors ${
                      activeTab === 'results'
                        ? 'bg-white text-slate-950 shadow-xs dark:bg-white/[0.14] dark:text-white'
                        : 'text-slate-700 hover:text-slate-950 dark:text-zinc-200'
                    }`}
                  >
                    Результаты ({results.length})
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  <AppButton
                    variant="secondary"
                    size="sm"
                    onClick={() => void loadTeacherData(adminToken, selectedSessionFilter)}
                    disabled={loadingData}
                  >
                    <RefreshCw className={`h-4 w-4 ${loadingData ? 'animate-spin' : ''}`} />
                    <span>Обновить</span>
                  </AppButton>
                  <AppButton variant="ghost" size="sm" onClick={() => setAdminToken(null)}>
                    Выйти
                  </AppButton>
                </div>
              </div>

              {dataError && (
                <p className="rounded-xl border border-red-300 bg-red-50 px-4 py-2.5 text-sm text-red-800 dark:border-red-500/35 dark:bg-red-500/10 dark:text-red-300" role="alert">
                  {dataError}
                </p>
              )}

              {activeTab === 'sessions' && (
                <div className="space-y-5">
                  {/* Global Gemini Quota Toggle */}
                  <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-4 dark:border-white/[0.1] dark:bg-[#09090B]/70 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-start gap-2.5 max-w-2xl">
                      <ShieldCheck className="h-5 w-5 text-blue-600 dark:text-blue-400 shrink-0 mt-0.5" />
                      <div>
                        <p className="text-sm sm:text-base font-semibold">
                          Защита квоты Gemini для /api/evaluate
                        </p>
                        <p className="text-sm text-slate-600 dark:text-zinc-200">
                          {settings.requireSessionCodeForEvaluate
                            ? 'Включено: проверять эссе через AI могут только ученики с активным кодом школьной сессии.'
                            : 'Выключено: проверять эссе можно и без кода (одиночное прохождение), а при указании кода действует проверка активности и лимита сессии.'}
                        </p>
                      </div>
                    </div>
                    <AppButton
                      variant={settings.requireSessionCodeForEvaluate ? 'primary' : 'secondary'}
                      size="sm"
                      onClick={() => void handleToggleGlobalRestrict()}
                    >
                      {settings.requireSessionCodeForEvaluate ? 'Только по коду: ВКЛ' : 'Только по коду: ВЫКЛ'}
                    </AppButton>
                  </div>

                  {/* Create New Session Form */}
                  <form
                    onSubmit={(e) => void handleCreateSession(e)}
                    className="rounded-xl border border-slate-200 bg-white p-4 dark:border-white/[0.12] dark:bg-[#09090B] space-y-3"
                  >
                    <p className="text-sm font-semibold">Создать школьную сессию</p>
                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                      <div className="sm:col-span-5">
                        <label htmlFor="session-school-name" className="block text-xs font-medium text-slate-600 dark:text-zinc-300 mb-1">
                          Школа или группа
                        </label>
                        <input
                          id="session-school-name"
                          type="text"
                          value={schoolName}
                          onChange={(e) => setSchoolName(e.target.value)}
                          placeholder="Например: НИШ ФМН · 11А"
                          className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-950 focus:border-blue-600 focus:outline-none dark:border-white/[0.14] dark:bg-[#111114] dark:text-white"
                        />
                      </div>

                      <div className="sm:col-span-3">
                        <label htmlFor="session-code-draft" className="block text-xs font-medium text-slate-600 dark:text-zinc-300 mb-1">
                          Код сессии
                        </label>
                        <div className="flex gap-1.5">
                          <input
                            id="session-code-draft"
                            type="text"
                            value={codeDraft}
                            onChange={(e) => setCodeDraft(e.target.value.toUpperCase())}
                            className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 font-mono-tabular text-sm text-slate-950 focus:border-blue-600 focus:outline-none dark:border-white/[0.14] dark:bg-[#111114] dark:text-white"
                          />
                          <button
                            type="button"
                            title="Сгенерировать новый код"
                            onClick={() => setCodeDraft(generateClientCode())}
                            className="rounded-xl border border-slate-300 px-2.5 text-slate-700 hover:bg-slate-100 dark:border-white/[0.14] dark:text-zinc-200 dark:hover:bg-white/[0.08] cursor-pointer"
                          >
                            <RefreshCw className="h-4 w-4" />
                          </button>
                        </div>
                      </div>

                      <div className="sm:col-span-2">
                        <label htmlFor="session-max-eval" className="block text-xs font-medium text-slate-600 dark:text-zinc-300 mb-1">
                          Лимит AI-проверок
                        </label>
                        <input
                          id="session-max-eval"
                          type="number"
                          min={1}
                          value={maxEvalInput}
                          onChange={(e) => setMaxEvalInput(e.target.value)}
                          placeholder="Без лимита"
                          className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 font-mono-tabular text-sm text-slate-950 focus:border-blue-600 focus:outline-none dark:border-white/[0.14] dark:bg-[#111114] dark:text-white"
                        />
                      </div>

                      <div className="sm:col-span-2 flex items-end">
                        <AppButton type="submit" variant="primary" size="md" disabled={creating} className="w-full">
                          <Plus className="h-4 w-4" />
                          <span>Создать</span>
                        </AppButton>
                      </div>
                    </div>
                  </form>

                  {/* Sessions List */}
                  {sessions.length === 0 ? (
                    <EmptyState
                      title="Сессии пока не созданы"
                      description="Создайте первую школьную сессию выше — ученики смогут ввести её код перед стартом Mock или Examination."
                    />
                  ) : (
                    <div className="space-y-2.5">
                      {sessions.map((s) => (
                        <div
                          key={s.code}
                          className="rounded-xl border border-slate-200 bg-white dark:border-white/[0.1] dark:bg-[#09090B]/70 px-4 py-3 flex flex-wrap items-center justify-between gap-3"
                        >
                          <div className="space-y-0.5 min-w-0">
                            <div className="flex flex-wrap items-center gap-2.5">
                              <span className="font-mono-tabular text-base font-bold text-blue-600 dark:text-blue-400">
                                {s.code}
                              </span>
                              <button
                                type="button"
                                onClick={() => void copyCode(s.code)}
                                title="Скопировать код"
                                className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2 py-0.5 text-xs text-slate-700 hover:bg-slate-100 dark:border-white/[0.12] dark:text-zinc-200 dark:hover:bg-white/[0.08] cursor-pointer"
                              >
                                {copiedCode === s.code ? <Check className="h-3 w-3 text-emerald-600" /> : <Copy className="h-3 w-3" />}
                                <span>{copiedCode === s.code ? 'Скопировано' : 'Копировать'}</span>
                              </button>
                              <span
                                className={`text-xs font-semibold ${
                                  s.active ? 'text-emerald-700 dark:text-emerald-400' : 'text-slate-500 dark:text-zinc-400'
                                }`}
                              >
                                {s.active ? '● Активна' : '○ Закрыта'}
                              </span>
                            </div>
                            <p className="text-sm text-slate-700 dark:text-zinc-200">
                              {s.schoolName} · Сдано работ: {s.resultsCount ?? 0} · AI-проверок: {s.evaluationsUsed}
                              {s.maxEvaluations !== null ? ` / ${s.maxEvaluations}` : ''}
                            </p>
                          </div>

                          <div className="flex flex-wrap items-center gap-2">
                            <AppButton
                              variant="secondary"
                              size="sm"
                              onClick={() => {
                                setSelectedSessionFilter(s.code);
                                setActiveTab('results');
                              }}
                            >
                              Результаты
                            </AppButton>
                            <AppButton
                              variant={s.active ? 'secondary' : 'primary'}
                              size="sm"
                              onClick={() => void handleToggleActive(s)}
                            >
                              {s.active ? 'Закрыть' : 'Открыть'}
                            </AppButton>
                            <button
                              type="button"
                              onClick={() => void handleDeleteSession(s.code)}
                              aria-label={`Удалить сессию ${s.code}`}
                              className="rounded-lg border border-slate-200 p-2 text-slate-500 hover:text-red-600 hover:border-red-300 dark:border-white/[0.12] dark:text-zinc-300 dark:hover:text-red-400 cursor-pointer"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {activeTab === 'results' && (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <label htmlFor="results-session-filter" className="text-sm font-medium">
                        Фильтр по коду:
                      </label>
                      <select
                        id="results-session-filter"
                        value={selectedSessionFilter}
                        onChange={(e) => setSelectedSessionFilter(e.target.value)}
                        className="rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-950 dark:border-white/[0.14] dark:bg-[#09090B] dark:text-white"
                      >
                        <option value="">Все сессии и прохождения</option>
                        {sessions.map((s) => (
                          <option key={s.code} value={s.code}>
                            {s.code} — {s.schoolName}
                          </option>
                        ))}
                      </select>
                    </div>

                    <AppButton
                      variant="primary"
                      size="sm"
                      disabled={results.length === 0}
                      onClick={() => downloadResultsCsv(results, selectedSessionFilter || 'all')}
                    >
                      <Download className="h-4 w-4" />
                      <span>Скачать CSV (Excel)</span>
                    </AppButton>
                  </div>

                  {results.length === 0 ? (
                    <EmptyState
                      title="Результатов пока нет"
                      description="После завершения Mock или Examination учениками результаты появятся здесь автоматически."
                    />
                  ) : (
                    <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-white/[0.12]">
                      <table className="w-full border-collapse text-left text-sm">
                        <thead>
                          <tr className="border-b border-slate-200 bg-slate-50 text-slate-700 dark:border-white/[0.1] dark:bg-[#09090B] dark:text-zinc-200">
                            <th className="px-3.5 py-2.5 font-semibold whitespace-nowrap">Дата</th>
                            <th className="px-3.5 py-2.5 font-semibold">Ученик / группа</th>
                            <th className="px-3.5 py-2.5 font-semibold whitespace-nowrap">Сессия / режим</th>
                            <th className="px-3.5 py-2.5 font-semibold text-center">L / R / W</th>
                            <th className="px-3.5 py-2.5 font-semibold text-right">Overall</th>
                            <th className="px-3.5 py-2.5 font-semibold">Сводка</th>
                            <th className="px-3.5 py-2.5 font-semibold whitespace-nowrap">Активность</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200 dark:divide-white/[0.06]">
                          {results.map((r) => (
                            <tr key={r.id} className="hover:bg-slate-50/70 dark:hover:bg-white/[0.03] align-top">
                              <td className="px-3.5 py-2.5 font-mono-tabular text-xs text-slate-600 dark:text-zinc-300 whitespace-nowrap">
                                {new Date(r.completedAt).toLocaleString('ru-RU', {
                                  day: '2-digit',
                                  month: '2-digit',
                                  hour: '2-digit',
                                  minute: '2-digit',
                                })}
                              </td>
                              <td className="px-3.5 py-2.5">
                                <p className="font-semibold text-slate-950 dark:text-white">{r.studentName}</p>
                                {r.studentGroup && (
                                  <p className="text-xs text-slate-600 dark:text-zinc-300">{r.studentGroup}</p>
                                )}
                              </td>
                              <td className="px-3.5 py-2.5 whitespace-nowrap">
                                <p className="font-mono-tabular font-semibold text-blue-600 dark:text-blue-400">
                                  {r.sessionCode || 'Без кода'}
                                </p>
                                <p className="text-xs text-slate-600 dark:text-zinc-300">{MODE_LABELS[r.mode]}</p>
                              </td>
                              <td className="px-3.5 py-2.5 text-center font-mono-tabular whitespace-nowrap">
                                {r.bands.listening !== undefined ? formatBandValue(r.bands.listening) : '—'} /{' '}
                                {r.bands.reading !== undefined ? formatBandValue(r.bands.reading) : '—'} /{' '}
                                {r.bands.writing !== undefined ? formatBandValue(r.bands.writing) : '—'}
                              </td>
                              <td className="px-3.5 py-2.5 text-right font-mono-tabular font-bold text-slate-950 dark:text-white whitespace-nowrap">
                                {formatBandValue(r.bands.overall)}
                              </td>
                              <td className="px-3.5 py-2.5 text-xs text-slate-700 dark:text-zinc-200 max-w-xs">
                                {r.summary.summaryText || '—'}
                              </td>
                              <td className="px-3.5 py-2.5 text-xs font-mono-tabular whitespace-nowrap">
                                <span
                                  className={
                                    r.integrity.tabSwitches > 0 || r.integrity.pasteCount > 0
                                      ? 'text-amber-700 dark:text-amber-300 font-semibold'
                                      : 'text-slate-600 dark:text-zinc-300'
                                  }
                                >
                                  Вкладки: {r.integrity.tabSwitches} · Вставки: {r.integrity.pasteCount}
                                </span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
