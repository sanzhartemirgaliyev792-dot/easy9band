import type { PublicMockReadingVariant } from './types';

export interface HighlightSpan {
  start: number;
  end: number;
  note?: string;
}

export interface SelectionSegment {
  key: string;
  start: number;
  end: number;
  text: string;
}

const SPAN_PREFIX = '__hl_span__:';
const MAX_NOTE_LENGTH = 180;

function isInsideHighlightBadge(node: Node, root: Node): boolean {
  let cur: Node | null = node.nodeType === Node.ELEMENT_NODE ? node : node.parentNode;
  while (cur && cur !== root) {
    if (
      cur.nodeType === Node.ELEMENT_NODE &&
      (cur as Element).hasAttribute('data-highlight-badge')
    ) {
      return true;
    }
    cur = cur.parentNode;
  }
  return false;
}

/**
 * Computes exact [start, end) character offsets inside a paragraph text container
 * (`[data-para-text]`) for the intersection with a DOM Range, ignoring any
 * `[data-highlight-badge]` nodes (such as note icons) and trimming leading/trailing whitespace.
 */
export function getParagraphRangeOffsets(
  container: HTMLElement,
  paraText: string,
  range: Range,
): { start: number; end: number; text: string } | null {
  if (range.collapsed) return null;

  const walker = document.createTreeWalker(container, NodeFilter.SHOW_TEXT);
  let offset = 0;
  let selStart = Number.POSITIVE_INFINITY;
  let selEnd = -1;

  let current = walker.nextNode();
  while (current) {
    const tn = current as Text;
    if (!isInsideHighlightBadge(tn, container)) {
      const len = tn.length;
      if (len > 0) {
        let cmpStart: number;
        let cmpEnd: number;
        try {
          cmpStart = range.comparePoint(tn, 0);
          cmpEnd = range.comparePoint(tn, len);
        } catch {
          // Different document/shadow root — ignore
          current = walker.nextNode();
          continue;
        }

        if (cmpEnd >= 0) {
          if (cmpStart > 0) break;

          const localStart =
            cmpStart < 0
              ? range.startContainer === tn
                ? range.startOffset
                : len
              : range.startContainer === tn
                ? range.startOffset
                : 0;
          const localEnd =
            cmpEnd > 0
              ? range.endContainer === tn
                ? range.endOffset
                : 0
              : range.endContainer === tn
                ? range.endOffset
                : len;

          if (localEnd > localStart) {
            selStart = Math.min(selStart, offset + localStart);
            selEnd = Math.max(selEnd, offset + localEnd);
          }
        }
        offset += len;
      }
    }
    current = walker.nextNode();
  }

  if (!Number.isFinite(selStart) || selEnd <= selStart) return null;

  const clampedStart = Math.max(0, Math.min(paraText.length, selStart));
  const clampedEnd = Math.max(clampedStart, Math.min(paraText.length, selEnd));

  let start = clampedStart;
  let end = clampedEnd;
  while (start < end && /\s/.test(paraText[start])) start++;
  while (end > start && /\s/.test(paraText[end - 1])) end--;

  if (end <= start) return null;
  return {
    start,
    end,
    text: paraText.slice(start, end),
  };
}

/**
 * Extracts all highlighted paragraph segments covered by the current DOM Selection
 * inside `passageEl`, along with a reliable bounding rect for positioning the popover.
 */
export function extractSelectionSegments(
  passageEl: HTMLElement,
  paragraphTextByKey: Map<string, string>,
): { segments: SelectionSegment[]; rect: DOMRect } | null {
  const sel = window.getSelection();
  if (!sel || sel.rangeCount === 0 || sel.isCollapsed) return null;

  const range = sel.getRangeAt(0);
  if (
    !passageEl.contains(range.commonAncestorContainer) &&
    !range.intersectsNode(passageEl)
  ) {
    return null;
  }

  const paraEls = passageEl.querySelectorAll<HTMLElement>('[data-para-text]');
  const segments: SelectionSegment[] = [];

  for (const el of paraEls) {
    const key = el.getAttribute('data-para-text');
    if (!key) continue;
    const paraText = paragraphTextByKey.get(key);
    if (!paraText) continue;

    let intersects = false;
    try {
      intersects = range.intersectsNode(el);
    } catch {
      intersects = false;
    }
    if (!intersects) continue;

    const offsets = getParagraphRangeOffsets(el, paraText, range);
    if (offsets) {
      segments.push({ key, ...offsets });
    }
  }

  if (segments.length === 0) return null;

  let rect = range.getBoundingClientRect();
  if (rect.width === 0 && rect.height === 0) {
    const rects = range.getClientRects();
    if (rects.length > 0) rect = rects[0];
  }

  return { segments, rect };
}

/**
 * Adds a highlight span into a sorted, non-overlapping list of spans for one paragraph,
 * merging any strictly overlapping spans while preserving notes.
 */
