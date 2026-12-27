import { LISTENING_SECTIONS } from '../src/data/listening.js';
import { MOCK_LISTENING_VARIANTS } from '../src/data/mockListening.js';
import { READING_VARIANTS } from '../src/mock/reading/variants.js';
import {
  clearSiteActivityEvents,
  getSiteActivityEvents,
  getStudentFeedbacks,
} from './activityLog.js';
import { formatListeningAnswerLabel } from './listening/listeningCore.js';
import { getAllLiveProgress } from './liveProgressCore.js';
import { findEvidenceForQuestion } from './reading/mockReadingCore.js';
import {
  readAllDeveloperSessionsAndResults,
  verifyAuthRole,
  verifyDeveloperAuth,
} from './schoolCore.js';

export interface DeveloperListeningAnswerVariant {
  id: string;
  title: string;
  sections: {
    id: string;
    title: string;
    items: {
      n: number;
      prompt: string;
      answer: string;
      label: string;
    }[];
  }[];
}

export interface DeveloperReadingAnswerVariant {
  id: string;
  title: string;
  parts: {
    partNumber: number;
    passageTitle: string;
    items: {
      n: number;
      groupTitle: string;
      prompt: string;
      answer: string;
      allAnswers: string[];
      evidenceParagraph?: string;
      evidenceSnippet?: string;
    }[];
  }[];
}

function buildListeningAnswerBank(): DeveloperListeningAnswerVariant[] {
  const variants: DeveloperListeningAnswerVariant[] = MOCK_LISTENING_VARIANTS.map((v) => ({
    id: v.id,
    title: v.title,
    sections: v.sections.map((s) => ({
      id: s.id,
      title: s.title,
      items: s.groups.flatMap((g) =>
        g.questions.map((q) => ({
          n: q.n,
          prompt: q.text,
          answer: q.answer ?? '',
          label: formatListeningAnswerLabel(g, q),
        })),
      ),
    })),
  }));

  variants.push({
    id: 'training',
    title: 'Listening (Базовый вариант)',
    sections: LISTENING_SECTIONS.map((s) => ({
      id: s.id,
      title: s.title,
      items: s.groups.flatMap((g) =>
        g.questions.map((q) => ({
          n: q.n,
          prompt: q.text,
          answer: q.answer ?? '',
          label: formatListeningAnswerLabel(g, q),
        })),
      ),
    })),
  });

  return variants;
}

function buildReadingAnswerBank(): DeveloperReadingAnswerVariant[] {
  return READING_VARIANTS.map((v) => ({
    id: v.id,
    title: v.title,
    parts: v.parts.map((part, idx) => ({
      partNumber: idx + 1,
      passageTitle: part.passage.title,
      items: part.groups.flatMap((g) =>
        g.questions.map((q) => {
          const evidence = findEvidenceForQuestion(part, q, g);
          return {
            n: q.n,
            groupTitle: g.title,
            prompt: q.text,
            answer: q.answer[0] ?? '',
            allAnswers: [...q.answer],
            ...evidence,
          };
        }),
      ),
    })),
  }));
}

function requireDeveloper(authHeader?: string | null): { status: number; body: { error: string } } | null {
  const role = verifyAuthRole(authHeader);
  if (!role) {
    return { status: 401, body: { error: 'Требуется вход с секретным ключом разработчика.' } };
  }
  if (!verifyDeveloperAuth(authHeader)) {
    return { status: 403, body: { error: 'Доступ запрещён: требуется ключ разработчика.' } };
  }
  return null;
}

export async function handleDeveloperGet(
  query: { action?: string | null },
  authHeader?: string | null,
): Promise<{ status: number; body: unknown }> {
  const denied = requireDeveloper(authHeader);
  if (denied) return denied;

  const action = query.action || 'overview';

  if (action === 'answers') {
    return {
      status: 200,
      body: {
        listening: buildListeningAnswerBank(),
        reading: buildReadingAnswerBank(),
      },
    };
  }

  if (action === 'overview') {
    const [schoolData, liveParticipants, events, feedbacks] = await Promise.all([
      readAllDeveloperSessionsAndResults(),
      getAllLiveProgress(),
      getSiteActivityEvents(),
      getStudentFeedbacks(),
    ]);

    return {
      status: 200,
      body: {
        sessions: schoolData.sessions,
        archivedSessions: schoolData.archivedSessions,
        allResults: schoolData.allResults,
        liveParticipants,
        events,
        feedbacks,
        storageStatus: schoolData.storageStatus,
        serverNow: Date.now(),
      },
    };
  }

  return { status: 400, body: { error: 'Неизвестное действие разработчика.' } };
}

export async function handleDeveloperDelete(
  query: { action?: string | null },
  authHeader?: string | null,
): Promise<{ status: number; body: unknown }> {
  const denied = requireDeveloper(authHeader);
  if (denied) return denied;

  if (query.action === 'clear-events') {
    await clearSiteActivityEvents();
    return { status: 200, body: { ok: true } };
  }

  return { status: 400, body: { error: 'Неизвестное действие удаления.' } };
}
