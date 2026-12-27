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
  Eye,
  Headphones,
  History,
  KeyRound,
  Lock,
  LockOpen,
  LogOut,
  MessageSquare,
  Mic,
  PauseCircle,
  PenTool,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  Star,
  Table2,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import {
  attachTeacherSession,
  clearDeveloperEvents,
  createTeacherSession,
  deleteTeacherResult,
  deleteTeacherSession,
  deleteTeacherSessionResults,
  downloadResultsCsv,
  fetchDeveloperAnswers,
  fetchDeveloperOverview,
  fetchTeacherAuthStatus,
  fetchTeacherLiveProgress,
  fetchTeacherResults,
  fetchTeacherSessions,
  loginTeacherAdmin,
  toggleTeacherSession,
  type ArchivedSessionSummary,
  type AuthRole,
  type DeveloperAnswersResponse,
  type FeedbackRecord,
  type LiveStudentProgress,
  type LiveTestStage,
  type SchoolResultRecord,
  type SchoolSessionView,
  type SiteActivityCategory,
  type SiteActivityEvent,
  type StorageStatus,
} from '../lib/schoolClient';
import { formatBandValue } from '../lib/progress';
import { AppButton, EmptyState } from './ui/DesignSystem';

export type LaunchSectionTarget =
  | 'examination'
  | 'listening'
  | 'reading'
  | 'writing'
  | 'speaking';

