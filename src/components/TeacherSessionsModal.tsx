import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Archive,
  Check,
  Copy,
  Download,
  History,
  KeyRound,
  Lock,
  LockOpen,
  LogOut,
  Plus,
  RefreshCw,
  Search,
  Table2,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import {
  createTeacherSession,
  deleteTeacherResult,
  deleteTeacherSession,
  deleteTeacherSessionResults,
  downloadResultsCsv,
  fetchTeacherAuthStatus,
  fetchTeacherResults,
  fetchTeacherSessions,
  loginTeacherAdmin,
  toggleTeacherSession,
  type ArchivedSessionSummary,
  type SchoolResultRecord,
  type SchoolSessionView,
  type StorageStatus,
} from '../lib/schoolClient';
import { formatBandValue } from '../lib/progress';
import { AppButton, EmptyState } from './ui/DesignSystem';

interface TeacherSessionsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

interface HistorySessionItem {
  code: string;
  schoolName: string;
  status: 'active' | 'closed' | 'archived';
  resultsCount: number;
  dateIso: string;
}

type ConfirmAction =
  | {
      type: 'close-session';
      session: SchoolSessionView;
    }
  | {
      type: 'delete-session';
      session: SchoolSessionView;
    }
  | {
      type: 'delete-result';
      result: SchoolResultRecord;
    }
  | {
      type: 'delete-session-results';
      code: string;
      label: string;
      count: number;
    };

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

