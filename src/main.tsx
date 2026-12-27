import { createRoot } from 'react-dom/client';
import { Analytics } from '@vercel/analytics/react';
import App from './App.tsx';
import { ErrorBoundary } from './components/ErrorBoundary.tsx';
import { FocusModeProvider } from './lib/focusMode.tsx';
import './index.css';

createRoot(document.getElementById('root')!).render(
  <>
    <ErrorBoundary>
      <FocusModeProvider>
        <App />
      </FocusModeProvider>
    </ErrorBoundary>
    <Analytics />
  </>,
);