export function addHighlightSpan(
  existing: HighlightSpan[],
  incoming: HighlightSpan,
): HighlightSpan[] {
  const cleanNote = incoming.note?.trim().slice(0, MAX_NOTE_LENGTH) || undefined;
  const start = incoming.start;
  const end = incoming.end;
  if (end <= start) return existing;

  const overlapping: HighlightSpan[] = [];
  const untouched: HighlightSpan[] = [];

  for (const span of existing) {
    if (span.start < end && span.end > start) {
      overlapping.push(span);
    } else {
      untouched.push(span);
    }
  }

  if (overlapping.length === 0) {
    return [...untouched, { start, end, ...(cleanNote ? { note: cleanNote } : {}) }].sort(
      (a, b) => a.start - b.start,
    );
  }

  const mergedStart = Math.min(start, ...overlapping.map((s) => s.start));
  const mergedEnd = Math.max(end, ...overlapping.map((s) => s.end));
  const existingNote = overlapping
    .map((s) => s.note?.trim())
    .filter((n): n is string => Boolean(n))
    .join(' · ')
    .slice(0, MAX_NOTE_LENGTH);

  const mergedNote = cleanNote ?? (existingNote || undefined);

  return [
    ...untouched,
    { start: mergedStart, end: mergedEnd, ...(mergedNote ? { note: mergedNote } : {}) },
  ].sort((a, b) => a.start - b.start);
}

export function updateHighlightSpanNote(
  existing: HighlightSpan[],
  start: number,
  end: number,
  note: string,
): HighlightSpan[] {
  const cleanNote = note.trim().slice(0, MAX_NOTE_LENGTH) || undefined;
  return existing.map((span) => {
    if (span.start === start && span.end === end) {
      return cleanNote ? { start: span.start, end: span.end, note: cleanNote } : { start: span.start, end: span.end };
    }
    return span;
  });
}

export function removeHighlightSpan(
  existing: HighlightSpan[],
  start: number,
  end: number,
): HighlightSpan[] {
  return existing.filter((span) => !(span.start === start && span.end === end));
}

export function normalizeHighlightSpans(
  spans: HighlightSpan[],
  textLength: number,
): HighlightSpan[] {
  let result: HighlightSpan[] = [];
  for (const span of spans) {
    if (typeof span.start !== 'number' || typeof span.end !== 'number') continue;
    const start = Math.max(0, Math.min(textLength, Math.floor(span.start)));
    const end = Math.max(start, Math.min(textLength, Math.floor(span.end)));
    if (end <= start) continue;
    result = addHighlightSpan(result, { start, end, note: span.note });
  }
  return result;
}

/**
 * Serializes range-based highlights into `Record<string, string[]>` so
 * ExaminationScreen and legacy storage shapes remain 100% compatible.
 */
export function serializeHighlightSpans(
  spansMap: Record<string, HighlightSpan[]>,
): Record<string, string[]> {
  const out: Record<string, string[]> = {};
  for (const [key, spans] of Object.entries(spansMap)) {
    if (!spans || spans.length === 0) continue;
    out[key] = spans.map(
      (s) =>
        `${SPAN_PREFIX}${JSON.stringify({
          s: s.start,
          e: s.end,
          ...(s.note ? { n: s.note } : {}),
        })}`,
    );
  }
  return out;
}

/**
 * Hydrates `Record<string, HighlightSpan[]>` from either new `highlightSpans`,
 * serialized `__hl_span__:` entries, or legacy plain-string `highlights` + `highlightNotes`.
 */
export function hydrateHighlightSpans(
  variant: PublicMockReadingVariant,
  savedSpans?: Record<string, HighlightSpan[]>,
  legacyHighlights?: Record<string, string[]>,
  legacyNotes?: Record<string, string>,
): Record<string, HighlightSpan[]> {
  const paraTextByKey = new Map<string, string>();
  variant.parts.forEach((part, partIdx) => {
    part.passage.paragraphs.forEach((para, paraIdx) => {
      paraTextByKey.set(`${partIdx}-${paraIdx}`, para.text);
    });
  });

  const result: Record<string, HighlightSpan[]> = {};

  if (savedSpans && Object.keys(savedSpans).length > 0) {
    for (const [key, spans] of Object.entries(savedSpans)) {
      const text = paraTextByKey.get(key);
      if (!text || !Array.isArray(spans)) continue;
      const normalized = normalizeHighlightSpans(spans, text.length);
      if (normalized.length > 0) result[key] = normalized;
    }
    return result;
  }

  if (!legacyHighlights) return result;

  for (const [key, entries] of Object.entries(legacyHighlights)) {
    const text = paraTextByKey.get(key);
    if (!text || !Array.isArray(entries)) continue;
    let spans: HighlightSpan[] = [];
    for (const entry of entries) {
      if (typeof entry !== 'string' || !entry) continue;
      if (entry.startsWith(SPAN_PREFIX)) {
        try {
          const parsed = JSON.parse(entry.slice(SPAN_PREFIX.length)) as {
            s?: number;
            e?: number;
            n?: string;
          };
          if (typeof parsed.s === 'number' && typeof parsed.e === 'number') {
            spans = addHighlightSpan(spans, {
              start: Math.max(0, Math.min(text.length, parsed.s)),
              end: Math.max(0, Math.min(text.length, parsed.e)),
              note: typeof parsed.n === 'string' ? parsed.n : undefined,
            });
          }
        } catch {
          // ignore malformed entry
        }
      } else {
        const trimmed = entry.trim();
        if (!trimmed) continue;
        const idx = text.indexOf(trimmed);
        if (idx >= 0) {
          const note = legacyNotes?.[`${key}::${entry}`] ?? legacyNotes?.[`${key}::${trimmed}`];
          spans = addHighlightSpan(spans, {
            start: idx,
            end: idx + trimmed.length,
            note,
          });
        }
      }
    }
    if (spans.length > 0) result[key] = spans;
  }

  return result;
}
