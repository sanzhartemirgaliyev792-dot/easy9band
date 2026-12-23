import { Suspense, lazy, useEffect, useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { HomeScreen, type ModuleTarget } from './components/HomeScreen';
import { hasActiveExamination } from './components/ExaminationScreen';
import { AppButton, AppHeader, LoadingState, PageTransition } from './components/ui/DesignSystem';
import type { AuthRole } from './lib/schoolClient';

const MockReading = lazy(() =>
  import('./mock/reading/MockReading').then((m) => ({ default: m.MockReading })),
);
const MockWriting = lazy(() =>
  import('./mock/writing/MockWriting').then((m) => ({ default: m.MockWriting })),
);
const ListeningTest = lazy(() =>
  import('./components/ListeningTest').then((m) => ({ default: m.ListeningTest })),
);
const ExaminationScreen = lazy(() =>
  import('./components/ExaminationScreen').then((m) => ({ default: m.ExaminationScreen })),
);
const SpeakingScreen = lazy(() =>
  import('./components/SpeakingScreen').then((m) => ({ default: m.SpeakingScreen })),
);
const PracticeHubScreen = lazy(() =>
  import('./components/PracticeHubScreen').then((m) => ({ default: m.PracticeHubScreen })),
);

type AppModule =
  | 'home'
  | 'writing'
  | 'reading'
  | 'short-reading'
  | 'listening'
  | 'speaking'
  | 'examination'
  | 'practice';

export default function App() {
  const [activeModule, setActiveModule] = useState<AppModule>(() =>
    hasActiveExamination() ? 'examination' : 'home',
  );
  const [shortReadingPart, setShortReadingPart] = useState<number>(0);
  // Kept strictly in React memory (never persisted to localStorage/sessionStorage)
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [adminRole, setAdminRole] = useState<AuthRole | null>(null);

  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    try {
      const saved = localStorage.getItem('easy9band_theme_v2');
      if (saved === 'light' || saved === 'dark') return saved;
    } catch {
      // ignore storage errors
    }
    return 'light';
  });

  const toggleTheme = () => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('dark', theme === 'dark');
    try {
      localStorage.setItem('easy9band_theme_v2', theme);
    } catch {
      // ignore storage errors
    }
  }, [theme]);

  const goHome = () => setActiveModule('home');
  const developerToken = adminRole === 'developer' ? adminToken : null;

  if (activeModule === 'examination') {
    return (
      <Suspense fallback={<LoadingState label="Загружаем полный экзамен…" />}>
        <ExaminationScreen
          theme={theme}
          onToggleTheme={toggleTheme}
          onExit={goHome}
          developerToken={developerToken}
        />
      </Suspense>
    );
  }

  if (activeModule === 'practice') {
    return (
      <Suspense fallback={<LoadingState label="Загружаем раздел тренировок…" />}>
        <PracticeHubScreen
          theme={theme}
          onToggleTheme={toggleTheme}
          onExit={goHome}
          onStartShortReading={(partIdx) => {
            setShortReadingPart(partIdx);
            setActiveModule('short-reading');
          }}
        />
      </Suspense>
    );
  }

  if (activeModule === 'short-reading') {
    return (
      <Suspense fallback={<LoadingState label="Загружаем короткий Reading…" />}>
        <MockReading
          theme={theme}
          onToggleTheme={toggleTheme}
          onExit={() => setActiveModule('practice')}
          developerToken={developerToken}
          singlePartIndex={shortReadingPart}
        />
      </Suspense>
    );
  }

  if (activeModule === 'reading') {
    return (
      <Suspense fallback={<LoadingState label="Загружаем Reading…" />}>
        <MockReading
          theme={theme}
          onToggleTheme={toggleTheme}
          onExit={goHome}
          developerToken={developerToken}
        />
      </Suspense>
    );
  }

  if (activeModule === 'writing') {
    return (
      <Suspense fallback={<LoadingState label="Загружаем Writing…" />}>
        <MockWriting theme={theme} onToggleTheme={toggleTheme} onExit={goHome} />
      </Suspense>
    );
  }

  if (activeModule === 'listening') {
    return (
      <div className="min-h-screen flex flex-col">
        <Suspense fallback={<LoadingState label="Загружаем Listening…" />}>
          <ListeningTest
            isMock
            theme={theme}
            onToggleTheme={toggleTheme}
            onExit={goHome}
            developerToken={developerToken}
          />
        </Suspense>
      </div>
    );
  }

  if (activeModule === 'speaking') {
    return (
      <div className="min-h-screen overflow-x-hidden bg-[var(--surface-canvas)] text-[var(--text-primary)] flex flex-col transition-colors">
        <AppHeader
          maxWidthClass="max-w-5xl"
          theme={theme}
          onToggleTheme={toggleTheme}
          left={
            <AppButton variant="secondary" size="sm" onClick={goHome}>
              <ArrowLeft className="h-4 w-4" />
              <span>Назад</span>
            </AppButton>
          }
        />
        <PageTransition transitionKey="speaking" className="flex-1 flex flex-col">
          <Suspense fallback={<LoadingState label="Загружаем Speaking…" />}>
            <SpeakingScreen />
          </Suspense>
        </PageTransition>
      </div>
    );
  }

  return (
    <HomeScreen
      theme={theme}
      onToggleTheme={toggleTheme}
      onStartModule={(mod: ModuleTarget) => setActiveModule(mod)}
      onStartSpeaking={() => setActiveModule('speaking')}
      onStartExamination={() => setActiveModule('examination')}
      onStartPractice={() => setActiveModule('practice')}
      adminToken={adminToken}
      adminRole={adminRole}
      onAuthChange={(token, role) => {
        setAdminToken(token);
        setAdminRole(role);
      }}
    />
  );
}
