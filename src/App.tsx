import { useEffect, useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { MockReading } from './mock/reading/MockReading';
import { MockWriting } from './mock/writing/MockWriting';
import { HomeScreen, type ModuleTarget } from './components/HomeScreen';
import { ListeningTest } from './components/ListeningTest';
import { ExaminationScreen, hasActiveExamination } from './components/ExaminationScreen';
import { SpeakingScreen } from './components/SpeakingScreen';
import { AppButton, AppHeader, PageTransition } from './components/ui/DesignSystem';
import type { AuthRole } from './lib/schoolClient';

type AppModule = 'home' | 'writing' | 'reading' | 'listening' | 'speaking' | 'examination';

export default function App() {
  const [activeModule, setActiveModule] = useState<AppModule>(() =>
    hasActiveExamination() ? 'examination' : 'home',
  );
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
      <ExaminationScreen
        theme={theme}
        onToggleTheme={toggleTheme}
        onExit={goHome}
        developerToken={developerToken}
      />
    );
  }

  if (activeModule === 'reading') {
    return (
      <MockReading
        theme={theme}
        onToggleTheme={toggleTheme}
        onExit={goHome}
        developerToken={developerToken}
      />
    );
  }

  if (activeModule === 'writing') {
    return (
      <MockWriting
        theme={theme}
        onToggleTheme={toggleTheme}
        onExit={goHome}
      />
    );
  }

  if (activeModule === 'listening') {
    return (
      <div className="min-h-screen flex flex-col">
        <ListeningTest
          isMock
          theme={theme}
          onToggleTheme={toggleTheme}
          onExit={goHome}
          developerToken={developerToken}
        />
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
          <SpeakingScreen />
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
      adminToken={adminToken}
      adminRole={adminRole}
      onAuthChange={(token, role) => {
        setAdminToken(token);
        setAdminRole(role);
      }}
    />
  );
}