interface TeacherSessionsModalProps {
  isOpen: boolean;
  onClose: () => void;
  adminToken: string | null;
  adminRole: AuthRole | null;
  onAuthChange: (token: string | null, role: AuthRole | null) => void;
  onLaunchSection?: (target: LaunchSectionTarget) => void;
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

const ACTIVITY_CATEGORY_LABELS: Record<SiteActivityCategory, string> = {
  test_start: 'Старт / этап',
  result_submitted: 'Результат',
  writing_evaluated: 'Оценка эссе',
  feedback_submitted: 'Отзыв',
  session_action: 'Сессия',
};

const ACTIVITY_CATEGORY_BADGES: Record<SiteActivityCategory, string> = {
  test_start: 'border-blue-300 bg-blue-50 text-blue-800 dark:border-blue-500/35 dark:bg-blue-500/15 dark:text-blue-200',
  result_submitted: 'border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-500/35 dark:bg-emerald-500/15 dark:text-emerald-200',
  writing_evaluated: 'border-violet-300 bg-violet-50 text-violet-800 dark:border-violet-500/35 dark:bg-violet-500/15 dark:text-violet-200',
  feedback_submitted: 'border-amber-300 bg-amber-50 text-amber-800 dark:border-amber-500/35 dark:bg-amber-500/15 dark:text-amber-200',
  session_action: 'border-slate-300 bg-slate-100 text-slate-800 dark:border-white/[0.14] dark:bg-white/[0.06] dark:text-zinc-200',
};

const LIVE_POLL_INTERVAL_MS = 15_000;
const STALE_CONNECTION_MS = 2.5 * 60 * 1000;

export function TeacherSessionsModal({
  isOpen,
  onClose,
  adminToken,
  adminRole,
  onAuthChange,
  onLaunchSection,
}: TeacherSessionsModalProps) {
  const isDeveloper = adminRole === 'developer';

  const [authStatus, setAuthStatus] = useState<{
    pinConfigured: boolean;
    developerConfigured?: boolean;
    devMode: boolean;
    storageStatus: StorageStatus;
  } | null>(null);
  const [loginMode, setLoginMode] = useState<'teacher' | 'developer'>('teacher');
  const [pinInput, setPinInput] = useState('');
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  // Cross-device attach session form (teacher mode)
  const [attachCode, setAttachCode] = useState('');
  const [attachSecret, setAttachSecret] = useState('');
  const [attaching, setAttaching] = useState(false);
  const [attachSuccess, setAttachSuccess] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<'sessions' | 'live' | 'history'>('sessions');
  const [devTab, setDevTab] = useState<
    'events' | 'live' | 'results' | 'sessions' | 'feedbacks' | 'answers'
  >('events');
  const [sessions, setSessions] = useState<SchoolSessionView[]>([]);
  const [archivedSessions, setArchivedSessions] = useState<ArchivedSessionSummary[]>([]);
  const [results, setResults] = useState<SchoolResultRecord[]>([]);
  const [liveParticipants, setLiveParticipants] = useState<LiveStudentProgress[]>([]);
  const [siteEvents, setSiteEvents] = useState<SiteActivityEvent[]>([]);
  const [feedbacks, setFeedbacks] = useState<FeedbackRecord[]>([]);
  const [devAnswers, setDevAnswers] = useState<DeveloperAnswersResponse | null>(null);
  const [loadingDevAnswers, setLoadingDevAnswers] = useState(false);
  const [answersSection, setAnswersSection] = useState<'listening' | 'reading'>('listening');
  const [selectedListeningVariantId, setSelectedListeningVariantId] = useState('v1');
  const [selectedReadingVariantId, setSelectedReadingVariantId] = useState('v1');
  const [eventsCategoryFilter, setEventsCategoryFilter] = useState<'all' | SiteActivityCategory>('all');
  const [eventsQuery, setEventsQuery] = useState('');
  const [devResultsCodeFilter, setDevResultsCodeFilter] = useState<string>('ALL');

  const [serverClockOffsetMs, setServerClockOffsetMs] = useState(0);
  const [nowTick, setNowTick] = useState(() => Date.now());
  const [storageStatus, setStorageStatus] = useState<StorageStatus | null>(null);
  const [loadingSessions, setLoadingSessions] = useState(false);
  const [loadingResults, setLoadingResults] = useState(false);
  const [loadingLive, setLoadingLive] = useState(false);
  const [dataError, setDataError] = useState<string | null>(null);

  // Create session form
  const [schoolName, setSchoolName] = useState('');
  const [codeDraft, setCodeDraft] = useState(() => generateClientCode());
  const [maxEvalInput, setMaxEvalInput] = useState('');
  const [variantLockDraft, setVariantLockDraft] = useState<string>('random');
  const [expiresMinutesDraft, setExpiresMinutesDraft] = useState<string>('');
  const [disableWritingAiDraft, setDisableWritingAiDraft] = useState(false);
  const [blockRepeatDraft, setBlockRepeatDraft] = useState(false);
  const [creating, setCreating] = useState(false);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [viewingEssayRecord, setViewingEssayRecord] = useState<SchoolResultRecord | null>(null);

  // Selected session code for strictly-scoped Results & History view (teacher mode)
  const [selectedSessionCode, setSelectedSessionCode] = useState<string>('');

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

  // 0-token Class Item Analysis: Top-5 hardest questions + Band distribution for selected session
  const classAnalytics = useMemo(() => {
    const lCounts = new Map<string, { label: string; wrong: number; total: number }>();
    const rCounts = new Map<string, { label: string; wrong: number; total: number }>();
    const lTotalByVar = new Map<string, number>();
    const rTotalByVar = new Map<string, number>();
    const bandBuckets = { low: 0, mid: 0, good: 0, high: 0 };

    for (const r of results) {
      const b = r.bands.overall;
      if (b > 0) {
        if (b < 5.5) bandBuckets.low += 1;
        else if (b < 7.0) bandBuckets.mid += 1;
        else if (b < 8.0) bandBuckets.good += 1;
        else bandBuckets.high += 1;
      }
      const wq = r.wrongQuestions;
      if (wq?.listeningWrong && wq.listeningWrong.length > 0) {
        const vid = wq.listeningVariantId || 'mock';
        lTotalByVar.set(vid, (lTotalByVar.get(vid) ?? 0) + 1);
        for (const n of wq.listeningWrong) {
          const k = `L:${vid}:${n}`;
          const prev = lCounts.get(k) ?? { label: `Listening (${vid}) · Q${n}`, wrong: 0, total: 0 };
          prev.wrong += 1;
          lCounts.set(k, prev);
        }
      }
      if (wq?.readingWrong && wq.readingWrong.length > 0) {
        const vid = wq.readingVariantId || 'mock';
        rTotalByVar.set(vid, (rTotalByVar.get(vid) ?? 0) + 1);
        for (const n of wq.readingWrong) {
          const k = `R:${vid}:${n}`;
          const prev = rCounts.get(k) ?? { label: `Reading (${vid}) · Q${n}`, wrong: 0, total: 0 };
          prev.wrong += 1;
          rCounts.set(k, prev);
        }
      }
    }

    const hardest: { label: string; wrong: number; total: number }[] = [];
    for (const [k, item] of lCounts.entries()) {
      const vid = k.split(':')[1] || 'mock';
      hardest.push({ ...item, total: Math.max(item.wrong, lTotalByVar.get(vid) ?? item.wrong) });
    }
    for (const [k, item] of rCounts.entries()) {
      const vid = k.split(':')[1] || 'mock';
      hardest.push({ ...item, total: Math.max(item.wrong, rTotalByVar.get(vid) ?? item.wrong) });
    }
    hardest.sort((a, b) => b.wrong - a.wrong);

    return {
      topHardest: hardest.slice(0, 6),
      bandBuckets,
      essaysCount: results.filter((r) => Boolean(r.essays?.task1 || r.essays?.task2)).length,
    };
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
        p.studentGroup.toLowerCase().includes(q) ||
        p.sessionCode.toLowerCase().includes(q)
      );
    });
  }, [liveParticipants, liveQuery, liveStageFilter]);

  const devSessionCodes = useMemo(() => {
    const set = new Set<string>();
    for (const r of results) {
      set.add(r.sessionCode || 'БЕЗ КОДА');
    }
    return Array.from(set).sort((a, b) => {
      if (a === 'БЕЗ КОДА') return 1;
      if (b === 'БЕЗ КОДА') return -1;
      return a.localeCompare(b);
    });
  }, [results]);

  const filteredResults = useMemo(() => {
    const q = resultsQuery.trim().toLowerCase();
    return results.filter((r) => {
      if (isDeveloper && devResultsCodeFilter !== 'ALL' && r.sessionCode !== devResultsCodeFilter) {
        return false;
      }
      if (resultsModeFilter !== 'all' && r.mode !== resultsModeFilter) return false;
      if (!q) return true;
      return (
        r.studentName.toLowerCase().includes(q) ||
        r.studentGroup.toLowerCase().includes(q) ||
        r.sessionCode.toLowerCase().includes(q)
      );
    });
  }, [results, resultsQuery, resultsModeFilter, isDeveloper, devResultsCodeFilter]);

  const filteredSiteEvents = useMemo(() => {
    const q = eventsQuery.trim().toLowerCase();
    return siteEvents.filter((ev) => {
      if (eventsCategoryFilter !== 'all' && ev.category !== eventsCategoryFilter) return false;
      if (!q) return true;
      return (
        ev.actor.toLowerCase().includes(q) ||
        ev.action.toLowerCase().includes(q) ||
        ev.detail.toLowerCase().includes(q) ||
        (ev.sessionCode ?? '').toLowerCase().includes(q)
      );
    });
  }, [siteEvents, eventsCategoryFilter, eventsQuery]);

  const loadAuthStatus = useCallback(async () => {
    try {
      const status = await fetchTeacherAuthStatus();
      setAuthStatus(status);
      setStorageStatus(status.storageStatus);
    } catch {
      // ignore initial status error
    }
  }, []);

  const isAuthExpiredMessage = (message: string) =>
    message.includes('PIN') ||
    message.includes('истекла') ||
    message.includes('разработчика') ||
    message.includes('Требуется вход');

  const loadDeveloperOverview = useCallback(
    async (token: string, silent = false) => {
      if (!silent) setLoadingSessions(true);
      if (!silent) setDataError(null);
      try {
        const overview = await fetchDeveloperOverview(token);
        setSessions(overview.sessions);
        setArchivedSessions(overview.archivedSessions ?? []);
        setResults(overview.allResults ?? []);
        setLiveParticipants(overview.liveParticipants ?? []);
        setSiteEvents(overview.events ?? []);
        setFeedbacks(overview.feedbacks ?? []);
        setServerClockOffsetMs(overview.serverNow - Date.now());
        setStorageStatus(overview.storageStatus);
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Не удалось загрузить портал разработчика.';
        if (isAuthExpiredMessage(message)) {
          onAuthChange(null, null);
        }
        if (!silent) setDataError(message);
      } finally {
        if (!silent) setLoadingSessions(false);
      }
    },
    [onAuthChange],
  );

  const loadDeveloperAnswerBank = useCallback(
    async (token: string) => {
      setLoadingDevAnswers(true);
      try {
        const answers = await fetchDeveloperAnswers(token);
        setDevAnswers(answers);
        if (answers.listening.length > 0 && !answers.listening.some((v) => v.id === selectedListeningVariantId)) {
          setSelectedListeningVariantId(answers.listening[0].id);
        }
        if (answers.reading.length > 0 && !answers.reading.some((v) => v.id === selectedReadingVariantId)) {
          setSelectedReadingVariantId(answers.reading[0].id);
        }
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Не удалось загрузить ключи ответов.';
        if (isAuthExpiredMessage(message)) {
          onAuthChange(null, null);
        }
        setDataError(message);
      } finally {
        setLoadingDevAnswers(false);
      }
    },
    [onAuthChange, selectedListeningVariantId, selectedReadingVariantId],
  );

  const loadSessionsList = useCallback(
    async (token: string) => {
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
        if (isAuthExpiredMessage(message)) {
          onAuthChange(null, null);
        }
        setDataError(message);
        return null;
      } finally {
        setLoadingSessions(false);
      }
    },
    [onAuthChange],
  );

  const loadSessionResults = useCallback(
    async (token: string, code: string) => {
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
        if (isAuthExpiredMessage(message)) {
          onAuthChange(null, null);
        }
        setDataError(message);
      } finally {
        setLoadingResults(false);
      }
    },
    [onAuthChange],
  );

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
        if (isAuthExpiredMessage(message)) {
          onAuthChange(null, null);
        }
        if (!silent) setDataError(message);
      } finally {
        if (!silent) setLoadingLive(false);
      }
    },
    [onAuthChange],
  );

  useEffect(() => {
    if (!isOpen) return;
    void loadAuthStatus();
  }, [isOpen, loadAuthStatus]);

  useEffect(() => {
    if (!isOpen || !adminToken) return;
    if (isDeveloper) {
      void loadDeveloperOverview(adminToken);
    } else {
      void loadSessionsList(adminToken);
    }
  }, [isOpen, adminToken, isDeveloper, loadDeveloperOverview, loadSessionsList]);

  useEffect(() => {
    if (!isOpen || !adminToken || !isDeveloper || devTab !== 'answers' || devAnswers) return;
    void loadDeveloperAnswerBank(adminToken);
  }, [isOpen, adminToken, isDeveloper, devTab, devAnswers, loadDeveloperAnswerBank]);

  // Poll all live progress in developer mode on Live / Events tabs
  useEffect(() => {
    if (!isOpen || !adminToken || !isDeveloper) return;
    if (devTab !== 'live' && devTab !== 'events') return;
    const intervalId = window.setInterval(() => {
      if (document.visibilityState !== 'hidden') {
        void loadDeveloperOverview(adminToken, true);
      }
    }, LIVE_POLL_INTERVAL_MS);
    return () => window.clearInterval(intervalId);
  }, [isOpen, adminToken, isDeveloper, devTab, loadDeveloperOverview]);

  // Auto-select the latest session in History or Live if nothing is selected yet (Teacher mode)
  useEffect(() => {
    if (isDeveloper) return;
    if (activeTab !== 'history' && activeTab !== 'live') return;
    if (!selectedSessionCode) {
      if (activeTab === 'live' && sortedSessions.length > 0) {
        setSelectedSessionCode(sortedSessions[0].code);
      } else if (historyItems.length > 0) {
        setSelectedSessionCode(historyItems[0].code);
      }
    }
  }, [isDeveloper, activeTab, selectedSessionCode, sortedSessions, historyItems]);

  // Load strictly scoped results whenever selectedSessionCode changes on History tab (Teacher mode)
  useEffect(() => {
    if (isDeveloper || !isOpen || !adminToken || activeTab !== 'history') return;
    if (!selectedSessionCode) {
      setResults([]);
      return;
    }
    void loadSessionResults(adminToken, selectedSessionCode);
  }, [isDeveloper, isOpen, adminToken, activeTab, selectedSessionCode, loadSessionResults]);

  // Poll live progress every 15s ONLY while on Live tab & browser tab is visible (Teacher mode)
  useEffect(() => {
    if (isDeveloper || !isOpen || !adminToken || activeTab !== 'live') return;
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
  }, [isDeveloper, isOpen, adminToken, activeTab, selectedSessionCode, loadLiveProgress]);

  // Local 1-second tick for smooth countdown timers with zero extra server requests
  useEffect(() => {
    if (!isOpen || !adminToken || liveParticipants.length === 0) return;
    if (isDeveloper ? devTab !== 'live' : activeTab !== 'live') return;
    setNowTick(Date.now());
    const id = window.setInterval(() => setNowTick(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [isOpen, adminToken, isDeveloper, devTab, activeTab, liveParticipants.length]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (viewingEssayRecord) {
          setViewingEssayRecord(null);
          return;
        }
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
  }, [isOpen, onClose, pendingAction, confirmBusy, viewingEssayRecord]);

  if (!isOpen) return null;

  const handleLogin = async (e?: React.FormEvent) => {
    e?.preventDefault();
    setAuthLoading(true);
    setAuthError(null);
    try {
      const res = await loginTeacherAdmin(pinInput, loginMode);
      onAuthChange(res.token, res.role);
      setStorageStatus(res.storageStatus);
      setPinInput('');
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Ошибка входа.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleLogout = () => {
    onAuthChange(null, null);
    setSessions([]);
    setArchivedSessions([]);
    setResults([]);
    setLiveParticipants([]);
    setSiteEvents([]);
    setFeedbacks([]);
    setDevAnswers(null);
    setSelectedSessionCode('');
    setAttachCode('');
    setAttachSecret('');
    setAttachSuccess(null);
    setPendingAction(null);
    setDataError(null);
  };

  const handleRefreshAll = async () => {
    if (!adminToken) return;
    if (isDeveloper) {
      await loadDeveloperOverview(adminToken);
      if (devTab === 'answers') {
        await loadDeveloperAnswerBank(adminToken);
      }
      return;
    }
    await loadSessionsList(adminToken);
    if (selectedSessionCode) {
      if (activeTab === 'live') {
        await loadLiveProgress(adminToken, selectedSessionCode, false);
      } else {
        await loadSessionResults(adminToken, selectedSessionCode);
      }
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
    const fixedVariant =
      /^[1-6]$/.test(variantLockDraft)
        ? {
            listening: `v${variantLockDraft}`,
            reading: `v${variantLockDraft}`,
            writing: `w${variantLockDraft}`,
          }
        : undefined;
    const expiresInMinutes = expiresMinutesDraft ? Number(expiresMinutesDraft) : null;
    try {
      const created = await createTeacherSession(adminToken, {
        schoolName: trimmedName,
        code: codeDraft.trim(),
        maxEvaluations: parsedMax,
        restrictEvaluate: true,
        disableWritingAi: disableWritingAiDraft,
        blockRepeat: blockRepeatDraft,
        fixedVariant,
        expiresInMinutes:
          expiresInMinutes && Number.isFinite(expiresInMinutes) && expiresInMinutes > 0
            ? expiresInMinutes
            : null,
      });
      setSchoolName('');
      setCodeDraft(generateClientCode());
      setMaxEvalInput('');
      setVariantLockDraft('random');
      setExpiresMinutesDraft('');
      setDisableWritingAiDraft(false);
      setBlockRepeatDraft(false);
      setSelectedSessionCode(created.session.code);
      await loadSessionsList(adminToken);
      if (isDeveloper) await loadDeveloperOverview(adminToken, true);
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
      if (isDeveloper) await loadDeveloperOverview(adminToken);
      else await loadSessionsList(adminToken);
    } catch (err) {
      setDataError(err instanceof Error ? err.message : 'Ошибка открытия сессии.');
    }
  };

  const handleClearDeveloperEvents = async () => {
    if (!adminToken || !isDeveloper) return;
    try {
      await clearDeveloperEvents(adminToken);
      setSiteEvents([]);
    } catch (err) {
      setDataError(err instanceof Error ? err.message : 'Не удалось очистить журнал.');
    }
  };

  const handleAttachSession = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adminToken) return;
    const cleanCode = attachCode.trim().toUpperCase();
    const cleanSecret = attachSecret.trim().toUpperCase();
    if (!cleanCode || !cleanSecret) {
      setDataError('Введите код сессии (например, SCH-4821) и личный ключ доступа (KEY-...).');
      return;
    }
    setAttaching(true);
    setDataError(null);
    setAttachSuccess(null);
    try {
      const res = await attachTeacherSession(adminToken, cleanCode, cleanSecret);
      setAttachCode('');
      setAttachSecret('');
      setSelectedSessionCode(res.session.code);
      setAttachSuccess(`Сессия ${res.session.code} (${res.session.schoolName}) привязана к этому устройству.`);
      await loadSessionsList(adminToken);
    } catch (err) {
      setDataError(err instanceof Error ? err.message : 'Не удалось привязать сессию.');
    } finally {
      setAttaching(false);
    }
  };

  const openSessionResults = (code: string) => {
    if (isDeveloper) {
      setDevResultsCodeFilter(code);
      setDevTab('results');
      return;
    }
    setSelectedSessionCode(code);
    setActiveTab('history');
  };

  const openSessionLive = (code: string) => {
    if (isDeveloper) {
      setLiveQuery(code);
      setDevTab('live');
      return;
    }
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
        if (isDeveloper) await loadDeveloperOverview(adminToken);
        else await loadSessionsList(adminToken);
      } else if (pendingAction.type === 'delete-session') {
        const targetCode = pendingAction.session.code;
        await deleteTeacherSession(adminToken, targetCode, alsoDeleteSessionResults);
        if (isDeveloper) {
          await loadDeveloperOverview(adminToken);
        } else {
          await loadSessionsList(adminToken);
          if (selectedSessionCode === targetCode) {
            setResults([]);
            setSelectedSessionCode('');
          }
        }
      } else if (pendingAction.type === 'delete-result') {
        await deleteTeacherResult(
          adminToken,
          pendingAction.result.id,
          pendingAction.result.sessionCode,
        );
        if (isDeveloper) {
          await loadDeveloperOverview(adminToken);
        } else {
          await Promise.all([
            loadSessionsList(adminToken),
            selectedSessionCode ? loadSessionResults(adminToken, selectedSessionCode) : Promise.resolve(),
          ]);
        }
      } else if (pendingAction.type === 'delete-session-results') {
        await deleteTeacherSessionResults(adminToken, pendingAction.code);
        if (isDeveloper) {
          await loadDeveloperOverview(adminToken);
        } else {
          await loadSessionsList(adminToken);
          if (selectedSessionCode === pendingAction.code) {
            setResults([]);
          }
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

  const isRefreshing = loadingSessions || loadingResults || loadingLive || loadingDevAnswers;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Кабинет преподавателя"
      onClick={() => {
        if (!pendingAction) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-md p-3 sm:p-6 overflow-y-auto"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="studio-panel w-full max-w-5xl rounded-[4px] border border-[#17181B]/12 bg-white text-[#17181B] dark:border-[#ECEEEF]/10 dark:bg-[#1D1F23] dark:text-[#ECEEEF] overflow-hidden my-auto max-h-[92vh] flex flex-col"
      >
        {/* Modal Header — clearly separates Account Logout vs Closing the Modal */}
        <div className="flex items-center justify-between gap-3 border-b border-[#17181B]/10 dark:border-[#ECEEEF]/[0.08] px-6 py-4">
          <div className="flex items-center gap-3 min-w-0">
            <span
              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-[3px] border ${
                isDeveloper
                  ? 'border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-400'
                  : 'border-[#17181B]/12 bg-[#F2F3F5] text-[#17181B] dark:border-[#ECEEEF]/12 dark:bg-[#141518] dark:text-[#ECEEEF]'
              }`}
            >
              {isDeveloper ? <ShieldCheck className="h-4 w-4" /> : <Users className="h-4 w-4" />}
            </span>
            <div className="min-w-0">
              <h2 className="font-display text-sm sm:text-base font-extrabold uppercase tracking-[0.12em] truncate">
                {isDeveloper ? 'Портал разработчика' : 'Кабинет преподавателя'}
              </h2>
              <p className="text-xs text-[#5C606A] dark:text-[#989CA6] truncate">
                {isDeveloper
                  ? 'Полный доступ ко всем сессиям, действиям, ответам Reading & Listening и перематываемому аудио'
                  : 'Коды классов, история сессий и выгрузка результатов в Excel'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {adminToken && (
              <>
                <button
                  type="button"
                  onClick={handleLogout}
                  title="Выйти из кабинета (потребуется снова ввести ключ)"
                  className="apple-press font-display inline-flex items-center gap-1.5 rounded-[3px] border border-[#17181B]/18 bg-transparent px-3.5 py-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#17181B] hover:border-[#17181B] hover:bg-[#17181B]/[0.05] dark:border-[#ECEEEF]/16 dark:text-[#ECEEEF] dark:hover:border-[#ECEEEF]/50 dark:hover:bg-[#ECEEEF]/[0.06] whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <LogOut className="h-3.5 w-3.5 shrink-0" />
                  <span className="hidden sm:inline">Выйти</span>
                  <span className="sm:hidden">Выйти</span>
                </button>
                <span
                  aria-hidden="true"
                  className="h-5 w-px bg-[#17181B]/10 dark:bg-[#ECEEEF]/10"
                />
              </>
            )}

            <button
              type="button"
              onClick={onClose}
              aria-label="Свернуть окно кабинета"
              title="Свернуть окно (вход сохранится)"
              className="apple-press font-display inline-flex items-center gap-1.5 rounded-[3px] border border-[#17181B]/18 bg-transparent px-3.5 py-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#17181B] hover:border-[#17181B] dark:border-[#ECEEEF]/16 dark:text-[#ECEEEF] dark:hover:border-[#ECEEEF]/50 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <X className="h-3.5 w-3.5 shrink-0" />
              <span className="hidden md:inline">Закрыть</span>
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-5">
          {/* Storage Warning Banner */}
          {storageStatus && !storageStatus.persistent && storageStatus.warning && (
            <div className="border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-950 dark:border-amber-500/40 dark:bg-amber-500/10 dark:text-amber-200 flex items-start gap-2.5">
              <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
              <p className="leading-relaxed">{storageStatus.warning}</p>
            </div>
          )}

          {/* Auth Screen */}
          {!adminToken ? (
            <form onSubmit={(e) => void handleLogin(e)} className="mx-auto max-w-md py-8 space-y-6">
              {/* Role Switcher: Teacher vs Developer */}
              <div
                role="tablist"
                aria-label="Выбор роли входа"
                className="grid grid-cols-2 gap-1 rounded-[3px] border border-[#17181B]/12 bg-[#F2F3F5] p-1 dark:border-[#ECEEEF]/10 dark:bg-[#141518]"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={loginMode === 'teacher'}
                  onClick={() => {
                    setLoginMode('teacher');
                    setPinInput('');
                    setAuthError(null);
                  }}
                  className={`font-display rounded-[2px] py-2 text-[11px] font-semibold uppercase tracking-[0.16em] transition-colors cursor-pointer ${
                    loginMode === 'teacher'
                      ? 'bg-[#17181B] text-[#F2F3F5] dark:bg-[#ECEEEF] dark:text-[#141518]'
                      : 'text-[#5C606A] hover:text-[#17181B] dark:text-[#8E929C] dark:hover:text-[#ECEEEF]'
                  }`}
                >
                  Учитель
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={loginMode === 'developer'}
                  onClick={() => {
                    setLoginMode('developer');
                    setPinInput('');
                    setAuthError(null);
                  }}
                  className={`font-display rounded-[2px] py-2 text-[11px] font-semibold uppercase tracking-[0.16em] transition-colors cursor-pointer ${
                    loginMode === 'developer'
                      ? 'bg-[#17181B] text-[#F2F3F5] dark:bg-[#ECEEEF] dark:text-[#141518]'
                      : 'text-[#5C606A] hover:text-[#17181B] dark:text-[#8E929C] dark:hover:text-[#ECEEEF]'
                  }`}
                >
                  Разработчик
                </button>
              </div>

              <div className="flex items-center gap-2.5 text-[#17181B] dark:text-[#ECEEEF]">
                {loginMode === 'developer' ? (
                  <ShieldCheck className="h-4 w-4" strokeWidth={1.6} />
                ) : (
                  <Lock className="h-4 w-4" strokeWidth={1.6} />
                )}
                <h3 className="font-display text-lg font-extrabold uppercase tracking-[0.14em]">
                  {loginMode === 'developer' ? 'Вход для разработчика' : 'Вход для учителя'}
                </h3>
              </div>

              {loginMode === 'developer' ? (
                authStatus && authStatus.developerConfigured === false ? (
                  <div className="rounded-[3px] border border-amber-500/35 bg-amber-500/[0.08] px-4 py-3 text-xs sm:text-sm text-amber-900 dark:text-amber-200 space-y-1">
                    <p className="font-semibold">Ключ разработчика не настроен</p>
                    <p className="leading-relaxed">
                      Добавьте переменную <code className="font-mono text-xs">DEVELOPER_SECRET_KEY</code> в настройках Vercel (Settings → Environment Variables).
                    </p>
                  </div>
                ) : (
                  <p className="text-sm text-[#5C606A] dark:text-[#989CA6] leading-relaxed">
                    Отдельный секретный ключ владельца платформы: полный доступ ко всем сессиям, результатам, ключам ответов и журналу действий.
                  </p>
                )
              ) : (
                <p className="text-sm text-[#5C606A] dark:text-[#989CA6] leading-relaxed">
                  Введите код доступа учителя, чтобы создавать свои школьные сессии, наблюдать за классом онлайн и просматривать результаты только своих сессий.
                </p>
              )}

              <div>
                <label
                  htmlFor="teacher-pin-input"
                  className="block font-display text-[10px] font-semibold uppercase tracking-[0.18em] text-[#828691] dark:text-[#8E929C] mb-1"
                >
                  {loginMode === 'developer' ? 'Секретный ключ разработчика' : 'Код доступа учителя'}
                </label>
                <div className="relative">
                  <KeyRound className="pointer-events-none absolute left-0 top-1/2 -translate-y-1/2 h-4 w-4 text-[#828691] dark:text-[#656973]" />
                  <input
                    id="teacher-pin-input"
                    type="password"
                    value={pinInput}
                    onChange={(e) => setPinInput(e.target.value)}
                    placeholder={
                      loginMode === 'developer'
                        ? 'Введите ключ разработчика…'
                        : 'Введите код учителя…'
                    }
                    autoFocus
                    className="studio-underline-input w-full pl-7 py-2.5 text-base text-[#17181B] placeholder:text-[#828691] dark:text-[#ECEEEF] dark:placeholder:text-[#656973]"
                  />
                </div>
              </div>

              {authError && (
                <p className="text-xs font-medium text-rose-500 dark:text-rose-400" role="alert">
                  {authError}
                </p>
              )}

              <AppButton type="submit" variant="primary" size="lg" disabled={authLoading} className="w-full">
                {authLoading
                  ? 'Проверяем…'
                  : loginMode === 'developer'
                    ? 'Войти как разработчик'
                    : 'Войти как учитель'}
              </AppButton>
            </form>
          ) : isDeveloper ? (
            <div className="space-y-5">
              {/* Developer Greeting Banner + Quick Portals */}
              <div className="rounded-2xl border border-amber-400/50 bg-gradient-to-br from-amber-50 via-white to-blue-50/50 p-4 sm:p-5 dark:border-amber-500/35 dark:from-amber-500/[0.12] dark:via-[#1D1F23] dark:to-blue-500/[0.08] space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                  <div className="space-y-1">
                    <div className="inline-flex items-center gap-2">
                      <ShieldCheck className="h-5 w-5 text-amber-600 dark:text-amber-400" />
                      <h3 className="font-display text-lg sm:text-xl font-bold text-slate-950 dark:text-white">
                        Добро пожаловать, разработчик
                      </h3>
                    </div>
                    <p className="text-xs sm:text-sm text-slate-700 dark:text-zinc-300">
                      Открыты все сессии, все результаты (включая без кода), действия на сайте, ключи Reading & Listening и перемотка аудио.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <span className="rounded-lg border border-slate-200 bg-white/80 px-2.5 py-1 font-mono-tabular text-xs text-slate-700 dark:border-white/[0.12] dark:bg-black/30 dark:text-zinc-200">
                      Хранилище: {storageStatus?.mode === 'external-kv' ? 'Cloud KV' : storageStatus?.mode ?? '—'}
                    </span>
                    <AppButton
                      variant="secondary"
                      size="sm"
                      onClick={() => void handleRefreshAll()}
                      disabled={isRefreshing}
                    >
                      <RefreshCw className={`h-4 w-4 ${isRefreshing ? 'animate-spin' : ''}`} />
                      <span>Обновить</span>
                    </AppButton>
                  </div>
                </div>

                {/* Quick Launch Portals */}
                {onLaunchSection && (
                  <div className="space-y-2">
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-zinc-400">
                      Быстрый переход в модули (с правами разработчика)
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {(
                        [
                          { id: 'examination', label: 'Examination', icon: ShieldCheck },
                          { id: 'listening', label: 'Listening (+ перемотка и ответы)', icon: Headphones },
                          { id: 'reading', label: 'Reading (+ ответы)', icon: BookOpen },
                          { id: 'writing', label: 'Writing', icon: PenTool },
                          { id: 'speaking', label: 'Speaking', icon: Mic },
                        ] as const
                      ).map((portal) => {
                        const Icon = portal.icon;
                        return (
                          <button
                            key={portal.id}
                            type="button"
                            onClick={() => onLaunchSection(portal.id)}
                            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300/80 bg-white px-3 py-1.5 text-xs sm:text-sm font-medium text-slate-900 hover:border-blue-500 hover:bg-blue-50 dark:border-white/[0.14] dark:bg-[#141518]/80 dark:text-zinc-100 dark:hover:border-blue-400 dark:hover:bg-blue-500/15 transition-colors cursor-pointer"
                          >
                            <Icon className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" />
                            <span>{portal.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>

              {/* Developer Portal Tabs */}
              <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-100 p-1 dark:border-white/[0.12] dark:bg-[#141518]">
                {(
                  [
                    { id: 'events', label: `Действия (${siteEvents.length})`, icon: Activity },
                    { id: 'live', label: `Весь Live (${liveStats.active})`, icon: Clock },
                    { id: 'results', label: `Все результаты (${results.length})`, icon: Table2 },
                    { id: 'sessions', label: `Все сессии (${sessions.length})`, icon: KeyRound },
                    { id: 'feedbacks', label: `Отзывы (${feedbacks.length})`, icon: MessageSquare },
                    { id: 'answers', label: 'Ответы L & R', icon: Eye },
                  ] as const
                ).map((tab) => {
                  const Icon = tab.icon;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setDevTab(tab.id)}
                      className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs sm:text-sm font-medium whitespace-nowrap cursor-pointer transition-colors ${
                        devTab === tab.id
                          ? 'bg-white text-slate-950 shadow-xs dark:bg-white/[0.14] dark:text-white'
                          : 'text-slate-700 hover:text-slate-950 dark:text-zinc-300 dark:hover:text-white'
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5" />
                      <span>{tab.label}</span>
                    </button>
                  );
                })}
              </div>

              {dataError && (
                <p
                  className="rounded-xl border border-red-300 bg-red-50 px-4 py-2.5 text-sm text-red-800 dark:border-red-500/35 dark:bg-red-500/10 dark:text-red-300"
                  role="alert"
                >
                  {dataError}
                </p>
              )}

              {/* DEV PORTAL 1: CLOUD / SITE ACTIVITY FEED */}
              {devTab === 'events' && (
                <div className="space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                    <div className="relative flex-1 max-w-xs">
                      <Search className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                      <input
                        type="text"
                        value={eventsQuery}
                        onChange={(e) => setEventsQuery(e.target.value)}
                        placeholder="Поиск по имени, коду, событию…"
                        className="w-full rounded-lg border border-slate-200 bg-white pl-8 pr-3 py-1.5 text-sm text-slate-950 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none dark:border-white/[0.12] dark:bg-[#0A0B0D] dark:text-white"
                      />
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <div className="flex flex-wrap items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 p-1 dark:border-white/[0.1] dark:bg-[#0A0B0D]">
                        {(
                          [
                            { id: 'all', label: 'Все' },
                            { id: 'test_start', label: 'Старты' },
                            { id: 'result_submitted', label: 'Результаты' },
                            { id: 'writing_evaluated', label: 'Эссе' },
                            { id: 'feedback_submitted', label: 'Отзывы' },
                            { id: 'session_action', label: 'Сессии' },
                          ] as const
                        ).map((f) => (
                          <button
                            key={f.id}
                            type="button"
                            onClick={() => setEventsCategoryFilter(f.id)}
                            className={`rounded-md px-2 py-1 text-xs font-medium cursor-pointer ${
                              eventsCategoryFilter === f.id
                                ? 'bg-white text-slate-950 shadow-xs dark:bg-white/[0.14] dark:text-white'
                                : 'text-slate-600 hover:text-slate-950 dark:text-zinc-400'
                            }`}
                          >
                            {f.label}
                          </button>
                        ))}
                      </div>
                      <button
                        type="button"
                        disabled={siteEvents.length === 0}
                        onClick={() => void handleClearDeveloperEvents()}
                        className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-white px-2.5 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50 disabled:opacity-40 dark:border-red-500/35 dark:bg-red-500/10 dark:text-red-300 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        <span>Очистить</span>
                      </button>
                    </div>
                  </div>

                  {filteredSiteEvents.length === 0 ? (
                    <EmptyState
                      title="Событий пока нет"
                      description="Здесь в реальном времени собираются все старты тестов, сдачи результатов, проверки эссе ИИ, отзывы и изменения сессий."
                    />
                  ) : (
                    <div className="divide-y divide-slate-200 dark:divide-white/[0.08] rounded-xl border border-slate-200 dark:border-white/[0.12] bg-white dark:bg-[#141518]/60">
                      {filteredSiteEvents.map((ev) => (
                        <div key={ev.id} className="px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-sm">
                          <div className="space-y-1 min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <span
                                className={`rounded-md border px-2 py-0.5 text-[11px] font-medium ${ACTIVITY_CATEGORY_BADGES[ev.category]}`}
                              >
                                {ACTIVITY_CATEGORY_LABELS[ev.category]}
                              </span>
                              <span className="font-semibold text-slate-950 dark:text-white">
                                {ev.actor}
                              </span>
                              {ev.sessionCode && (
                                <span className="rounded bg-blue-50 px-1.5 py-0.5 font-mono-tabular text-xs font-semibold text-blue-700 dark:bg-blue-500/15 dark:text-blue-300">
                                  {ev.sessionCode}
                                </span>
                              )}
                              <span className="text-xs text-slate-500 dark:text-zinc-400">
                                · {ev.action}
                              </span>
                            </div>
                            <p className="text-xs sm:text-sm text-slate-700 dark:text-zinc-300">
                              {ev.detail}
                            </p>
                          </div>
                          <span className="font-mono-tabular text-xs text-slate-500 dark:text-zinc-400 shrink-0">
                            {formatShortDate(ev.ts)}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* DEV PORTAL 2: ALL LIVE PROGRESS ACROSS ENTIRE SITE */}
              {devTab === 'live' && (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 dark:text-zinc-400 font-mono-tabular rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-3 dark:border-white/[0.1] dark:bg-[#141518]">
                    <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                      Активны на всём сайте: {liveStats.active}
                    </span>
                    <span>Listening: {liveStats.listening} · Reading: {liveStats.reading} · Writing: {liveStats.writing} · Завершили: {liveStats.completed}</span>
                  </div>

                  {liveParticipants.length === 0 ? (
                    <EmptyState
                      title="Сейчас никто не проходит тест"
                      description="Как только кто-либо начнёт Mock или Examination (с кодом или без кода), его прогресс появится здесь."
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
                            placeholder="Поиск по ФИО, группе или коду…"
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
                              className={`rounded-md px-2.5 py-1 text-xs font-medium cursor-pointer ${
                                liveStageFilter === tab.id
                                  ? 'bg-white text-slate-950 shadow-xs dark:bg-white/[0.14] dark:text-white'
                                  : 'text-slate-600 hover:text-slate-950 dark:text-zinc-400'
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
                              <th className="px-3.5 py-2.5 font-semibold whitespace-nowrap">Код</th>
                              <th className="px-3.5 py-2.5 font-semibold">Ученик / группа</th>
                              <th className="px-3.5 py-2.5 font-semibold whitespace-nowrap">Режим</th>
                              <th className="px-3.5 py-2.5 font-semibold whitespace-nowrap">Этап</th>
                              <th className="px-3.5 py-2.5 font-semibold text-right whitespace-nowrap">Осталось</th>
                              <th className="px-3.5 py-2.5 font-semibold whitespace-nowrap">Активность</th>
                              <th className="px-3.5 py-2.5 font-semibold text-right whitespace-nowrap">Связь</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-200 dark:divide-white/[0.06]">
                            {filteredLiveParticipants.map((p) => {
                              const estimatedServerNow = nowTick + serverClockOffsetMs;
                              const ageMs = Math.max(0, estimatedServerNow - p.updatedAt);
                              const isCompleted = p.stage === 'completed';
                              const isStale = !isCompleted && ageMs > STALE_CONNECTION_MS;
                              const remainingMs =
                                !isCompleted && p.sectionEndsAt !== null
                                  ? Math.max(0, p.sectionEndsAt - estimatedServerNow)
                                  : null;
                              return (
                                <tr key={`${p.sessionCode}-${p.participantId}`} className="hover:bg-slate-50/70 dark:hover:bg-white/[0.03]">
                                  <td className="px-3.5 py-2.5 font-mono-tabular text-xs font-bold text-blue-600 dark:text-blue-400 whitespace-nowrap">
                                    {p.sessionCode}
                                  </td>
                                  <td className="px-3.5 py-2.5">
                                    <p className="font-semibold text-slate-950 dark:text-white">{p.studentName}</p>
                                    {p.studentGroup && (
                                      <p className="text-xs text-slate-600 dark:text-zinc-400">{p.studentGroup}</p>
                                    )}
                                  </td>
                                  <td className="px-3.5 py-2.5 text-xs text-slate-700 dark:text-zinc-300 whitespace-nowrap">
                                    {MODE_LABELS[p.mode]}
                                  </td>
                                  <td className="px-3.5 py-2.5 whitespace-nowrap">
                                    <p className="font-medium text-slate-950 dark:text-white">{LIVE_STAGE_LABELS[p.stage]}</p>
                                    {p.detail && <p className="text-xs text-slate-500 dark:text-zinc-400">{p.detail}</p>}
                                  </td>
                                  <td className="px-3.5 py-2.5 text-right font-mono-tabular whitespace-nowrap">
                                    {remainingMs !== null ? formatCountdownMs(remainingMs) : '—'}
                                  </td>
                                  <td className="px-3.5 py-2.5 text-xs font-mono-tabular whitespace-nowrap">
                                    Вкладки: {p.tabSwitches} · Вставки: {p.pasteCount}
                                  </td>
                                  <td className="px-3.5 py-2.5 text-right text-xs whitespace-nowrap">
                                    {isCompleted
                                      ? `Сдал(а) · ${formatRelativeAgo(ageMs)}`
                                      : isStale
                                        ? `Нет связи · ${formatRelativeAgo(ageMs)}`
                                        : `В сети · ${formatRelativeAgo(ageMs)}`}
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

              {/* DEV PORTAL 3: ALL RESULTS ACROSS ENTIRE SITE */}
              {devTab === 'results' && (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <div className="relative w-56">
                        <Search className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                        <input
                          type="text"
                          value={resultsQuery}
                          onChange={(e) => setResultsQuery(e.target.value)}
                          placeholder="Поиск ученика или кода…"
                          className="w-full rounded-lg border border-slate-200 bg-white pl-8 pr-3 py-1.5 text-sm text-slate-950 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none dark:border-white/[0.12] dark:bg-[#0A0B0D] dark:text-white"
                        />
                      </div>

                      <select
                        value={devResultsCodeFilter}
                        onChange={(e) => setDevResultsCodeFilter(e.target.value)}
                        aria-label="Фильтр по коду сессии"
                        className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs sm:text-sm text-slate-900 dark:border-white/[0.12] dark:bg-[#0A0B0D] dark:text-white"
                      >
                        <option value="ALL">Все коды ({results.length})</option>
                        {devSessionCodes.map((code) => (
                          <option key={code} value={code}>
                            {code}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <AppButton
                        variant="primary"
                        size="sm"
                        disabled={filteredResults.length === 0}
                        onClick={() => downloadResultsCsv(filteredResults, 'all-site')}
                      >
                        <Download className="h-4 w-4" />
                        <span>Скачать CSV ({filteredResults.length})</span>
                      </AppButton>
                    </div>
                  </div>

                  {results.length === 0 ? (
                    <EmptyState
                      title="Результатов пока нет"
                      description="Здесь будут отображаться все сдачи со всего сайта (школьные коды + самостоятельные попытки БЕЗ КОДА)."
                    />
                  ) : (
                    <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-white/[0.12]">
                      <table className="w-full border-collapse text-left text-sm">
                        <thead>
                          <tr className="border-b border-slate-200 bg-slate-50 text-slate-700 dark:border-white/[0.1] dark:bg-[#0A0B0D] dark:text-zinc-200">
                            <th className="px-3.5 py-2.5 font-semibold whitespace-nowrap">Дата</th>
                            <th className="px-3.5 py-2.5 font-semibold whitespace-nowrap">Код</th>
                            <th className="px-3.5 py-2.5 font-semibold">Ученик / группа</th>
                            <th className="px-3.5 py-2.5 font-semibold whitespace-nowrap">Режим</th>
                            <th className="px-3.5 py-2.5 font-semibold text-center whitespace-nowrap">L / R / W</th>
                            <th className="px-3.5 py-2.5 font-semibold text-right whitespace-nowrap">Overall</th>
                            <th className="px-3.5 py-2.5 font-semibold">Сводка</th>
                            <th className="px-3 py-2.5 font-semibold text-right whitespace-nowrap">Удалить</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200 dark:divide-white/[0.06]">
                          {filteredResults.map((r) => (
                            <tr key={`${r.sessionCode}-${r.id}`} className="hover:bg-slate-50/70 dark:hover:bg-white/[0.03] align-top">
                              <td className="px-3.5 py-2.5 font-mono-tabular text-xs text-slate-600 dark:text-zinc-300 whitespace-nowrap">
                                {formatShortDate(r.completedAt)}
                              </td>
                              <td className="px-3.5 py-2.5 font-mono-tabular text-xs font-bold text-blue-600 dark:text-blue-400 whitespace-nowrap">
                                {r.sessionCode}
                              </td>
                              <td className="px-3.5 py-2.5">
                                <p className="font-semibold text-slate-950 dark:text-white">{r.studentName}</p>
                                {r.studentGroup && (
                                  <p className="text-xs text-slate-600 dark:text-zinc-400">{r.studentGroup}</p>
                                )}
                              </td>
                              <td className="px-3.5 py-2.5 text-xs text-slate-700 dark:text-zinc-300 whitespace-nowrap">
                                {MODE_LABELS[r.mode]}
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
                              <td className="px-3 py-2 text-right whitespace-nowrap">
                                <button
                                  type="button"
                                  onClick={() => requestDeleteResult(r)}
                                  aria-label={`Удалить результат ${r.studentName}`}
                                  className="inline-flex items-center justify-center rounded-lg border border-transparent p-1.5 text-slate-400 hover:border-red-200 hover:bg-red-50 hover:text-red-600 dark:text-zinc-500 dark:hover:border-red-500/35 dark:hover:bg-red-500/10 dark:hover:text-red-400 cursor-pointer"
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

              {/* DEV PORTAL 4: FEEDBACKS */}
              {devTab === 'feedbacks' && (
                <div className="space-y-3">
                  {feedbacks.length === 0 ? (
                    <EmptyState
                      title="Отзывов пока нет"
                      description="Отзывы учеников после прохождения тестов автоматически сохраняются и появляются здесь."
                    />
                  ) : (
                    <div className="divide-y divide-slate-200 dark:divide-white/[0.08] rounded-xl border border-slate-200 dark:border-white/[0.12] bg-white dark:bg-[#141518]/60">
                      {feedbacks.map((fb) => (
                        <div key={fb.id} className="px-4 py-3.5 space-y-1.5">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                              <span className="inline-flex items-center gap-1 rounded-md bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-900 dark:bg-amber-500/20 dark:text-amber-200">
                                <Star className="h-3 w-3 fill-current" />
                                <span>{fb.rating}/5</span>
                              </span>
                              <span className="text-xs font-medium text-slate-600 dark:text-zinc-300">
                                {fb.context}
                              </span>
                            </div>
                            <span className="font-mono-tabular text-xs text-slate-500 dark:text-zinc-400">
                              {formatShortDate(fb.ts)}
                            </span>
                          </div>
                          <p className="text-sm text-slate-800 dark:text-zinc-200">
                            {fb.comment || 'Без текстового комментария'}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* DEV PORTAL 5: READING & LISTENING ANSWER KEYS (NO WRITING) */}
              {devTab === 'answers' && (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-100 p-1 dark:border-white/[0.12] dark:bg-[#141518]">
                      <button
                        type="button"
                        onClick={() => setAnswersSection('listening')}
                        className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs sm:text-sm font-medium cursor-pointer ${
                          answersSection === 'listening'
                            ? 'bg-white text-slate-950 shadow-xs dark:bg-white/[0.14] dark:text-white'
                            : 'text-slate-600 dark:text-zinc-400'
                        }`}
                      >
                        <Headphones className="h-3.5 w-3.5" />
                        <span>Listening</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setAnswersSection('reading')}
                        className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs sm:text-sm font-medium cursor-pointer ${
                          answersSection === 'reading'
                            ? 'bg-white text-slate-950 shadow-xs dark:bg-white/[0.14] dark:text-white'
                            : 'text-slate-600 dark:text-zinc-400'
                        }`}
                      >
                        <BookOpen className="h-3.5 w-3.5" />
                        <span>Reading</span>
                      </button>
                    </div>
                    <span className="text-xs text-slate-500 dark:text-zinc-400">
                      Для Writing эталонных ключей нет — проверка выполняется критериально
                    </span>
                  </div>

                  {loadingDevAnswers || !devAnswers ? (
                    <div className="rounded-xl border border-slate-200 dark:border-white/[0.1] p-8 text-center text-sm text-slate-500 dark:text-zinc-400">
                      Загружаем ответы…
                    </div>
                  ) : answersSection === 'listening' ? (
                    <div className="space-y-4">
                      <div className="flex flex-wrap gap-1.5">
                        {devAnswers.listening.map((v) => (
                          <button
                            key={v.id}
                            type="button"
                            onClick={() => setSelectedListeningVariantId(v.id)}
                            className={`rounded-lg border px-3 py-1.5 text-xs font-medium cursor-pointer ${
                              selectedListeningVariantId === v.id
                                ? 'border-blue-600 bg-blue-600 text-white'
                                : 'border-slate-200 bg-white text-slate-700 dark:border-white/[0.12] dark:bg-[#141518] dark:text-zinc-300'
                            }`}
                          >
                            {v.title}
                          </button>
                        ))}
                      </div>

                      {(() => {
                        const variant =
                          devAnswers.listening.find((v) => v.id === selectedListeningVariantId) ??
                          devAnswers.listening[0];
                        if (!variant) return null;
                        return (
                          <div className="space-y-4">
                            {variant.sections.map((sec) => (
                              <div
                                key={sec.id}
                                className="rounded-xl border border-slate-200 dark:border-white/[0.12] overflow-hidden"
                              >
                                <div className="border-b border-slate-200 bg-slate-50 px-4 py-2.5 text-sm font-semibold dark:border-white/[0.1] dark:bg-[#0A0B0D]">
                                  {sec.title}
                                </div>
                                <div className="divide-y divide-slate-200 dark:divide-white/[0.06]">
                                  {sec.items.map((item) => (
                                    <div key={item.n} className="px-4 py-2 text-xs sm:text-sm flex flex-wrap items-baseline justify-between gap-2">
                                      <div className="flex items-baseline gap-2.5 min-w-0">
                                        <span className="font-mono-tabular font-semibold text-slate-500 w-7 shrink-0">
                                          #{item.n}
                                        </span>
                                        <span className="text-slate-700 dark:text-zinc-300">{item.prompt}</span>
                                      </div>
                                      <span className="font-mono-tabular font-semibold text-emerald-700 dark:text-emerald-300 shrink-0">
                                        {item.label || item.answer}
                                      </span>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            ))}
                          </div>
                        );
                      })()}
                    </div>
                  ) : (
                    <div className="space-y-4">
                      <div className="flex flex-wrap gap-1.5">
                        {devAnswers.reading.map((v) => (
                          <button
                            key={v.id}
                            type="button"
                            onClick={() => setSelectedReadingVariantId(v.id)}
                            className={`rounded-lg border px-3 py-1.5 text-xs font-medium cursor-pointer ${
                              selectedReadingVariantId === v.id
                                ? 'border-blue-600 bg-blue-600 text-white'
                                : 'border-slate-200 bg-white text-slate-700 dark:border-white/[0.12] dark:bg-[#141518] dark:text-zinc-300'
                            }`}
                          >
                            {v.title}
                          </button>
                        ))}
                      </div>

                      {(() => {
                        const variant =
                          devAnswers.reading.find((v) => v.id === selectedReadingVariantId) ??
                          devAnswers.reading[0];
                        if (!variant) return null;
                        return (
                          <div className="space-y-4">
                            {variant.parts.map((part) => (
                              <div
                                key={part.partNumber}
                                className="rounded-xl border border-slate-200 dark:border-white/[0.12] overflow-hidden"
                              >
                                <div className="border-b border-slate-200 bg-slate-50 px-4 py-2.5 text-sm font-semibold dark:border-white/[0.1] dark:bg-[#0A0B0D]">
                                  Part {part.partNumber} · {part.passageTitle}
                                </div>
                                <div className="divide-y divide-slate-200 dark:divide-white/[0.06]">
                                  {part.items.map((item) => (
                                    <div key={item.n} className="px-4 py-2.5 text-xs sm:text-sm space-y-1">
                                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                                        <div className="flex items-baseline gap-2.5 min-w-0">
                                          <span className="font-mono-tabular font-semibold text-slate-500 w-7 shrink-0">
                                            #{item.n}
                                          </span>
                                          <span className="text-slate-700 dark:text-zinc-300">{item.prompt}</span>
                                        </div>
                                        <div className="flex items-center gap-1.5 shrink-0">
                                          <span className="font-mono-tabular font-semibold text-emerald-700 dark:text-emerald-300">
                                            {item.allAnswers.join(' / ')}
                                          </span>
                                          {item.evidenceParagraph && (
                                            <span className="rounded bg-blue-50 px-1.5 py-0.5 text-[11px] font-medium text-blue-700 dark:bg-blue-500/15 dark:text-blue-300">
                                              {item.evidenceParagraph}
                                            </span>
                                          )}
                                        </div>
                                      </div>
                                      {item.evidenceSnippet && (
                                        <p className="pl-9 text-xs italic text-slate-500 dark:text-zinc-400">
                                          «{item.evidenceSnippet}»
                                        </p>
                                      )}
                                    </div>
                                  ))}
                                </div>
                              </div>
                            ))}
                          </div>
                        );
                      })()}
                    </div>
                  )}
                </div>
              )}

              {/* DEV PORTAL 6: ALL SESSIONS (same create + manage controls) */}
              {devTab === 'sessions' && (
                <div className="space-y-6">
                  <form
                    onSubmit={(e) => void handleCreateSession(e)}
                    className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 dark:border-white/[0.12] dark:bg-[#141518] space-y-3"
                  >
                    <p className="text-sm font-semibold text-slate-900 dark:text-white">
                      Создать новую школьную сессию
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                      <div className="sm:col-span-5">
                        <input
                          type="text"
                          value={schoolName}
                          onChange={(e) => setSchoolName(e.target.value)}
                          placeholder="Школа или класс (например: НИШ ФМН · 11А)"
                          className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-950 focus:border-blue-600 focus:outline-none dark:border-white/[0.14] dark:bg-[#1D1F23] dark:text-white"
                        />
                      </div>
                      <div className="sm:col-span-3 flex gap-1.5">
                        <input
                          type="text"
                          value={codeDraft}
                          onChange={(e) => setCodeDraft(e.target.value.toUpperCase())}
                          className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 font-mono-tabular text-sm text-slate-950 focus:border-blue-600 focus:outline-none dark:border-white/[0.14] dark:bg-[#1D1F23] dark:text-white"
                        />
                        <button
                          type="button"
                          onClick={() => setCodeDraft(generateClientCode())}
                          aria-label="Сгенерировать код"
                          className="rounded-xl border border-slate-300 bg-white px-2.5 text-slate-700 hover:bg-slate-100 dark:border-white/[0.14] dark:bg-[#1D1F23] dark:text-zinc-200 cursor-pointer"
                        >
                          <RefreshCw className="h-4 w-4" />
                        </button>
                      </div>
                      <div className="sm:col-span-2">
                        <input
                          type="number"
                          min={1}
                          value={maxEvalInput}
                          onChange={(e) => setMaxEvalInput(e.target.value)}
                          placeholder="Лимит эссе"
                          className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 font-mono-tabular text-sm text-slate-950 focus:border-blue-600 focus:outline-none dark:border-white/[0.14] dark:bg-[#1D1F23] dark:text-white"
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <AppButton type="submit" variant="primary" size="md" disabled={creating} className="w-full">
                          <Plus className="h-4 w-4" />
                          <span>Создать</span>
                        </AppButton>
                      </div>
                    </div>
                  </form>

                  {sortedSessions.length === 0 ? (
                    <EmptyState
                      title="Школьных сессий пока нет"
                      description="Все результаты без кода доступны во вкладке «Все результаты»."
                    />
                  ) : (
                    <div className="divide-y divide-slate-200 dark:divide-white/[0.08] rounded-xl border border-slate-200 dark:border-white/[0.12] bg-white dark:bg-[#141518]/60">
                      {sortedSessions.map((s) => (
                        <div key={s.code} className="px-4 py-3.5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
                          <div className="space-y-1 min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-mono-tabular text-base font-bold text-blue-600 dark:text-blue-400">
                                {s.code}
                              </span>
                              <button
                                type="button"
                                onClick={() => void copyCode(s.code)}
                                className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-0.5 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-white/[0.12] dark:bg-white/[0.04] dark:text-zinc-200 cursor-pointer"
                              >
                                {copiedCode === s.code ? <Check className="h-3 w-3 text-emerald-600" /> : <Copy className="h-3 w-3" />}
                                <span>{copiedCode === s.code ? 'Скопировано' : 'Копировать'}</span>
                              </button>
                              <span className={`text-xs font-semibold ${s.active ? 'text-emerald-700 dark:text-emerald-400' : 'text-slate-500 dark:text-zinc-400'}`}>
                                {s.active ? 'Активна' : 'Закрыта'}
                              </span>
                            </div>
                            <p className="text-xs sm:text-sm text-slate-600 dark:text-zinc-300">
                              <strong className="text-slate-900 dark:text-zinc-100">{s.schoolName}</strong> · {pluralizeWorks(s.resultsCount ?? 0)} · Проверок эссе: {s.evaluationsUsed}
                              {s.maxEvaluations !== null ? ` / ${s.maxEvaluations}` : ''}
                            </p>
                          </div>
                          <div className="flex flex-wrap items-center gap-2 shrink-0">
                            <button
                              type="button"
                              onClick={() => openSessionLive(s.code)}
                              className="inline-flex items-center gap-1 rounded-lg border border-emerald-300/80 bg-emerald-50/70 px-2.5 py-1.5 text-xs font-medium text-emerald-900 dark:border-emerald-500/35 dark:bg-emerald-500/10 dark:text-emerald-200 cursor-pointer"
                            >
                              <Activity className="h-3.5 w-3.5" />
                              <span>Live</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => openSessionResults(s.code)}
                              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-800 dark:border-white/[0.12] dark:bg-white/[0.04] dark:text-zinc-100 cursor-pointer"
                            >
                              <Table2 className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" />
                              <span>Результаты ({s.resultsCount ?? 0})</span>
                            </button>
                            {s.active ? (
                              <button
                                type="button"
                                onClick={() => requestCloseSession(s)}
                                className="inline-flex items-center gap-1 rounded-lg border border-amber-300/80 bg-amber-50 px-2.5 py-1.5 text-xs font-medium text-amber-900 dark:border-amber-500/35 dark:bg-amber-500/10 dark:text-amber-200 cursor-pointer"
                              >
                                <Lock className="h-3.5 w-3.5" />
                                <span>Закрыть</span>
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() => void handleReopenSession(s)}
                                className="inline-flex items-center gap-1 rounded-lg border border-emerald-300/80 bg-emerald-50 px-2.5 py-1.5 text-xs font-medium text-emerald-900 dark:border-emerald-500/35 dark:bg-emerald-500/10 dark:text-emerald-200 cursor-pointer"
                              >
                                <LockOpen className="h-3.5 w-3.5" />
                                <span>Открыть</span>
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => requestDeleteSession(s)}
                              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:border-red-300 hover:bg-red-50 hover:text-red-700 dark:border-white/[0.12] dark:bg-white/[0.03] dark:text-zinc-300 cursor-pointer"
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
            </div>
          ) : (
            <>
              {/* Navigation Tabs + Single Refresh Control */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 dark:border-white/[0.08] pb-4">
                <div className="inline-flex flex-wrap items-center gap-1 rounded-xl border border-slate-200 bg-slate-100 p-1 dark:border-white/[0.12] dark:bg-[#141518]">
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
                    className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 dark:border-white/[0.12] dark:bg-[#141518] space-y-3"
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
                          className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-950 focus:border-blue-600 focus:outline-none dark:border-white/[0.14] dark:bg-[#1D1F23] dark:text-white"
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
                            className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 font-mono-tabular text-sm text-slate-950 focus:border-blue-600 focus:outline-none dark:border-white/[0.14] dark:bg-[#1D1F23] dark:text-white"
                          />
                          <button
                            type="button"
                            title="Сгенерировать новый код"
                            aria-label="Сгенерировать новый код"
                            onClick={() => setCodeDraft(generateClientCode())}
                            className="rounded-xl border border-slate-300 bg-white px-2.5 text-slate-700 hover:bg-slate-100 dark:border-white/[0.14] dark:bg-[#1D1F23] dark:text-zinc-200 dark:hover:bg-white/[0.08] cursor-pointer"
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
                          className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 font-mono-tabular text-sm text-slate-950 focus:border-blue-600 focus:outline-none dark:border-white/[0.14] dark:bg-[#1D1F23] dark:text-white"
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

                    {/* Advanced 0-token Teacher Controls: Fixed Variant, Auto-Expiry, Repeat Guard, Manual Writing */}
                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 pt-2 border-t border-slate-200/80 dark:border-white/[0.08]">
                      <div className="sm:col-span-3">
                        <label
                          htmlFor="session-variant-lock"
                          className="block text-[11px] font-medium text-slate-600 dark:text-zinc-400 mb-1"
                        >
                          Вариант для группы
                        </label>
                        <select
                          id="session-variant-lock"
                          value={variantLockDraft}
                          onChange={(e) => setVariantLockDraft(e.target.value)}
                          className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-950 focus:border-blue-600 focus:outline-none dark:border-white/[0.14] dark:bg-[#1D1F23] dark:text-white"
                        >
                          <option value="random">Случайный (анти-списывание)</option>
                          <option value="1">Единый Вариант 1</option>
                          <option value="2">Единый Вариант 2</option>
                          <option value="3">Единый Вариант 3</option>
                          <option value="4">Единый Вариант 4</option>
                          <option value="5">Единый Вариант 5</option>
                          <option value="6">Единый Вариант 6</option>
                        </select>
                      </div>

                      <div className="sm:col-span-3">
                        <label
                          htmlFor="session-expires-in"
                          className="block text-[11px] font-medium text-slate-600 dark:text-zinc-400 mb-1"
                        >
                          Автозакрытие сессии
                        </label>
                        <select
                          id="session-expires-in"
                          value={expiresMinutesDraft}
                          onChange={(e) => setExpiresMinutesDraft(e.target.value)}
                          className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-950 focus:border-blue-600 focus:outline-none dark:border-white/[0.14] dark:bg-[#1D1F23] dark:text-white"
                        >
                          <option value="">Закрывать вручную</option>
                          <option value="120">Через 2 часа</option>
                          <option value="180">Через 3 часа</option>
                          <option value="360">Через 6 часов</option>
                          <option value="1440">Через 24 часа</option>
                        </select>
                      </div>

                      <div className="sm:col-span-6 flex flex-wrap items-center gap-x-4 gap-y-2 pt-2 sm:pt-4 text-xs text-slate-700 dark:text-zinc-300">
                        <label className="inline-flex items-center gap-1.5 cursor-pointer select-none">
                          <input
                            type="checkbox"
                            checked={blockRepeatDraft}
                            onChange={(e) => setBlockRepeatDraft(e.target.checked)}
                            className="h-3.5 w-3.5 rounded border-slate-300"
                          />
                          <span>Запретить повторную сдачу</span>
                        </label>
                        <label
                          className="inline-flex items-center gap-1.5 cursor-pointer select-none"
                          title="0 AI-токенов: тексты эссе сохраняются для проверки учителем вручную"
                        >
                          <input
                            type="checkbox"
                            checked={disableWritingAiDraft}
                            onChange={(e) => setDisableWritingAiDraft(e.target.checked)}
                            className="h-3.5 w-3.5 rounded border-slate-300"
                          />
                          <span>Без AI-проверки эссе (0 токенов)</span>
                        </label>
                      </div>
                    </div>
                  </form>

                  {/* Attach Own Session From Another Device */}
                  <form
                    onSubmit={(e) => void handleAttachSession(e)}
                    className="rounded-xl border border-slate-200 bg-slate-50/40 p-4 dark:border-white/[0.08] dark:bg-[#141518]/60 space-y-3"
                  >
                    <div className="space-y-0.5">
                      <p className="text-xs font-semibold uppercase tracking-[0.12em] text-slate-900 dark:text-zinc-200">
                        Открыть свою сессию с другого устройства
                      </p>
                      <p className="text-xs text-slate-600 dark:text-zinc-400">
                        Вы видите только свои сессии. Если вы создали сессию на другом компьютере, введите её код и личный ключ доступа (KEY-...).
                      </p>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
                      <div className="sm:col-span-4">
                        <input
                          type="text"
                          value={attachCode}
                          onChange={(e) => setAttachCode(e.target.value.toUpperCase())}
                          placeholder="Код сессии (SCH-4821)"
                          aria-label="Код вашей сессии"
                          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono-tabular text-xs sm:text-sm text-slate-950 focus:border-blue-600 focus:outline-none dark:border-white/[0.14] dark:bg-[#1D1F23] dark:text-white"
                        />
                      </div>
                      <div className="sm:col-span-5">
                        <input
                          type="text"
                          value={attachSecret}
                          onChange={(e) => setAttachSecret(e.target.value.toUpperCase())}
                          placeholder="Личный ключ (KEY-XXXX-XXXX)"
                          aria-label="Личный ключ доступа к сессии"
                          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono-tabular text-xs sm:text-sm text-slate-950 focus:border-blue-600 focus:outline-none dark:border-white/[0.14] dark:bg-[#1D1F23] dark:text-white"
                        />
                      </div>
                      <div className="sm:col-span-3">
                        <AppButton
                          type="submit"
                          variant="secondary"
                          size="sm"
                          disabled={attaching || !attachCode.trim() || !attachSecret.trim()}
                          className="w-full h-full"
                        >
                          <KeyRound className="h-3.5 w-3.5" />
                          <span>{attaching ? 'Проверяем…' : 'Привязать'}</span>
                        </AppButton>
                      </div>
                    </div>
                    {attachSuccess && (
                      <p className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
                        {attachSuccess}
                      </p>
                    )}
                  </form>

                  {/* Sessions List */}
                  {sortedSessions.length === 0 ? (
                    <EmptyState
                      title="У вас пока нет созданных сессий"
                      description="Создайте школьную сессию выше — в вашем кабинете отображаются и доступны только ваши собственные сессии и их результаты."
                    />
                  ) : (
                    <div className="divide-y divide-slate-200 dark:divide-white/[0.08] rounded-xl border border-slate-200 dark:border-white/[0.12] bg-white dark:bg-[#141518]/60">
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

                            {(s.fixedVariant || s.expiresAt || s.disableWritingAi || s.blockRepeat) && (
                              <div className="flex flex-wrap items-center gap-1.5 pt-1 text-[11px]">
                                {s.fixedVariant?.reading && (
                                  <span className="rounded bg-blue-500/10 px-2 py-0.5 font-mono-tabular font-medium text-blue-700 dark:text-blue-300">
                                    Единый вариант {s.fixedVariant.reading.toUpperCase()}
                                  </span>
                                )}
                                {s.expiresAt && (
                                  <span className="rounded bg-amber-500/10 px-2 py-0.5 font-mono-tabular font-medium text-amber-800 dark:text-amber-300">
                                    До {formatShortDate(s.expiresAt)}
                                  </span>
                                )}
                                {s.disableWritingAi && (
                                  <span className="rounded bg-emerald-500/10 px-2 py-0.5 font-medium text-emerald-700 dark:text-emerald-300">
                                    Эссе без AI (0 токенов)
                                  </span>
                                )}
                                {s.blockRepeat && (
                                  <span className="rounded bg-slate-200/80 dark:bg-white/[0.08] px-2 py-0.5 font-medium text-slate-700 dark:text-zinc-300">
                                    1 попытка на устройство
                                  </span>
                                )}
                              </div>
                            )}

                            {s.ownerSecret && (
                              <div className="flex flex-wrap items-center gap-2 pt-1 text-xs">
                                <span className="text-slate-500 dark:text-zinc-400">
                                  Личный ключ учителя:
                                </span>
                                <span className="font-mono-tabular font-semibold text-slate-800 dark:text-zinc-200">
                                  {s.ownerSecret}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => void copyCode(s.ownerSecret!)}
                                  title="Скопировать личный ключ (не передавайте ученикам)"
                                  className="inline-flex items-center gap-1 rounded border border-slate-200 bg-white px-1.5 py-0.5 text-[11px] text-slate-600 hover:bg-slate-100 dark:border-white/[0.12] dark:bg-white/[0.04] dark:text-zinc-300 cursor-pointer"
                                >
                                  {copiedCode === s.ownerSecret ? (
                                    <Check className="h-3 w-3 text-emerald-500" />
                                  ) : (
                                    <Copy className="h-3 w-3" />
                                  )}
                                  <span>{copiedCode === s.ownerSecret ? 'Скопировано' : 'Копировать ключ'}</span>
                                </button>
                                <span className="text-[11px] text-slate-500 dark:text-zinc-500">
                                  (для входа с другого ПК; ученикам не давайте)
                                </span>
                              </div>
                            )}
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
                          Показывает только ваши сессии: какой раздел сейчас проходит каждый ученик и сколько времени осталось. Обновляется каждые 15 секунд.
                        </p>
                      </div>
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
                                  : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50 dark:border-white/[0.1] dark:bg-[#141518]/60 dark:text-zinc-200 dark:hover:bg-white/[0.04]'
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
                      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-3 dark:border-white/[0.1] dark:bg-[#141518]">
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
                          {/* 0-Token Class Analytics Card: Band Distribution + Top Hardest Questions */}
                          {results.length > 0 && (
                            <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
                              <div className="lg:col-span-5 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 dark:border-white/[0.1] dark:bg-[#141518] space-y-2">
                                <p className="text-xs font-semibold text-slate-800 dark:text-zinc-200">
                                  Распределение Overall Band в группе
                                </p>
                                <div className="grid grid-cols-4 gap-1.5 text-center font-mono-tabular text-xs">
                                  <div className="rounded-lg bg-white dark:bg-[#1D1F23] border border-slate-200 dark:border-white/[0.08] py-1.5">
                                    <span className="block text-[10px] text-slate-500 dark:text-zinc-400">&lt;5.5</span>
                                    <strong className="text-rose-600 dark:text-rose-400">{classAnalytics.bandBuckets.low}</strong>
                                  </div>
                                  <div className="rounded-lg bg-white dark:bg-[#1D1F23] border border-slate-200 dark:border-white/[0.08] py-1.5">
                                    <span className="block text-[10px] text-slate-500 dark:text-zinc-400">5.5–6.5</span>
                                    <strong className="text-amber-700 dark:text-amber-300">{classAnalytics.bandBuckets.mid}</strong>
                                  </div>
                                  <div className="rounded-lg bg-white dark:bg-[#1D1F23] border border-slate-200 dark:border-white/[0.08] py-1.5">
                                    <span className="block text-[10px] text-slate-500 dark:text-zinc-400">7.0–7.5</span>
                                    <strong className="text-blue-600 dark:text-blue-400">{classAnalytics.bandBuckets.good}</strong>
                                  </div>
                                  <div className="rounded-lg bg-white dark:bg-[#1D1F23] border border-slate-200 dark:border-white/[0.08] py-1.5">
                                    <span className="block text-[10px] text-slate-500 dark:text-zinc-400">8.0+</span>
                                    <strong className="text-emerald-600 dark:text-emerald-400">{classAnalytics.bandBuckets.high}</strong>
                                  </div>
                                </div>
                              </div>

                              <div className="lg:col-span-7 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 dark:border-white/[0.1] dark:bg-[#141518] space-y-2">
                                <div className="flex items-center justify-between gap-2">
                                  <p className="text-xs font-semibold text-slate-800 dark:text-zinc-200">
                                    Самые частые ошибки группы (Item Analysis)
                                  </p>
                                  {classAnalytics.essaysCount > 0 && (
                                    <span className="font-mono-tabular text-[11px] text-blue-600 dark:text-blue-400">
                                      Сохранённых эссе: {classAnalytics.essaysCount}
                                    </span>
                                  )}
                                </div>
                                {classAnalytics.topHardest.length === 0 ? (
                                  <p className="text-xs text-slate-500 dark:text-zinc-400">
                                    Появятся автоматически после новых сдач Listening / Reading в этой сессии.
                                  </p>
                                ) : (
                                  <div className="flex flex-wrap gap-1.5">
                                    {classAnalytics.topHardest.map((h) => (
                                      <span
                                        key={h.label}
                                        className="inline-flex items-center gap-1.5 rounded-lg border border-rose-500/25 bg-rose-500/[0.07] px-2.5 py-1 font-mono-tabular text-[11px] text-rose-800 dark:text-rose-200"
                                      >
                                        <span>{h.label}</span>
                                        <strong>
                                          {h.wrong}/{h.total}
                                        </strong>
                                      </span>
                                    ))}
                                  </div>
                                )}
                              </div>
                            </div>
                          )}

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
                          Ваши сессии и результаты
                        </h3>
                        <p className="text-xs text-slate-600 dark:text-zinc-400">
                          Отображаются исключительно созданные или привязанные вами сессии. Результаты других учителей и попытки без кода недоступны.
                        </p>
                      </div>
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
                                  : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50 dark:border-white/[0.1] dark:bg-[#141518]/60 dark:hover:border-white/[0.2] dark:hover:bg-white/[0.04]'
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
                      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-3 dark:border-white/[0.1] dark:bg-[#141518]">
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
                          {/* 0-Token Class Analytics Card: Band Distribution + Top Hardest Questions */}
                          {results.length > 0 && (
                            <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
                              <div className="lg:col-span-5 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 dark:border-white/[0.1] dark:bg-[#141518] space-y-2">
                                <p className="text-xs font-semibold text-slate-800 dark:text-zinc-200">
                                  Распределение Overall Band в группе
                                </p>
                                <div className="grid grid-cols-4 gap-1.5 text-center font-mono-tabular text-xs">
                                  <div className="rounded-lg bg-white dark:bg-[#1D1F23] border border-slate-200 dark:border-white/[0.08] py-1.5">
                                    <span className="block text-[10px] text-slate-500 dark:text-zinc-400">&lt;5.5</span>
                                    <strong className="text-rose-600 dark:text-rose-400">{classAnalytics.bandBuckets.low}</strong>
                                  </div>
                                  <div className="rounded-lg bg-white dark:bg-[#1D1F23] border border-slate-200 dark:border-white/[0.08] py-1.5">
                                    <span className="block text-[10px] text-slate-500 dark:text-zinc-400">5.5–6.5</span>
                                    <strong className="text-amber-700 dark:text-amber-300">{classAnalytics.bandBuckets.mid}</strong>
                                  </div>
                                  <div className="rounded-lg bg-white dark:bg-[#1D1F23] border border-slate-200 dark:border-white/[0.08] py-1.5">
                                    <span className="block text-[10px] text-slate-500 dark:text-zinc-400">7.0–7.5</span>
                                    <strong className="text-blue-600 dark:text-blue-400">{classAnalytics.bandBuckets.good}</strong>
                                  </div>
                                  <div className="rounded-lg bg-white dark:bg-[#1D1F23] border border-slate-200 dark:border-white/[0.08] py-1.5">
                                    <span className="block text-[10px] text-slate-500 dark:text-zinc-400">8.0+</span>
                                    <strong className="text-emerald-600 dark:text-emerald-400">{classAnalytics.bandBuckets.high}</strong>
                                  </div>
                                </div>
                              </div>

                              <div className="lg:col-span-7 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 dark:border-white/[0.1] dark:bg-[#141518] space-y-2">
                                <div className="flex items-center justify-between gap-2">
                                  <p className="text-xs font-semibold text-slate-800 dark:text-zinc-200">
                                    Самые частые ошибки группы (Item Analysis)
                                  </p>
                                  {classAnalytics.essaysCount > 0 && (
                                    <span className="font-mono-tabular text-[11px] text-blue-600 dark:text-blue-400">
                                      Сохранённых эссе: {classAnalytics.essaysCount}
                                    </span>
                                  )}
                                </div>
                                {classAnalytics.topHardest.length === 0 ? (
                                  <p className="text-xs text-slate-500 dark:text-zinc-400">
                                    Появятся автоматически после новых сдач Listening / Reading в этой сессии.
                                  </p>
                                ) : (
                                  <div className="flex flex-wrap gap-1.5">
                                    {classAnalytics.topHardest.map((h) => (
                                      <span
                                        key={h.label}
                                        className="inline-flex items-center gap-1.5 rounded-lg border border-rose-500/25 bg-rose-500/[0.07] px-2.5 py-1 font-mono-tabular text-[11px] text-rose-800 dark:text-rose-200"
                                      >
                                        <span>{h.label}</span>
                                        <strong>
                                          {h.wrong}/{h.total}
                                        </strong>
                                      </span>
                                    ))}
                                  </div>
                                )}
                              </div>
                            </div>
                          )}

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
                                    <div className="inline-flex items-center gap-1">
                                      {(r.essays?.task1 || r.essays?.task2) && (
                                        <button
                                          type="button"
                                          onClick={() => setViewingEssayRecord(r)}
                                          title="Открыть тексты эссе и критерии ученика"
                                          className="inline-flex items-center gap-1 rounded-lg border border-blue-200 bg-blue-50/70 px-2 py-1 text-xs font-medium text-blue-700 hover:bg-blue-100 dark:border-blue-500/35 dark:bg-blue-500/12 dark:text-blue-300 dark:hover:bg-blue-500/20 cursor-pointer"
                                        >
                                          <Eye className="h-3.5 w-3.5" />
                                          <span>Эссе</span>
                                        </button>
                                      )}
                                      <button
                                        type="button"
                                        onClick={() => requestDeleteResult(r)}
                                        aria-label={`Удалить результат ${r.studentName}`}
                                        title="Удалить этот результат"
                                        className="inline-flex items-center justify-center rounded-lg border border-transparent p-1.5 text-slate-400 hover:border-red-200 hover:bg-red-50 hover:text-red-600 dark:text-zinc-500 dark:hover:border-red-500/35 dark:hover:bg-red-500/10 dark:hover:text-red-400 transition-colors cursor-pointer"
                                      >
                                        <Trash2 className="h-4 w-4" />
                                      </button>
                                    </div>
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
      {/* Student Essay & AI Feedback Viewer Overlay (0 AI tokens) */}
      {viewingEssayRecord && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Эссе ученика ${viewingEssayRecord.studentName}`}
          onClick={() => setViewingEssayRecord(null)}
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/70 backdrop-blur-xs p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-3xl max-h-[88vh] flex flex-col rounded-2xl border border-slate-200 bg-white text-slate-950 shadow-2xl dark:border-white/[0.14] dark:bg-[#1D1F23] dark:text-zinc-100 overflow-hidden"
          >
            <div className="flex items-center justify-between gap-3 border-b border-slate-200 dark:border-white/[0.1] px-5 py-4">
              <div>
                <h3 className="font-display text-base font-semibold">
                  Эссе ученика: {viewingEssayRecord.studentName}
                  {viewingEssayRecord.studentGroup ? ` (${viewingEssayRecord.studentGroup})` : ''}
                </h3>
                <p className="text-xs text-slate-500 dark:text-zinc-400 font-mono-tabular">
                  {viewingEssayRecord.sessionCode} · {formatShortDate(viewingEssayRecord.completedAt)} · Вкладки:{' '}
                  {viewingEssayRecord.integrity.tabSwitches} · Вставки:{' '}
                  {viewingEssayRecord.integrity.pasteCount} ({viewingEssayRecord.integrity.pastedChars} симв.)
                </p>
              </div>
              <button
                type="button"
                onClick={() => setViewingEssayRecord(null)}
                aria-label="Закрыть просмотр эссе"
                className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100 dark:border-white/[0.12] dark:text-zinc-300 dark:hover:bg-white/[0.08] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-6 font-reading text-sm">
              {(['task1', 'task2'] as const).map((tKey) => {
                const text = viewingEssayRecord.essays?.[tKey];
                const summary =
                  tKey === 'task1'
                    ? viewingEssayRecord.essays?.task1Summary
                    : viewingEssayRecord.essays?.task2Summary;
                const criteria =
                  tKey === 'task1'
                    ? viewingEssayRecord.essays?.task1Criteria
                    : viewingEssayRecord.essays?.task2Criteria;
                const band =
                  tKey === 'task1'
                    ? viewingEssayRecord.bands.writingTask1
                    : viewingEssayRecord.bands.writingTask2;
                const wc =
                  tKey === 'task1'
                    ? viewingEssayRecord.summary.wordCounts?.task1
                    : viewingEssayRecord.summary.wordCounts?.task2;

                return (
                  <div
                    key={tKey}
                    className="rounded-xl border border-slate-200 bg-slate-50/70 dark:border-white/[0.1] dark:bg-[#141518] p-4 space-y-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h4 className="font-semibold text-slate-950 dark:text-white">
                        {tKey === 'task1' ? 'Writing Task 1' : 'Writing Task 2'}
                        {typeof wc === 'number' ? ` · ${wc} слов` : ''}
                      </h4>
                      <span className="font-mono-tabular text-xs font-semibold text-blue-600 dark:text-blue-400">
                        {band !== undefined ? `Band ${formatBandValue(band)}` : 'Без AI-оценки (ручная проверка)'}
                      </span>
                    </div>

                    {criteria && criteria.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 text-xs">
                        {criteria.map((c) => (
                          <span
                            key={c.name}
                            className="rounded-md border border-slate-200 bg-white px-2 py-0.5 font-mono-tabular dark:border-white/[0.12] dark:bg-[#1D1F23]"
                          >
                            {c.name}: <strong>{formatBandValue(c.band)}</strong>
                          </span>
                        ))}
                      </div>
                    )}

                    {summary && (
                      <p className="rounded-lg border-l-2 border-blue-500 bg-blue-50/60 dark:bg-blue-500/10 px-3 py-2 text-xs leading-relaxed text-slate-800 dark:text-zinc-200">
                        {summary}
                      </p>
                    )}

                    <div className="rounded-lg border border-slate-200 bg-white dark:border-white/[0.08] dark:bg-[#1D1F23] p-4 whitespace-pre-line leading-relaxed text-slate-900 dark:text-zinc-100">
                      {text?.trim() ? text : <span className="italic text-slate-400">Текст не написан</span>}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
