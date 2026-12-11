import { useEffect, useRef } from 'react';
import { getOrCreateClientId } from './evaluateClient';
import {
  reportLiveProgress,
  type LiveTestStage,
  type SchoolResultMode,
} from './schoolClient';

export interface UseLiveProgressInput {
  enabled: boolean;
  sessionCode: string;
  attemptKey: string;
  studentName: string;
  studentGroup: string;
  mode: SchoolResultMode;
  stage: LiveTestStage;
  detail: string;
  sectionEndsAt: number | null;
  startedAt: number;
  tabSwitches: number;
  pasteCount: number;
}

const HEARTBEAT_INTERVAL_MS = 60_000;
const VISIBILITY_MIN_GAP_MS = 15_000;

/**
 * Lightweight, token-free progress reporter for school sessions.
 * - Sends 0 requests when no sessionCode is entered.
 * - Pushes immediately on stage / sub-section changes and test completion.
 * - Keeps alive once every 60s (only while tab is visible); teacher calculates
 *   the exact countdown locally from sectionEndsAt without extra requests.
 */
export function useLiveProgressReporter(input: UseLiveProgressInput): void {
  const cleanCode = input.sessionCode.trim().toUpperCase();
  const isActive = input.enabled && cleanCode.length > 0;

  const latestRef = useRef(input);
  latestRef.current = input;
  const lastSentAtRef = useRef(0);
  const lastStageSignatureRef = useRef('');

  const buildParticipantId = (attemptKey: string): string => {
    const clientId = getOrCreateClientId().replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 28);
    const safeAttempt = attemptKey.replace(/[^a-zA-Z0-9_:-]/g, '').slice(0, 44);
    return `${clientId}:${safeAttempt}`.slice(0, 76);
  };

  const sendNow = (keepalive = false) => {
    const cur = latestRef.current;
    const code = cur.sessionCode.trim().toUpperCase();
    if (!cur.enabled || !code) return;
    lastSentAtRef.current = Date.now();
    void reportLiveProgress(
      {
        participantId: buildParticipantId(cur.attemptKey),
        sessionCode: code,
        studentName: cur.studentName.trim() || 'Ученик (без имени)',
        studentGroup: cur.studentGroup.trim(),
        mode: cur.mode,
        stage: cur.stage,
        detail: cur.detail,
        sectionEndsAt: cur.sectionEndsAt,
        startedAt: cur.startedAt,
        tabSwitches: cur.tabSwitches,
        pasteCount: cur.pasteCount,
      },
      { keepalive },
    );
  };

  // Push whenever session / stage / detail / sectionEndsAt changes
  useEffect(() => {
    if (!isActive) {
      lastStageSignatureRef.current = '';
      return;
    }
    const sig = `${cleanCode}|${input.attemptKey}|${input.stage}|${input.detail}|${input.sectionEndsAt ?? ''}`;
    if (sig === lastStageSignatureRef.current) return;
    lastStageSignatureRef.current = sig;

    if (input.stage === 'completed') {
      sendNow(true);
      return;
    }

    // Small debounce (500ms) in case user rapidly clicks through sub-tabs (e.g. Passage 1 -> 2 -> 3)
    const timer = window.setTimeout(() => {
      sendNow(false);
    }, 500);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isActive, cleanCode, input.attemptKey, input.stage, input.detail, input.sectionEndsAt]);

  // Low-frequency keepalive every 60s while actively taking the test (stops once completed)
  useEffect(() => {
    if (!isActive || input.stage === 'completed') return;

    const intervalId = window.setInterval(() => {
      if (document.visibilityState !== 'hidden') {
        sendNow(false);
      }
    }, HEARTBEAT_INTERVAL_MS);

    const onVisible = () => {
      if (
        document.visibilityState === 'visible' &&
        Date.now() - lastSentAtRef.current >= VISIBILITY_MIN_GAP_MS
      ) {
        sendNow(false);
      }
    };
    document.addEventListener('visibilitychange', onVisible);

    return () => {
      window.clearInterval(intervalId);
      document.removeEventListener('visibilitychange', onVisible);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isActive, cleanCode, input.attemptKey, input.stage]);
}
