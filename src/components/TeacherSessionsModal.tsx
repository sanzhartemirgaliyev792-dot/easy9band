import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  Archive,
  BookOpen,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Download,
  Headphones,
  History,
  KeyRound,
  Lock,
  LockOpen,
  LogOut,
  PauseCircle,
  PenTool,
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
  fetchTeacherListeningAudioStatus,
  fetchTeacherLiveProgress,
  fetchTeacherResults,
  fetchTeacherSessions,
  loginTeacherAdmin,
  startTeacherListeningAudioJob,
  toggleTeacherSession,
  type ArchivedSessionSummary,
  type ListeningAudioJobStatusResponse,
  type ListeningVariantId,
  type LiveStudentProgress,
  type LiveTestStage,
  type SchoolResultRecord,
  type SchoolSessionView,
  type StorageStatus,
} from '../lib/schoolClient';
import { MOCK_LISTENING_VARIANTS_META } from '../data/mockListeningMeta';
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

const LIVE_STAGE_LABELS: Record<LiveTestStage, string> = {
  listening: 'Listening',
  pause_reading: 'Перерыв',
  reading: 'Reading',
  pause_writing: 'Перерыв',
  writing: 'Writing',
  completed: 'Завершено',
};

function formatCountdownMs(ms: number): string {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function formatRelativeAgo(ageMs: number): string {
  const sec = Math.max(0, Math.floor(ageMs / 1000));
  if (sec < 10) return 'только что';
  if (sec < 60) return `${sec} сек назад`;
  const min = Math.floor(sec / 60);
  return `${min} мин назад`;
}

const LIVE_POLL_INTERVAL_MS = 15_000;
const STALE_CONNECTION_MS = 2.5 * 60 * 1000;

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

  const [activeTab, setActiveTab] = useState<'sessions' | 'live' | 'history' | 'audio'>('sessions');
  const [sessions, setSessions] = useState<SchoolSessionView[]>([]);
  const [archivedSessions, setArchivedSessions] = useState<ArchivedSessionSummary[]>([]);
  const [results, setResults] = useState<SchoolResultRecord[]>([]);
  const [liveParticipants, setLiveParticipants] = useState<LiveStudentProgress[]>([]);
  const [serverClockOffsetMs, setServerClockOffsetMs] = useState(0);
  const [nowTick, setNowTick] = useState(() => Date.now());
  const [storageStatus, setStorageStatus] = useState<StorageStatus | null>(null);
  const [loadingSessions, setLoadingSessions] = useState(false);
  const [loadingResults, setLoadingResults] = useState(false);
  const [loadingLive, setLoadingLive] = useState(false);
  const [dataError, setDataError] = useState<string | null>(null);
  const [audioStatus, setAudioStatus] = useState<ListeningAudioJobStatusResponse | null>(null);
  const [loadingAudioStatus, setLoadingAudioStatus] = useState(false);
  const [audioActionError, setAudioActionError] = useState<string | null>(null);

  // Create session form
  const [schoolName, setSchoolName] = useState('');
  const [codeDraft, setCodeDraft] = useState(() => generateClientCode());
  const [maxEvalInput, setMaxEvalInput] = useState('');
  const [creating, setCreating] = useState(false);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  // Selected session code for strictly-scoped Results & History view
  const [selectedSessionCode, setSelectedSessionCode] = useState<string>('');
  const [codeSearchInput, setCodeSearchInput] = useState<string>('');

  // High-volume (200+) search & filter controls for Live and Results tables
  const [liveQuery, setLiveQuery] = useState('');
  const [liveStageFilter, setLiveStageFilter] = useState<
    'all' | 'listening' | 'reading' | 'writing' | 'completed'
  >('all');
  const [resultsQuery, setResultsQuery] = useState('');
  const [resultsModeFilter, setResultsModeFilter] = useState<'all' | SchoolResultRecord['mode']>(
    'all',
  );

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

  const liveStats = useMemo(() => {
    let active = 0;
    let listening = 0;
    let reading = 0;
    let writing = 0;
    let pause = 0;
    let completed = 0;
    for (const p of liveParticipants) {
      if (p.stage === 'completed') {
        completed += 1;
      } else {
        active += 1;
        if (p.stage === 'listening') listening += 1;
        else if (p.stage === 'reading') reading += 1;
        else if (p.stage === 'writing') writing += 1;
        else pause += 1;
      }
    }
    return { active, listening, reading, writing, pause, completed };
  }, [liveParticipants]);

  const filteredLiveParticipants = useMemo(() => {
    const q = liveQuery.trim().toLowerCase();
    return liveParticipants.filter((p) => {
      if (liveStageFilter !== 'all') {
        if (liveStageFilter === 'listening' && p.stage !== 'listening') return false;
        if (liveStageFilter === 'reading' && p.stage !== 'reading' && p.stage !== 'pause_reading')
          return false;
        if (liveStageFilter === 'writing' && p.stage !== 'writing' && p.stage !== 'pause_writing')
          return false;
        if (liveStageFilter === 'completed' && p.stage !== 'completed') return false;
      }
      if (!q) return true;
      return (
        p.studentName.toLowerCase().includes(q) ||
        p.studentGroup.toLowerCase().includes(q)
      );
    });
  }, [liveParticipants, liveQuery, liveStageFilter]);

  const filteredResults = useMemo(() => {
    const q = resultsQuery.trim().toLowerCase();
    return results.filter((r) => {
      if (resultsModeFilter !== 'all' && r.mode !== resultsModeFilter) return false;
      if (!q) return true;
      return (
        r.studentName.toLowerCase().includes(q) ||
        r.studentGroup.toLowerCase().includes(q)
      );
    });
  }, [results, resultsQuery, resultsModeFilter]);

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

  const loadLiveProgress = useCallback(
    async (token: string, code: string, silent = false) => {
      const clean = code.trim().toUpperCase();
      if (!clean) {
        setLiveParticipants([]);
        return;
      }
      if (!silent) setLoadingLive(true);
      try {
        const data = await fetchTeacherLiveProgress(token, clean);
        setLiveParticipants(data.participants);
        setServerClockOffsetMs(data.serverNow - Date.now());
        setStorageStatus(data.storageStatus);
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Не удалось загрузить прогресс.';
        if (message.includes('PIN') || message.includes('истекла')) {
          setAdminToken(null);
        }
        if (!silent) setDataError(message);
      } finally {
        if (!silent) setLoadingLive(false);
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
    void loadSessionsList(adminToken);
  }, [isOpen, adminToken, loadSessionsList]);

  // Auto-select the latest session in History or Live if nothing is selected yet
  useEffect(() => {
    if (activeTab !== 'history' && activeTab !== 'live') return;
    if (!selectedSessionCode) {
      if (activeTab === 'live' && sortedSessions.length > 0) {
        setSelectedSessionCode(sortedSessions[0].code);
      } else if (historyItems.length > 0) {
        setSelectedSessionCode(historyItems[0].code);
      }
    }
  }, [activeTab, selectedSessionCode, sortedSessions, historyItems]);

  // Load strictly scoped results whenever selectedSessionCode changes on History tab
  useEffect(() => {
    if (!isOpen || !adminToken || activeTab !== 'history') return;
    if (!selectedSessionCode) {
      setResults([]);
      return;
    }
    void loadSessionResults(adminToken, selectedSessionCode);
  }, [isOpen, adminToken, activeTab, selectedSessionCode, loadSessionResults]);

  // Poll live progress every 15s ONLY while on Live tab & browser tab is visible
  useEffect(() => {
    if (!isOpen || !adminToken || activeTab !== 'live') return;
    if (!selectedSessionCode) {
      setLiveParticipants([]);
      return;
    }
    void loadLiveProgress(adminToken, selectedSessionCode, false);

    const intervalId = window.setInterval(() => {
      if (document.visibilityState !== 'hidden') {
        void loadLiveProgress(adminToken, selectedSessionCode, true);
      }
    }, LIVE_POLL_INTERVAL_MS);

    return () => window.clearInterval(intervalId);
  }, [isOpen, adminToken, activeTab, selectedSessionCode, loadLiveProgress]);

  // Local 1-second tick for smooth countdown timers with zero extra server requests
  useEffect(() => {
    if (!isOpen || !adminToken || activeTab !== 'live' || liveParticipants.length === 0) return;
    setNowTick(Date.now());
    const id = window.setInterval(() => setNowTick(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [isOpen, adminToken, activeTab, liveParticipants.length]);

  const loadAudioStatus = useCallback(async (token: string, silent = false) => {
    if (!silent) setLoadingAudioStatus(true);
    try {
      const data = await fetchTeacherListeningAudioStatus(token);
      setAudioStatus(data);
    } catch (err) {
      if (!silent) {
        setAudioActionError(
          err instanceof Error ? err.message : 'Не удалось проверить статус аудио.',
        );
      }
    } finally {
      if (!silent) setLoadingAudioStatus(false);
    }
  }, []);

  useEffect(() => {
    if (!isOpen || !adminToken || activeTab !== 'audio') return;
    void loadAudioStatus(adminToken, false);
  }, [isOpen, adminToken, activeTab, loadAudioStatus]);

  useEffect(() => {
    if (!isOpen || !adminToken || activeTab !== 'audio' || !audioStatus?.job.running) return;
    const id = window.setInterval(() => {
      void loadAudioStatus(adminToken, true);
    }, 2500);
    return () => window.clearInterval(id);
  }, [isOpen, adminToken, activeTab, audioStatus?.job.running, loadAudioStatus]);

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
    setLiveParticipants([]);
    setSelectedSessionCode('');
    setCodeSearchInput('');
    setPendingAction(null);
    setDataError(null);
  };

  const handleRefreshAll = async () => {
    if (!adminToken) return;
    await loadSessionsList(adminToken);
    if (activeTab === 'audio') {
      await loadAudioStatus(adminToken, false);
    } else if (selectedSessionCode) {
      if (activeTab === 'live') {
        await loadLiveProgress(adminToken, selectedSessionCode, false);
      } else {
        await loadSessionResults(adminToken, selectedSessionCode);
      }
    }
  };

  const handleStartAudioGeneration = async (variantId: ListeningVariantId | 'missing') => {
    if (!adminToken) return;
    setAudioActionError(null);
    try {
      await startTeacherListeningAudioJob(adminToken, variantId);
      await loadAudioStatus(adminToken, false);
    } catch (err) {
      setAudioActionError(
        err instanceof Error ? err.message : 'Не удалось запустить генерацию аудио.',
      );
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

  const openSessionLive = (code: string) => {
    setSelectedSessionCode(code);
    setActiveTab('live');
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
        await deleteTeacherResult(
          adminToken,
          pendingAction.result.id,
          pendingAction.result.sessionCode,
        );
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

  const isRefreshing = loadingSessions || loadingResults || loadingLive;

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
                <div className="inline-flex flex-wrap items-center gap-1 rounded-xl border border-slate-200 bg-slate-100 p-1 dark:border-white/[0.12] dark:bg-[#09090B]">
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
                    onClick={() => setActiveTab('live')}
                    className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-1.5 text-sm font-medium whitespace-nowrap cursor-pointer transition-colors ${
                      activeTab === 'live'
                        ? 'bg-white text-slate-950 shadow-xs dark:bg-white/[0.14] dark:text-white'
                        : 'text-slate-700 hover:text-slate-950 dark:text-zinc-300 dark:hover:text-white'
                    }`}
                  >
                    <Activity className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                    <span>
                      Сейчас пишут
                      {activeTab === 'live' && liveStats.active > 0 ? ` (${liveStats.active})` : ''}
                    </span>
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
                  <button
                    type="button"
                    onClick={() => setActiveTab('audio')}
                    className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-1.5 text-sm font-medium whitespace-nowrap cursor-pointer transition-colors ${
                      activeTab === 'audio'
                        ? 'bg-white text-slate-950 shadow-xs dark:bg-white/[0.14] dark:text-white'
                        : 'text-slate-700 hover:text-slate-950 dark:text-zinc-300 dark:hover:text-white'
                    }`}
                  >
                    <Headphones className="h-3.5 w-3.5" />
                    <span>Аудио IELTS</span>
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
                            {s.active && (
                              <button
                                type="button"
                                onClick={() => openSessionLive(s.code)}
                                className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-300/80 bg-emerald-50/70 px-3 py-1.5 text-xs sm:text-sm font-medium text-emerald-900 hover:bg-emerald-100 dark:border-emerald-500/35 dark:bg-emerald-500/10 dark:text-emerald-200 dark:hover:bg-emerald-500/20 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                              >
                                <Activity className="h-3.5 w-3.5" />
                                <span>Сейчас пишут</span>
                              </button>
                            )}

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

              {/* TAB 2: LIVE CLASS MONITOR ("СЕЙЧАС ПИШУТ") */}
              {activeTab === 'live' && (
                <div className="space-y-5">
                  <div className="space-y-3">
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                      <div>
                        <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                          Наблюдение за классом в реальном времени
                        </h3>
                        <p className="text-xs text-slate-600 dark:text-zinc-400">
                          Показывает, какой раздел сейчас проходит каждый ученик и сколько времени осталось. Обновляется автоматически каждые 15 секунд.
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
                            aria-label="Открыть наблюдение по коду сессии"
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

                    {sortedSessions.length > 0 && (
                      <div className="flex flex-wrap gap-2">
                        {sortedSessions.map((s) => {
                          const isSelected = selectedSessionCode === s.code;
                          return (
                            <button
                              key={s.code}
                              type="button"
                              onClick={() => setSelectedSessionCode(s.code)}
                              className={`inline-flex items-center gap-2 rounded-xl border px-3 py-2 text-xs sm:text-sm transition-colors cursor-pointer ${
                                isSelected
                                  ? 'border-blue-600 bg-blue-50/70 text-slate-950 dark:border-blue-500 dark:bg-blue-500/12 dark:text-white'
                                  : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50 dark:border-white/[0.1] dark:bg-[#09090B]/60 dark:text-zinc-200 dark:hover:bg-white/[0.04]'
                              }`}
                            >
                              <span className="font-mono-tabular font-bold text-blue-600 dark:text-blue-400">
                                {s.code}
                              </span>
                              <span className="max-w-[160px] truncate">{s.schoolName}</span>
                              <span
                                className={`text-xs ${
                                  s.active
                                    ? 'text-emerald-700 dark:text-emerald-400'
                                    : 'text-slate-400 dark:text-zinc-500'
                                }`}
                              >
                                {s.active ? 'Активна' : 'Закрыта'}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {!selectedSessionCode ? (
                    <EmptyState
                      title="Выберите сессию для наблюдения"
                      description="Создайте школьную сессию во вкладке «Сессии» или введите код выше — как только ученики начнут тест, их текущий этап и таймер появятся здесь."
                    />
                  ) : (
                    <div className="space-y-3">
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
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-600 dark:text-zinc-400 font-mono-tabular">
                            <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                              Пишут сейчас: {liveStats.active}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>Listening: {liveStats.listening}</span>
                            <span aria-hidden="true">·</span>
                            <span>Reading: {liveStats.reading}</span>
                            <span aria-hidden="true">·</span>
                            <span>Writing: {liveStats.writing}</span>
                            {liveStats.pause > 0 && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span>Пауза: {liveStats.pause}</span>
                              </>
                            )}
                            {liveStats.completed > 0 && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span>Завершили: {liveStats.completed}</span>
                              </>
                            )}
                          </div>
                        </div>

                        <AppButton
                          variant="secondary"
                          size="sm"
                          onClick={() => openSessionResults(selectedSessionCode)}
                          className="whitespace-nowrap shrink-0"
                        >
                          <Table2 className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" />
                          <span>К результатам кода</span>
                        </AppButton>
                      </div>

                      {loadingLive && liveParticipants.length === 0 ? (
                        <div className="rounded-xl border border-slate-200 dark:border-white/[0.1] p-8 text-center text-sm text-slate-500 dark:text-zinc-400">
                          Загружаем список участников по коду {selectedSessionCode}…
                        </div>
                      ) : liveParticipants.length === 0 ? (
                        <EmptyState
                          title={`По коду ${selectedSessionCode} сейчас никто не пишет`}
                          description="Как только ученики введут этот код и нажмут «Начать», они появятся в таблице с текущим разделом и оставшимся временем."
                        />
                      ) : (
                        <div className="space-y-3">
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                            <div className="relative flex-1 max-w-xs">
                              <Search className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                              <input
                                type="text"
                                value={liveQuery}
                                onChange={(e) => setLiveQuery(e.target.value)}
                                placeholder="Поиск ученика или группы…"
                                aria-label="Поиск участника по ФИО или группе"
                                className="w-full rounded-lg border border-slate-200 bg-white pl-8 pr-3 py-1.5 text-sm text-slate-950 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none dark:border-white/[0.12] dark:bg-[#0A0B0D] dark:text-white"
                              />
                            </div>
                            <div className="flex flex-wrap items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 p-1 dark:border-white/[0.1] dark:bg-[#0A0B0D]">
                              {(
                                [
                                  { id: 'all', label: `Все (${liveParticipants.length})` },
                                  { id: 'listening', label: 'Listening' },
                                  { id: 'reading', label: 'Reading' },
                                  { id: 'writing', label: 'Writing' },
                                  { id: 'completed', label: 'Завершили' },
                                ] as const
                              ).map((tab) => (
                                <button
                                  key={tab.id}
                                  type="button"
                                  onClick={() => setLiveStageFilter(tab.id)}
                                  className={`rounded-md px-2.5 py-1 text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                                    liveStageFilter === tab.id
                                      ? 'bg-white text-slate-950 shadow-xs dark:bg-white/[0.14] dark:text-white'
                                      : 'text-slate-600 hover:text-slate-950 dark:text-zinc-400 dark:hover:text-white'
                                  }`}
                                >
                                  {tab.label}
                                </button>
                              ))}
                            </div>
                          </div>

                          <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-white/[0.12]">
                          <table className="w-full border-collapse text-left text-sm">
                            <thead>
                              <tr className="border-b border-slate-200 bg-slate-50 text-slate-700 dark:border-white/[0.1] dark:bg-[#0A0B0D] dark:text-zinc-200">
                                <th className="px-3.5 py-2.5 font-semibold">Ученик / группа</th>
                                <th className="px-3.5 py-2.5 font-semibold whitespace-nowrap">Режим</th>
                                <th className="px-3.5 py-2.5 font-semibold whitespace-nowrap">
                                  Текущий раздел
                                </th>
                                <th className="px-3.5 py-2.5 font-semibold text-right whitespace-nowrap">
                                  Осталось
                                </th>
                                <th className="px-3.5 py-2.5 font-semibold whitespace-nowrap">
                                  Активность
                                </th>
                                <th className="px-3.5 py-2.5 font-semibold text-right whitespace-nowrap">
                                  Статус связи
                                </th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-200 dark:divide-white/[0.06]">
                              {filteredLiveParticipants.length === 0 ? (
                                <tr>
                                  <td
                                    colSpan={6}
                                    className="px-4 py-8 text-center text-sm text-slate-500 dark:text-zinc-400"
                                  >
                                    По фильтру ничего не найдено.
                                  </td>
                                </tr>
                              ) : filteredLiveParticipants.map((p) => {
                                const estimatedServerNow = nowTick + serverClockOffsetMs;
                                const ageMs = Math.max(0, estimatedServerNow - p.updatedAt);
                                const isCompleted = p.stage === 'completed';
                                const isStale = !isCompleted && ageMs > STALE_CONNECTION_MS;
                                const remainingMs =
                                  !isCompleted && p.sectionEndsAt !== null
                                    ? Math.max(0, p.sectionEndsAt - estimatedServerNow)
                                    : null;
                                const isLowTime = remainingMs !== null && remainingMs <= 5 * 60 * 1000;
                                const isCriticalTime = remainingMs !== null && remainingMs <= 60 * 1000;

                                return (
                                  <tr
                                    key={p.participantId}
                                    className="hover:bg-slate-50/70 dark:hover:bg-white/[0.03] align-middle"
                                  >
                                    <td className="px-3.5 py-2.5">
                                      <p className="font-semibold text-slate-950 dark:text-white">
                                        {p.studentName}
                                      </p>
                                      {p.studentGroup && (
                                        <p className="text-xs text-slate-600 dark:text-zinc-400">
                                          {p.studentGroup}
                                        </p>
                                      )}
                                    </td>

                                    <td className="px-3.5 py-2.5 text-xs text-slate-700 dark:text-zinc-300 whitespace-nowrap">
                                      {MODE_LABELS[p.mode]}
                                    </td>

                                    <td className="px-3.5 py-2.5 whitespace-nowrap">
                                      <div className="flex items-center gap-2">
                                        {p.stage === 'listening' && (
                                          <Headphones className="h-4 w-4 shrink-0 text-blue-600 dark:text-blue-400" />
                                        )}
                                        {p.stage === 'reading' && (
                                          <BookOpen className="h-4 w-4 shrink-0 text-indigo-600 dark:text-indigo-400" />
                                        )}
                                        {p.stage === 'writing' && (
                                          <PenTool className="h-4 w-4 shrink-0 text-violet-600 dark:text-violet-400" />
                                        )}
                                        {(p.stage === 'pause_reading' || p.stage === 'pause_writing') && (
                                          <PauseCircle className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
                                        )}
                                        {p.stage === 'completed' && (
                                          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                                        )}
                                        <div className="min-w-0">
                                          <p className="font-medium text-slate-950 dark:text-white">
                                            {LIVE_STAGE_LABELS[p.stage]}
                                          </p>
                                          {p.detail && (
                                            <p className="text-xs text-slate-500 dark:text-zinc-400">
                                              {p.detail}
                                            </p>
                                          )}
                                        </div>
                                      </div>
                                    </td>

                                    <td className="px-3.5 py-2.5 text-right font-mono-tabular whitespace-nowrap">
                                      {remainingMs !== null ? (
                                        <span
                                          className={`inline-flex items-center justify-end gap-1 font-semibold ${
                                            isCriticalTime
                                              ? 'text-red-600 dark:text-red-400'
                                              : isLowTime
                                                ? 'text-amber-700 dark:text-amber-300'
                                                : 'text-slate-950 dark:text-white'
                                          }`}
                                        >
                                          <Clock className="h-3.5 w-3.5 opacity-70" />
                                          <span>{formatCountdownMs(remainingMs)}</span>
                                        </span>
                                      ) : (
                                        <span className="text-xs text-slate-400 dark:text-zinc-500">—</span>
                                      )}
                                    </td>

                                    <td className="px-3.5 py-2.5 text-xs font-mono-tabular whitespace-nowrap">
                                      <span
                                        className={
                                          p.tabSwitches > 0 || p.pasteCount > 0
                                            ? 'text-amber-700 dark:text-amber-300 font-semibold'
                                            : 'text-slate-600 dark:text-zinc-400'
                                        }
                                      >
                                        Вкладки: {p.tabSwitches} · Вставки: {p.pasteCount}
                                      </span>
                                    </td>

                                    <td className="px-3.5 py-2.5 text-right text-xs whitespace-nowrap">
                                      {isCompleted ? (
                                        <span className="font-medium text-emerald-700 dark:text-emerald-400">
                                          Сдал(а) · {formatRelativeAgo(ageMs)}
                                        </span>
                                      ) : isStale ? (
                                        <span className="font-medium text-amber-700 dark:text-amber-300">
                                          Нет связи · {formatRelativeAgo(ageMs)}
                                        </span>
                                      ) : (
                                        <span className="font-medium text-emerald-700 dark:text-emerald-400">
                                          В сети · {formatRelativeAgo(ageMs)}
                                        </span>
                                      )}
                                    </td>
                                  </tr>
                                );
                              })}
                            </tbody>
                          </table>
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* TAB 3: SESSION HISTORY & STRICTLY-SCOPED RESULTS */}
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
                            disabled={filteredResults.length === 0}
                            onClick={() => downloadResultsCsv(filteredResults, selectedSessionCode)}
                            className="whitespace-nowrap shrink-0"
                          >
                            <Download className="h-4 w-4" />
                            <span>
                              {filteredResults.length !== results.length
                                ? `Скачать CSV (${filteredResults.length})`
                                : 'Скачать CSV (Excel)'}
                            </span>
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
                        <div className="space-y-3">
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                            <div className="relative flex-1 max-w-xs">
                              <Search className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                              <input
                                type="text"
                                value={resultsQuery}
                                onChange={(e) => setResultsQuery(e.target.value)}
                                placeholder="Поиск ученика или группы…"
                                aria-label="Поиск результата по ФИО или группе"
                                className="w-full rounded-lg border border-slate-200 bg-white pl-8 pr-3 py-1.5 text-sm text-slate-950 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none dark:border-white/[0.12] dark:bg-[#0A0B0D] dark:text-white"
                              />
                            </div>
                            <div className="flex flex-wrap items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 p-1 dark:border-white/[0.1] dark:bg-[#0A0B0D]">
                              {(
                                [
                                  { id: 'all', label: `Все (${results.length})` },
                                  { id: 'examination', label: 'Examination' },
                                  { id: 'mock-listening', label: 'Listening' },
                                  { id: 'mock-reading', label: 'Reading' },
                                  { id: 'mock-writing', label: 'Writing' },
                                ] as const
                              ).map((tab) => (
                                <button
                                  key={tab.id}
                                  type="button"
                                  onClick={() => setResultsModeFilter(tab.id)}
                                  className={`rounded-md px-2.5 py-1 text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                                    resultsModeFilter === tab.id
                                      ? 'bg-white text-slate-950 shadow-xs dark:bg-white/[0.14] dark:text-white'
                                      : 'text-slate-600 hover:text-slate-950 dark:text-zinc-400 dark:hover:text-white'
                                  }`}
                                >
                                  {tab.label}
                                </button>
                              ))}
                            </div>
                          </div>

                          <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-white/[0.12]">
                          <table className="w-full border-collapse text-left text-sm">
                            <thead>
                              <tr className="border-b border-slate-200 bg-slate-50 text-slate-700 dark:border-white/[0.1] dark:bg-[#0A0B0D] dark:text-zinc-200">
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
                              {filteredResults.length === 0 ? (
                                <tr>
                                  <td
                                    colSpan={8}
                                    className="px-4 py-8 text-center text-sm text-slate-500 dark:text-zinc-400"
                                  >
                                    По фильтру ничего не найдено.
                                  </td>
                                </tr>
                              ) : filteredResults.map((r) => (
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
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* TAB 4: IELTS LISTENING AUDIO STUDIO (30 MIN + 2 MIN SINGLE TRACK) */}
              {activeTab === 'audio' && (
                <div className="space-y-5">
                  <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 dark:border-white/[0.1] dark:bg-[#09090B] space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                        Генератор единой аудиодорожки IELTS Listening (30 мин + 2 мин перенос)
                      </h3>
                      {loadingAudioStatus && (
                        <span className="text-xs text-slate-500 dark:text-zinc-400">
                          Проверяем файлы…
                        </span>
                      )}
                    </div>
                    <p className="text-xs sm:text-sm text-slate-600 dark:text-zinc-400 leading-relaxed">
                      Собирает единый бесшовный MP3-трек (~32:00) с голосом экзаменатора,
                      таймированными паузами чтения/проверки, окном переноса ответов (2 минуты) и
                      живыми ловушками по всем 4 частям.
                    </p>
                  </div>

                  {audioActionError && (
                    <div
                      role="alert"
                      className="rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-800 dark:border-red-500/35 dark:bg-red-500/10 dark:text-red-300"
                    >
                      {audioActionError}
                    </div>
                  )}

                  {audioStatus?.job.error && (
                    <div
                      role="alert"
                      className="rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-800 dark:border-red-500/35 dark:bg-red-500/10 dark:text-red-300"
                    >
                      Ошибка сборки ({audioStatus.job.variantId}): {audioStatus.job.error}
                    </div>
                  )}

                  {audioStatus?.job.running && audioStatus.job.progress && (
                    <div className="rounded-xl border border-blue-200 bg-blue-50/70 p-4 dark:border-blue-500/30 dark:bg-blue-500/10 space-y-2.5">
                      <div className="flex items-center justify-between gap-2 text-sm font-medium text-blue-950 dark:text-blue-200">
                        <span>
                          {audioStatus.job.progress.batchTotal && audioStatus.job.progress.batchTotal > 1
                            ? `Пакет (${audioStatus.job.progress.batchIndex}/${audioStatus.job.progress.batchTotal}) · `
                            : ''}
                          Синтез варианта {audioStatus.job.progress.variantId.toUpperCase()}:{' '}
                          {audioStatus.job.progress.currentLabel}
                        </span>
                        <span className="font-mono-tabular text-xs">
                          {audioStatus.job.progress.completedSteps}/
                          {audioStatus.job.progress.totalSteps}
                        </span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-blue-200 dark:bg-white/10">
                        <div
                          className="h-full rounded-full bg-blue-600 transition-all duration-300"
                          style={{
                            width: `${Math.min(
                              100,
                              Math.round(
                                (audioStatus.job.progress.completedSteps /
                                  Math.max(1, audioStatus.job.progress.totalSteps)) *
                                  100,
                              ),
                            )}%`,
                          }}
                        />
                      </div>
                    </div>
                  )}

                  {(() => {
                    const variantIds: ListeningVariantId[] = ['v1', 'v2', 'v3', 'v4', 'v5', 'v6'];
                    const readyCount = variantIds.filter(
                      (id) => audioStatus?.tooling.existingFiles[id]?.exists,
                    ).length;
                    const missingCount = variantIds.length - readyCount;
                    const canRunInServer = Boolean(
                      audioStatus?.tooling.hasGeminiKey && audioStatus?.tooling.hasFfmpeg,
                    );

                    return (
                      <>
                        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 dark:border-white/[0.08] dark:bg-white/[0.03]">
                          <div className="text-xs sm:text-sm text-slate-700 dark:text-zinc-300">
                            Готово вариантов:{' '}
                            <span className="font-semibold font-mono-tabular text-slate-950 dark:text-white">
                              {readyCount} / {variantIds.length}
                            </span>
                            {missingCount === 0 && audioStatus && (
                              <span className="ml-2 text-emerald-700 dark:text-emerald-400">
                                — все дорожки готовы к моку
                              </span>
                            )}
                          </div>

                          {missingCount > 0 && (
                            <AppButton
                              type="button"
                              variant="primary"
                              size="sm"
                              disabled={Boolean(audioStatus?.job.running) || !canRunInServer}
                              onClick={() => void handleStartAudioGeneration('missing')}
                            >
                              {audioStatus?.job.running && audioStatus.job.batchMode
                                ? 'Собираем пакет…'
                                : `Сгенерировать все недостающие (${missingCount})`}
                            </AppButton>
                          )}
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          {variantIds.map((vid) => {
                            const meta = MOCK_LISTENING_VARIANTS_META.find((v) => v.id === vid);
                            const fileInfo = audioStatus?.tooling.existingFiles[vid];
                            const num = vid.replace('v', '');
                            const fileName = `mock-test-${num}.mp3`;
                            const publicUrl = `/mock/listening/${fileName}`;
                            const durationLabel =
                              fileInfo?.durationSec && fileInfo.durationSec > 0
                                ? formatCountdownMs(fileInfo.durationSec * 1000)
                                : '—';
                            const sizeMb =
                              fileInfo && fileInfo.sizeBytes > 0
                                ? `${(fileInfo.sizeBytes / (1024 * 1024)).toFixed(1)} МБ`
                                : 'нет файла';

                            return (
                              <div
                                key={vid}
                                className="rounded-xl border border-slate-200 bg-white p-4 dark:border-white/[0.1] dark:bg-[#111114] space-y-3"
                              >
                                <div className="flex items-start justify-between gap-3">
                                  <div>
                                    <div className="flex items-center gap-2">
                                      <span className="text-sm font-semibold text-slate-950 dark:text-white">
                                        {meta?.title ?? vid.toUpperCase()}
                                      </span>
                                      {fileInfo?.exists && (
                                        <span className="rounded-md bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300">
                                          Готов
                                        </span>
                                      )}
                                    </div>
                                    <p className="mt-0.5 text-xs text-slate-600 dark:text-zinc-400">
                                      {meta?.subtitle}
                                    </p>
                                  </div>
                                </div>

                                <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600 dark:text-zinc-300 font-mono-tabular border-t border-slate-100 dark:border-white/[0.06] pt-2.5">
                                  <span>Файл: {fileName}</span>
                                  <span>·</span>
                                  <span>Статус: {fileInfo?.exists ? 'Готов' : 'Отсутствует'}</span>
                                  <span>·</span>
                                  <span>Длительность: {durationLabel}</span>
                                  <span>·</span>
                                  <span>{sizeMb}</span>
                                </div>

                                {fileInfo?.exists && (
                                  <audio controls preload="none" src={publicUrl} className="w-full h-9" />
                                )}

                                <div className="flex flex-wrap items-center gap-2 pt-1">
                                  <AppButton
                                    type="button"
                                    variant={fileInfo?.exists ? 'secondary' : 'primary'}
                                    size="sm"
                                    disabled={Boolean(audioStatus?.job.running) || !canRunInServer}
                                    onClick={() => void handleStartAudioGeneration(vid)}
                                  >
                                    {audioStatus?.job.running && audioStatus.job.variantId === vid
                                      ? 'Генерируем…'
                                      : fileInfo?.exists
                                        ? 'Пересобрать (32 мин)'
                                        : 'Сгенерировать (32 мин)'}
                                  </AppButton>

                                  {fileInfo?.exists && (
                                    <a
                                      href={publicUrl}
                                      download={fileName}
                                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 hover:bg-slate-50 dark:border-white/[0.14] dark:bg-white/[0.04] dark:text-zinc-200 dark:hover:bg-white/[0.08]"
                                    >
                                      <Download className="h-3.5 w-3.5" />
                                      <span>Скачать MP3</span>
                                    </a>
                                  )}
                                </div>
                                {!canRunInServer && !loadingAudioStatus && (
                                  <p className="text-[11px] text-slate-500 dark:text-zinc-400">
                                    Прямая сборка на сервере недоступна в текущем окружении — используйте локальную сборку ниже.
                                  </p>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      </>
                    );
                  })()}

                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs text-slate-600 dark:border-white/[0.08] dark:bg-white/[0.02] dark:text-zinc-400 space-y-1.5">
                    <p className="font-semibold text-slate-800 dark:text-zinc-200">
                      Сборка статического MP3 для раздачи 200+ участникам
                    </p>
                    <p>
                      Выполните команду локально (требуется установленный <code className="font-mono">ffmpeg</code>) и сохраните готовые файлы в <code className="font-mono">public/mock/listening/</code>:
                    </p>
                    <pre className="overflow-x-auto rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono text-[11px] text-slate-900 dark:border-white/[0.1] dark:bg-[#09090B] dark:text-zinc-200">
                      npm run generate:listening -- --variant=all
                    </pre>
                  </div>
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