function formatShortDate(iso: string): string {
  const ts = Date.parse(iso);
  if (Number.isNaN(ts)) return '—';
  return new Date(ts).toLocaleString('ru-RU', {
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function pluralizeWorks(count: number): string {
  const mod10 = count % 10;
  const mod100 = count % 100;
  if (mod10 === 1 && mod100 !== 11) return `${count} работа`;
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return `${count} работы`;
  return `${count} работ`;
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

  const [activeTab, setActiveTab] = useState<'sessions' | 'history'>('sessions');
  const [sessions, setSessions] = useState<SchoolSessionView[]>([]);
  const [archivedSessions, setArchivedSessions] = useState<ArchivedSessionSummary[]>([]);
  const [results, setResults] = useState<SchoolResultRecord[]>([]);
  const [storageStatus, setStorageStatus] = useState<StorageStatus | null>(null);
  const [loadingSessions, setLoadingSessions] = useState(false);
  const [loadingResults, setLoadingResults] = useState(false);
  const [dataError, setDataError] = useState<string | null>(null);

  // Create session form
  const [schoolName, setSchoolName] = useState('');
  const [codeDraft, setCodeDraft] = useState(() => generateClientCode());
  const [maxEvalInput, setMaxEvalInput] = useState('');
  const [creating, setCreating] = useState(false);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  // Selected session code for strictly-scoped Results & History view
  const [selectedSessionCode, setSelectedSessionCode] = useState<string>('');
  const [codeSearchInput, setCodeSearchInput] = useState<string>('');

  // Confirmation modal state
  const [pendingAction, setPendingAction] = useState<ConfirmAction | null>(null);
  const [alsoDeleteSessionResults, setAlsoDeleteSessionResults] = useState(false);
  const [confirmBusy, setConfirmBusy] = useState(false);

  const historyItems = useMemo<HistorySessionItem[]>(() => {
    const activeAndClosed: HistorySessionItem[] = sessions.map((s) => ({
      code: s.code,
      schoolName: s.schoolName,
      status: s.active ? 'active' : 'closed',
      resultsCount: s.resultsCount ?? 0,
      dateIso: s.lastResultAt || s.createdAt,
    }));
    const archived: HistorySessionItem[] = archivedSessions.map((a) => ({
      code: a.code,
      schoolName: 'Сохранённые результаты (код удалён)',
      status: 'archived',
      resultsCount: a.resultsCount,
      dateIso: a.lastResultAt,
    }));
    return [...activeAndClosed, ...archived];
  }, [sessions, archivedSessions]);

  const sortedSessions = useMemo(() => {
    return [...sessions].sort((a, b) => {
      if (a.active !== b.active) return a.active ? -1 : 1;
      return Date.parse(b.createdAt) - Date.parse(a.createdAt);
    });
  }, [sessions]);

  const selectedHistoryMeta = useMemo(
    () => historyItems.find((item) => item.code === selectedSessionCode) ?? null,
    [historyItems, selectedSessionCode],
  );

  const averageBand = useMemo(() => {
    if (results.length === 0) return null;
    const sum = results.reduce((acc, r) => acc + r.bands.overall, 0);
    return Math.round((sum / results.length) * 2) / 2;
  }, [results]);

  const loadAuthStatus = useCallback(async () => {
    try {
      const status = await fetchTeacherAuthStatus();
      setAuthStatus(status);
      setStorageStatus(status.storageStatus);
    } catch {
      // ignore initial status error
    }
  }, []);

  const loadSessionsList = useCallback(async (token: string) => {
    setLoadingSessions(true);
    setDataError(null);
    try {
      const sessData = await fetchTeacherSessions(token);
      setSessions(sessData.sessions);
      setArchivedSessions(sessData.archivedSessions ?? []);
      setStorageStatus(sessData.storageStatus);
      return sessData;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Не удалось загрузить сессии.';
      if (message.includes('PIN') || message.includes('истекла')) {
        setAdminToken(null);
      }
      setDataError(message);
      return null;
    } finally {
      setLoadingSessions(false);
    }
  }, []);

  const loadSessionResults = useCallback(async (token: string, code: string) => {
    const clean = code.trim().toUpperCase();
    if (!clean) {
      setResults([]);
      return;
    }
    setLoadingResults(true);
    setDataError(null);
    try {
      const resData = await fetchTeacherResults(token, clean);
      setResults(resData.results);
      setStorageStatus(resData.storageStatus);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Не удалось загрузить результаты.';
      if (message.includes('PIN') || message.includes('истекла')) {
        setAdminToken(null);
      }
      setDataError(message);
    } finally {
      setLoadingResults(false);
    }
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    void loadAuthStatus();
  }, [isOpen, loadAuthStatus]);

  useEffect(() => {
    if (!isOpen || !adminToken) return;
    void loadSessionsList(adminToken);
  }, [isOpen, adminToken, loadSessionsList]);

  // Auto-select the latest session in History if nothing is selected yet
  useEffect(() => {
    if (activeTab !== 'history') return;
    if (!selectedSessionCode && historyItems.length > 0) {
      setSelectedSessionCode(historyItems[0].code);
    }
  }, [activeTab, selectedSessionCode, historyItems]);

  // Load strictly scoped results whenever selectedSessionCode changes
  useEffect(() => {
    if (!isOpen || !adminToken) return;
    if (!selectedSessionCode) {
      setResults([]);
      return;
    }
    void loadSessionResults(adminToken, selectedSessionCode);
  }, [isOpen, adminToken, selectedSessionCode, loadSessionResults]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (pendingAction && !confirmBusy) {
          setPendingAction(null);
          return;
        }
        if (!pendingAction) {
          onClose();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose, pendingAction, confirmBusy]);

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

  const handleLogout = () => {
    setAdminToken(null);
    setSessions([]);
    setArchivedSessions([]);
    setResults([]);
    setSelectedSessionCode('');
    setCodeSearchInput('');
    setPendingAction(null);
    setDataError(null);
  };

  const handleRefreshAll = async () => {
    if (!adminToken) return;
    await loadSessionsList(adminToken);
    if (selectedSessionCode) {
      await loadSessionResults(adminToken, selectedSessionCode);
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
      const created = await createTeacherSession(adminToken, {
        schoolName: trimmedName,
        code: codeDraft.trim(),
        maxEvaluations: parsedMax,
        restrictEvaluate: true,
      });
      setSchoolName('');
      setCodeDraft(generateClientCode());
      setMaxEvalInput('');
      setSelectedSessionCode(created.session.code);
      await loadSessionsList(adminToken);
    } catch (err) {
      setDataError(err instanceof Error ? err.message : 'Не удалось создать сессию.');
    } finally {
      setCreating(false);
    }
  };

  const handleReopenSession = async (session: SchoolSessionView) => {
    if (!adminToken) return;
    setDataError(null);
    try {
      await toggleTeacherSession(adminToken, { code: session.code, active: true });
      await loadSessionsList(adminToken);
    } catch (err) {
      setDataError(err instanceof Error ? err.message : 'Ошибка открытия сессии.');
    }
  };

  const handleLookupCode = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = codeSearchInput.trim().toUpperCase().replace(/[^A-Z0-9-]/g, '');
    if (!clean) return;
    setSelectedSessionCode(clean);
    setCodeSearchInput('');
  };

  const openSessionResults = (code: string) => {
    setSelectedSessionCode(code);
    setActiveTab('history');
  };

  const requestCloseSession = (session: SchoolSessionView) => {
    setAlsoDeleteSessionResults(false);
    setPendingAction({ type: 'close-session', session });
  };

  const requestDeleteSession = (session: SchoolSessionView) => {
    setAlsoDeleteSessionResults(false);
    setPendingAction({ type: 'delete-session', session });
  };

  const requestDeleteResult = (result: SchoolResultRecord) => {
    setPendingAction({ type: 'delete-result', result });
  };

  const requestDeleteAllSessionResults = (code: string, label: string, count: number) => {
    setPendingAction({ type: 'delete-session-results', code, label, count });
  };

  const executePendingAction = async () => {
    if (!adminToken || !pendingAction) return;
    setConfirmBusy(true);
    setDataError(null);
    try {
      if (pendingAction.type === 'close-session') {
        await toggleTeacherSession(adminToken, {
          code: pendingAction.session.code,
          active: false,
        });
        await loadSessionsList(adminToken);
      } else if (pendingAction.type === 'delete-session') {
        const targetCode = pendingAction.session.code;
        await deleteTeacherSession(adminToken, targetCode, alsoDeleteSessionResults);
        await loadSessionsList(adminToken);
        if (selectedSessionCode === targetCode) {
          if (alsoDeleteSessionResults) {
            setResults([]);
            setSelectedSessionCode('');
          } else {
            await loadSessionResults(adminToken, targetCode);
          }
        }
      } else if (pendingAction.type === 'delete-result') {
        await deleteTeacherResult(adminToken, pendingAction.result.id);
        await Promise.all([
          loadSessionsList(adminToken),
          selectedSessionCode ? loadSessionResults(adminToken, selectedSessionCode) : Promise.resolve(),
        ]);
      } else if (pendingAction.type === 'delete-session-results') {
        await deleteTeacherSessionResults(adminToken, pendingAction.code);
        await loadSessionsList(adminToken);
        if (selectedSessionCode === pendingAction.code) {
          setResults([]);
        }
      }
      setPendingAction(null);
      setAlsoDeleteSessionResults(false);
    } catch (err) {
      setDataError(err instanceof Error ? err.message : 'Не удалось выполнить действие.');
      setPendingAction(null);
    } finally {
      setConfirmBusy(false);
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

  const isRefreshing = loadingSessions || loadingResults;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Кабинет преподавателя"
      onClick={() => {
        if (!pendingAction) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-3 sm:p-6 overflow-y-auto"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-5xl rounded-2xl border border-slate-200 bg-white text-slate-950 shadow-2xl dark:border-white/[0.14] dark:bg-[#111114] dark:text-zinc-100 overflow-hidden my-auto max-h-[92vh] flex flex-col"
      >
        {/* Modal Header — clearly separates Account Logout vs Closing the Modal */}
        <div className="flex items-center justify-between gap-3 border-b border-slate-200 dark:border-white/[0.1] px-5 py-4">
          <div className="flex items-center gap-3 min-w-0">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-blue-500/30 bg-blue-500/10 text-blue-600 dark:text-blue-400">
              <Users className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <h2 className="font-display text-lg font-semibold truncate">
                Кабинет преподавателя
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-zinc-400 truncate">
                Коды классов, история сессий и выгрузка результатов в Excel
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {adminToken && (
              <>
                <button
                  type="button"
                  onClick={handleLogout}
                  title="Выйти из кабинета (потребуется снова ввести PIN)"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs sm:text-sm font-medium text-slate-700 hover:border-red-300 hover:bg-red-50 hover:text-red-700 dark:border-white/[0.12] dark:bg-white/[0.03] dark:text-zinc-200 dark:hover:border-red-500/40 dark:hover:bg-red-500/10 dark:hover:text-red-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <LogOut className="h-4 w-4 shrink-0" />
                  <span className="hidden sm:inline">Выйти из кабинета</span>
                  <span className="sm:hidden">Выйти</span>
                </button>
                <span
                  aria-hidden="true"
                  className="h-5 w-px bg-slate-200 dark:bg-white/[0.12]"
                />
              </>
            )}

            <button
              type="button"
              onClick={onClose}
              aria-label="Свернуть окно кабинета"
              title="Свернуть окно (вход сохранится)"
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs sm:text-sm font-medium text-slate-700 hover:bg-slate-100 dark:border-white/[0.12] dark:bg-white/[0.03] dark:text-zinc-200 dark:hover:bg-white/[0.08] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <X className="h-4 w-4 shrink-0" />
              <span className="hidden md:inline">Свернуть</span>
            </button>
          </div>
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
                <p className="text-sm sm:text-base text-slate-600 dark:text-zinc-300 leading-relaxed">
                  Введите PIN-код организатора, чтобы создавать коды для классов и просматривать результаты учеников.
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
                {authLoading
                  ? 'Проверяем…'
                  : authStatus?.devMode && !authStatus.pinConfigured
                    ? 'Войти в dev-режиме'
                    : 'Открыть кабинет'}
              </AppButton>
            </form>
          ) : (
            <>
              {/* Navigation Tabs + Single Refresh Control */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 dark:border-white/[0.08] pb-4">
                <div className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-100 p-1 dark:border-white/[0.12] dark:bg-[#09090B]">
                  <button
                    type="button"
                    onClick={() => setActiveTab('sessions')}
                    className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-1.5 text-sm font-medium whitespace-nowrap cursor-pointer transition-colors ${
                      activeTab === 'sessions'
                        ? 'bg-white text-slate-950 shadow-xs dark:bg-white/[0.14] dark:text-white'
                        : 'text-slate-700 hover:text-slate-950 dark:text-zinc-300 dark:hover:text-white'
                    }`}
                  >
                    <KeyRound className="h-3.5 w-3.5" />
                    <span>Сессии ({sessions.length})</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('history')}
                    className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-1.5 text-sm font-medium whitespace-nowrap cursor-pointer transition-colors ${
                      activeTab === 'history'
                        ? 'bg-white text-slate-950 shadow-xs dark:bg-white/[0.14] dark:text-white'
                        : 'text-slate-700 hover:text-slate-950 dark:text-zinc-300 dark:hover:text-white'
                    }`}
                  >
                    <History className="h-3.5 w-3.5" />
                    <span>История и результаты ({historyItems.length})</span>
                  </button>
                </div>

                <AppButton
                  variant="secondary"
                  size="sm"
                  onClick={() => void handleRefreshAll()}
                  disabled={isRefreshing}
                  className="whitespace-nowrap shrink-0"
                >
                  <RefreshCw className={`h-4 w-4 ${isRefreshing ? 'animate-spin' : ''}`} />
                  <span>Обновить данные</span>
                </AppButton>
              </div>

              {dataError && (
                <p
                  className="rounded-xl border border-red-300 bg-red-50 px-4 py-2.5 text-sm text-red-800 dark:border-red-500/35 dark:bg-red-500/10 dark:text-red-300"
                  role="alert"
                >
                  {dataError}
                </p>
              )}

              {/* TAB 1: SESSIONS MANAGEMENT */}
              {activeTab === 'sessions' && (
                <div className="space-y-6">
                  {/* Create New Session Form */}
                  <form
                    onSubmit={(e) => void handleCreateSession(e)}
                    className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 dark:border-white/[0.12] dark:bg-[#09090B] space-y-3"
                  >
                    <p className="text-sm font-semibold text-slate-900 dark:text-white">
                      Создать новую школьную сессию
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                      <div className="sm:col-span-5">
                        <label
                          htmlFor="session-school-name"
                          className="block text-xs font-medium text-slate-600 dark:text-zinc-400 mb-1"
                        >
                          Школа или класс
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
                        <label
                          htmlFor="session-code-draft"
                          className="block text-xs font-medium text-slate-600 dark:text-zinc-400 mb-1"
                        >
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
                            aria-label="Сгенерировать новый код"
                            onClick={() => setCodeDraft(generateClientCode())}
                            className="rounded-xl border border-slate-300 bg-white px-2.5 text-slate-700 hover:bg-slate-100 dark:border-white/[0.14] dark:bg-[#111114] dark:text-zinc-200 dark:hover:bg-white/[0.08] cursor-pointer"
                          >
                            <RefreshCw className="h-4 w-4" />
                          </button>
                        </div>
                      </div>

                      <div className="sm:col-span-2">
                        <label
                          htmlFor="session-max-eval"
                          className="block text-xs font-medium text-slate-600 dark:text-zinc-400 mb-1"
                        >
                          Лимит проверок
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
                        <AppButton
                          type="submit"
                          variant="primary"
                          size="md"
                          disabled={creating}
                          className="w-full whitespace-nowrap"
                        >
                          <Plus className="h-4 w-4" />
                          <span>Создать</span>
                        </AppButton>
                      </div>
                    </div>
                  </form>

                  {/* Sessions List */}
                  {sortedSessions.length === 0 ? (
                    <EmptyState
                      title="Активных сессий пока нет"
                      description="Создайте школьную сессию выше — ученики смогут ввести её код перед стартом Mock или Examination. Прошлые результаты сохраняются во вкладке «История и результаты»."
                    />
                  ) : (
                    <div className="divide-y divide-slate-200 dark:divide-white/[0.08] rounded-xl border border-slate-200 dark:border-white/[0.12] bg-white dark:bg-[#09090B]/60">
                      {sortedSessions.map((s) => (
                        <div
                          key={s.code}
                          className="px-4 py-3.5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3"
                        >
                          <div className="space-y-1 min-w-0">
                            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                              <span className="font-mono-tabular text-base font-bold text-blue-600 dark:text-blue-400">
                                {s.code}
                              </span>
                              <button
                                type="button"
                                onClick={() => void copyCode(s.code)}
                                title="Скопировать код сессии"
                                className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-0.5 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-white/[0.12] dark:bg-white/[0.04] dark:text-zinc-200 dark:hover:bg-white/[0.08] cursor-pointer"
                              >
                                {copiedCode === s.code ? (
                                  <Check className="h-3 w-3 text-emerald-600 dark:text-emerald-400" />
                                ) : (
                                  <Copy className="h-3 w-3" />
                                )}
                                <span>{copiedCode === s.code ? 'Скопировано' : 'Копировать'}</span>
                              </button>
                              <span aria-hidden="true" className="text-slate-300 dark:text-zinc-600">
                                ·
                              </span>
                              <span
                                className={`text-xs font-semibold ${
                                  s.active
                                    ? 'text-emerald-700 dark:text-emerald-400'
                                    : 'text-slate-500 dark:text-zinc-400'
                                }`}
                              >
                                {s.active ? 'Активна' : 'Закрыта'}
                              </span>
                            </div>

                            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs sm:text-sm text-slate-600 dark:text-zinc-300">
                              <span className="font-medium text-slate-900 dark:text-zinc-100">
                                {s.schoolName}
                              </span>
                              <span aria-hidden="true" className="text-slate-300 dark:text-zinc-600">
                                ·
                              </span>
                              <span className="font-mono-tabular">
                                {pluralizeWorks(s.resultsCount ?? 0)}
                              </span>
                              <span aria-hidden="true" className="text-slate-300 dark:text-zinc-600">
                                ·
                              </span>
                              <span className="font-mono-tabular">
                                Проверок эссе: {s.evaluationsUsed}
                                {s.maxEvaluations !== null ? ` / ${s.maxEvaluations}` : ''}
                              </span>
                              <span aria-hidden="true" className="text-slate-300 dark:text-zinc-600">
                                ·
                              </span>
                              <span className="font-mono-tabular text-slate-500 dark:text-zinc-400">
                                Создана {formatShortDate(s.createdAt)}
                              </span>
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center gap-2 shrink-0">
                            <button
                              type="button"
                              onClick={() => openSessionResults(s.code)}
                              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs sm:text-sm font-medium text-slate-800 hover:bg-slate-100 dark:border-white/[0.12] dark:bg-white/[0.04] dark:text-zinc-100 dark:hover:bg-white/[0.08] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                            >
                              <Table2 className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" />
                              <span>Результаты ({s.resultsCount ?? 0})</span>
                            </button>

                            {s.active ? (
                              <button
                                type="button"
                                onClick={() => requestCloseSession(s)}
                                className="inline-flex items-center gap-1.5 rounded-lg border border-amber-300/80 bg-amber-50 px-3 py-1.5 text-xs sm:text-sm font-medium text-amber-900 hover:bg-amber-100 dark:border-amber-500/35 dark:bg-amber-500/10 dark:text-amber-200 dark:hover:bg-amber-500/20 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                              >
                                <Lock className="h-3.5 w-3.5" />
                                <span>Закрыть сессию</span>
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() => void handleReopenSession(s)}
                                className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-300/80 bg-emerald-50 px-3 py-1.5 text-xs sm:text-sm font-medium text-emerald-900 hover:bg-emerald-100 dark:border-emerald-500/35 dark:bg-emerald-500/10 dark:text-emerald-200 dark:hover:bg-emerald-500/20 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                              >
                                <LockOpen className="h-3.5 w-3.5" />
                                <span>Открыть снова</span>
                              </button>
                            )}

                            <button
                              type="button"
                              onClick={() => requestDeleteSession(s)}
                              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs sm:text-sm font-medium text-slate-600 hover:border-red-300 hover:bg-red-50 hover:text-red-700 dark:border-white/[0.12] dark:bg-white/[0.03] dark:text-zinc-300 dark:hover:border-red-500/40 dark:hover:bg-red-500/10 dark:hover:text-red-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                              <span>Удалить</span>
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* TAB 2: SESSION HISTORY & STRICTLY-SCOPED RESULTS */}
              {activeTab === 'history' && (
                <div className="space-y-5">
                  {/* Code Lookup + Session History Selector */}
                  <div className="space-y-3">
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                      <div>
                        <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                          Выберите код сессии
                        </h3>
                        <p className="text-xs text-slate-600 dark:text-zinc-400">
                          В таблице отображаются только результаты выбранного кода. Самостоятельные попытки учеников без кода сюда не попадают.
                        </p>
                      </div>

                      <form onSubmit={handleLookupCode} className="flex items-center gap-2 shrink-0">
                        <div className="relative">
                          <Search className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                          <input
                            type="text"
                            value={codeSearchInput}
                            onChange={(e) => setCodeSearchInput(e.target.value.toUpperCase())}
                            placeholder="Код: SCH-1462"
                            aria-label="Открыть результаты по коду сессии"
                            className="w-40 sm:w-44 rounded-lg border border-slate-300 bg-white pl-8 pr-2.5 py-1.5 font-mono-tabular text-xs sm:text-sm text-slate-950 placeholder:font-sans placeholder:text-slate-400 focus:border-blue-600 focus:outline-none dark:border-white/[0.14] dark:bg-[#09090B] dark:text-white"
                          />
                        </div>
                        <AppButton
                          type="submit"
                          variant="secondary"
                          size="sm"
                          disabled={!codeSearchInput.trim()}
                          className="whitespace-nowrap shrink-0"
                        >
                          Открыть код
                        </AppButton>
                      </form>
                    </div>

                    {historyItems.length > 0 && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                        {historyItems.map((item) => {
                          const isSelected = selectedSessionCode === item.code;
                          return (
                            <button
                              key={item.code}
                              type="button"
                              onClick={() => setSelectedSessionCode(item.code)}
                              className={`text-left rounded-xl border px-3.5 py-3 transition-colors cursor-pointer ${
                                isSelected
                                  ? 'border-blue-600 bg-blue-50/70 dark:border-blue-500 dark:bg-blue-500/12'
                                  : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50 dark:border-white/[0.1] dark:bg-[#09090B]/60 dark:hover:border-white/[0.2] dark:hover:bg-white/[0.04]'
                              }`}
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span className="font-mono-tabular text-sm font-bold text-blue-600 dark:text-blue-400">
                                  {item.code}
                                </span>
                                <span
                                  className={`text-xs font-medium ${
                                    item.status === 'active'
                                      ? 'text-emerald-700 dark:text-emerald-400'
                                      : item.status === 'closed'
                                        ? 'text-slate-500 dark:text-zinc-400'
                                        : 'text-amber-700 dark:text-amber-400'
                                  }`}
                                >
                                  {item.status === 'active'
                                    ? 'Активна'
                                    : item.status === 'closed'
                                      ? 'Закрыта'
                                      : 'Архив'}
                                </span>
                              </div>
                              <p className="mt-1 text-xs font-medium text-slate-900 dark:text-zinc-100 truncate">
                                {item.schoolName}
                              </p>
                              <div className="mt-1 flex items-center gap-1.5 text-xs text-slate-500 dark:text-zinc-400 font-mono-tabular">
                                <span>{pluralizeWorks(item.resultsCount)}</span>
                                <span aria-hidden="true">·</span>
                                <span>{formatShortDate(item.dateIso)}</span>
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {/* Selected Session Results Table */}
                  {!selectedSessionCode ? (
                    <EmptyState
                      title="Выберите сессию для просмотра результатов"
                      description="Создайте школьную сессию во вкладке «Сессии» или введите код существующей сессии выше, чтобы увидеть результаты учеников."
                    />
                  ) : (
                    <div className="space-y-3 pt-1">
                      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-3 dark:border-white/[0.1] dark:bg-[#09090B]">
                        <div className="space-y-0.5 min-w-0">
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                            <span className="font-mono-tabular text-base font-bold text-blue-600 dark:text-blue-400">
                              {selectedSessionCode}
                            </span>
                            {selectedHistoryMeta && (
                              <>
                                <span aria-hidden="true" className="text-slate-300 dark:text-zinc-600">
                                  ·
                                </span>
                                <span className="text-sm font-medium text-slate-900 dark:text-zinc-100">
                                  {selectedHistoryMeta.schoolName}
                                </span>
                              </>
                            )}
                          </div>
                          <div className="flex flex-wrap items-center gap-x-2 text-xs text-slate-600 dark:text-zinc-400 font-mono-tabular">
                            <span>{pluralizeWorks(results.length)}</span>
                            {averageBand !== null && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span>Средний Overall: {formatBandValue(averageBand)}</span>
                              </>
                            )}
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                          <AppButton
                            variant="primary"
                            size="sm"
                            disabled={results.length === 0}
                            onClick={() => downloadResultsCsv(results, selectedSessionCode)}
                            className="whitespace-nowrap shrink-0"
                          >
                            <Download className="h-4 w-4" />
                            <span>Скачать CSV (Excel)</span>
                          </AppButton>

                          <button
                            type="button"
                            disabled={results.length === 0}
                            onClick={() =>
                              requestDeleteAllSessionResults(
                                selectedSessionCode,
                                selectedHistoryMeta?.schoolName || selectedSessionCode,
                                results.length,
                              )
                            }
                            className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-white px-3 py-1.5 text-xs sm:text-sm font-medium text-red-700 hover:bg-red-50 disabled:opacity-40 disabled:pointer-events-none dark:border-red-500/35 dark:bg-red-500/10 dark:text-red-300 dark:hover:bg-red-500/20 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            <span>Удалить результаты</span>
                          </button>
                        </div>
                      </div>

                      {loadingResults ? (
                        <div className="rounded-xl border border-slate-200 dark:border-white/[0.1] p-8 text-center text-sm text-slate-500 dark:text-zinc-400">
                          Загружаем результаты по коду {selectedSessionCode}…
                        </div>
                      ) : results.length === 0 ? (
                        <EmptyState
                          title={`По коду ${selectedSessionCode} результатов пока нет`}
                          description="Как только ученики завершат Mock или Examination с этим кодом сессии, их баллы появятся в этой таблице."
                        />
                      ) : (
                        <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-white/[0.12]">
                          <table className="w-full border-collapse text-left text-sm">
                            <thead>
                              <tr className="border-b border-slate-200 bg-slate-50 text-slate-700 dark:border-white/[0.1] dark:bg-[#09090B] dark:text-zinc-200">
                                <th className="px-3.5 py-2.5 font-semibold whitespace-nowrap">Дата</th>
                                <th className="px-3.5 py-2.5 font-semibold">Ученик / группа</th>
                                <th className="px-3.5 py-2.5 font-semibold whitespace-nowrap">Режим</th>
                                <th className="px-3.5 py-2.5 font-semibold text-center whitespace-nowrap">
                                  L / R / W
                                </th>
                                <th className="px-3.5 py-2.5 font-semibold text-right whitespace-nowrap">
                                  Overall
                                </th>
                                <th className="px-3.5 py-2.5 font-semibold">Сводка</th>
                                <th className="px-3.5 py-2.5 font-semibold whitespace-nowrap">
                                  Активность
                                </th>
                                <th className="px-3 py-2.5 font-semibold text-right whitespace-nowrap">
                                  Удалить
                                </th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-200 dark:divide-white/[0.06]">
                              {results.map((r) => (
                                <tr
                                  key={r.id}
                                  className="hover:bg-slate-50/70 dark:hover:bg-white/[0.03] align-top"
                                >
                                  <td className="px-3.5 py-2.5 font-mono-tabular text-xs text-slate-600 dark:text-zinc-300 whitespace-nowrap">
                                    {formatShortDate(r.completedAt)}
                                  </td>
                                  <td className="px-3.5 py-2.5">
                                    <p className="font-semibold text-slate-950 dark:text-white">
                                      {r.studentName}
                                    </p>
                                    {r.studentGroup && (
                                      <p className="text-xs text-slate-600 dark:text-zinc-400">
                                        {r.studentGroup}
                                      </p>
                                    )}
                                  </td>
                                  <td className="px-3.5 py-2.5 text-xs text-slate-700 dark:text-zinc-300 whitespace-nowrap">
                                    {MODE_LABELS[r.mode]}
                                  </td>
                                  <td className="px-3.5 py-2.5 text-center font-mono-tabular whitespace-nowrap">
                                    {r.bands.listening !== undefined
                                      ? formatBandValue(r.bands.listening)
                                      : '—'}{' '}
                                    /{' '}
                                    {r.bands.reading !== undefined
                                      ? formatBandValue(r.bands.reading)
                                      : '—'}{' '}
                                    /{' '}
                                    {r.bands.writing !== undefined
                                      ? formatBandValue(r.bands.writing)
                                      : '—'}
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
                                          : 'text-slate-600 dark:text-zinc-400'
                                      }
                                    >
                                      Вкладки: {r.integrity.tabSwitches} · Вставки:{' '}
                                      {r.integrity.pasteCount}
                                    </span>
                                  </td>
                                  <td className="px-3 py-2 text-right whitespace-nowrap">
                                    <button
                                      type="button"
                                      onClick={() => requestDeleteResult(r)}
                                      aria-label={`Удалить результат ${r.studentName}`}
                                      title="Удалить этот результат"
                                      className="inline-flex items-center justify-center rounded-lg border border-transparent p-1.5 text-slate-400 hover:border-red-200 hover:bg-red-50 hover:text-red-600 dark:text-zinc-500 dark:hover:border-red-500/35 dark:hover:bg-red-500/10 dark:hover:text-red-400 transition-colors cursor-pointer"
                                    >
                                      <Trash2 className="h-4 w-4" />
                                    </button>
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* Confirmation Dialog Overlay */}
      {pendingAction && (
        <div
          role="alertdialog"
          aria-modal="true"
          aria-labelledby="confirm-dialog-title"
          aria-describedby="confirm-dialog-desc"
          onClick={(e) => {
            e.stopPropagation();
            if (!confirmBusy) setPendingAction(null);
          }}
          className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/70 backdrop-blur-xs p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 text-slate-950 shadow-2xl dark:border-white/[0.14] dark:bg-[#141418] dark:text-zinc-100 space-y-4"
          >
            <div className="flex items-start gap-3.5">
              <span
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border ${
                  pendingAction.type === 'close-session'
                    ? 'border-amber-300 bg-amber-50 text-amber-700 dark:border-amber-500/40 dark:bg-amber-500/15 dark:text-amber-300'
                    : 'border-red-300 bg-red-50 text-red-700 dark:border-red-500/40 dark:bg-red-500/15 dark:text-red-300'
                }`}
              >
                {pendingAction.type === 'close-session' ? (
                  <Lock className="h-5 w-5" />
                ) : (
                  <Trash2 className="h-5 w-5" />
                )}
              </span>

              <div className="space-y-1.5 min-w-0">
                <h3 id="confirm-dialog-title" className="font-display text-base font-semibold">
                  {pendingAction.type === 'close-session' &&
                    `Закрыть сессию ${pendingAction.session.code}?`}
                  {pendingAction.type === 'delete-session' &&
                    `Удалить сессию ${pendingAction.session.code}?`}
                  {pendingAction.type === 'delete-result' && 'Удалить результат ученика?'}
                  {pendingAction.type === 'delete-session-results' &&
                    `Удалить все результаты по коду ${pendingAction.code}?`}
                </h3>

                <p
                  id="confirm-dialog-desc"
                  className="text-sm leading-relaxed text-slate-600 dark:text-zinc-300"
                >
                  {pendingAction.type === 'close-session' &&
                    `Вы уверены, что хотите закрыть сессию «${pendingAction.session.schoolName}»? Новые ученики больше не смогут зайти по этому коду, но все результаты останутся в истории. При необходимости вы сможете открыть сессию снова.`}
                  {pendingAction.type === 'delete-session' &&
                    `Вы уверены, что хотите удалить сессию «${pendingAction.session.schoolName}»? Код ${pendingAction.session.code} перестанет действовать для входа учеников.`}
                  {pendingAction.type === 'delete-result' &&
                    `Вы уверены, что хотите навсегда удалить результат ученика «${pendingAction.result.studentName}» (${pendingAction.result.sessionCode}, Overall ${formatBandValue(pendingAction.result.bands.overall)})? Восстановить эту запись будет невозможно.`}
                  {pendingAction.type === 'delete-session-results' &&
                    `Вы уверены, что хотите навсегда удалить все результаты (${pluralizeWorks(pendingAction.count)}) по сессии «${pendingAction.label}»? Восстановить их будет невозможно.`}
                </p>
              </div>
            </div>

            {/* Optional checkbox when deleting a session that already has saved results */}
            {pendingAction.type === 'delete-session' && (pendingAction.session.resultsCount ?? 0) > 0 && (
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 dark:border-white/[0.1] dark:bg-white/[0.03] space-y-2">
                <label className="flex items-start gap-2.5 text-sm cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={alsoDeleteSessionResults}
                    onChange={(e) => setAlsoDeleteSessionResults(e.target.checked)}
                    className="mt-0.5 h-4 w-4 rounded border-slate-300 text-red-600 focus:ring-red-500 cursor-pointer"
                  />
                  <span className="font-medium text-slate-900 dark:text-zinc-100">
                    Также навсегда удалить результаты учеников ({pluralizeWorks(pendingAction.session.resultsCount ?? 0)})
                  </span>
                </label>
                <p
                  className={`text-xs pl-6 leading-relaxed flex items-start gap-1.5 ${
                    alsoDeleteSessionResults
                      ? 'text-red-700 dark:text-red-300'
                      : 'text-slate-600 dark:text-zinc-400'
                  }`}
                >
                  {!alsoDeleteSessionResults && <Archive className="h-3.5 w-3.5 shrink-0 mt-0.5" />}
                  <span>
                    {alsoDeleteSessionResults
                      ? 'Внимание: все сохранённые баллы по этому коду будут удалены без возможности восстановления.'
                      : 'Если не отмечать, результаты учеников останутся в разделе «История и результаты» и не будут утеряны.'}
                  </span>
                </p>
              </div>
            )}

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                disabled={confirmBusy}
                onClick={() => setPendingAction(null)}
                className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-50 dark:border-white/[0.14] dark:bg-white/[0.04] dark:text-zinc-200 dark:hover:bg-white/[0.08] transition-colors whitespace-nowrap cursor-pointer"
              >
                Отмена
              </button>

              <button
                type="button"
                disabled={confirmBusy}
                onClick={() => void executePendingAction()}
                className={`rounded-xl px-4 py-2 text-sm font-semibold text-white transition-colors disabled:opacity-50 whitespace-nowrap cursor-pointer ${
                  pendingAction.type === 'close-session'
                    ? 'bg-amber-600 hover:bg-amber-700 dark:bg-amber-600 dark:hover:bg-amber-500'
                    : 'bg-red-600 hover:bg-red-700 dark:bg-red-600 dark:hover:bg-red-500'
                }`}
              >
                {confirmBusy
                  ? 'Выполняем…'
                  : pendingAction.type === 'close-session'
                    ? 'Да, закрыть сессию'
                    : pendingAction.type === 'delete-session'
                      ? alsoDeleteSessionResults
                        ? 'Удалить сессию и результаты'
                        : 'Да, удалить сессию'
                      : pendingAction.type === 'delete-result'
                        ? 'Да, удалить результат'
                        : 'Да, удалить результаты'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
