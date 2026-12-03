/**
 * Site feedback: what is sent, and the junk the site refuses to send at all. This side only
 * keeps honest noise down (double clicks, a stuck key, a runaway script in one tab). It is not
 * a defence: anything here can be bypassed by calling the receiver directly, so the receiver
 * must check everything again (origin, schema, size, rate per IP). See apps/website/FEEDBACK.md.
 */

export interface FeedbackPayload {
  /** 4 Love it, 3 It's ok, 2 Not great, 1 Hate it. */
  score: number;
  /** Free text, trimmed and capped; absent when the reader left it empty. */
  comment?: string;
  /**
   * Path of the page the feedback is about, without the origin: `/components/button`. Absent
   * for general feedback: sent from the home page, or after the reader removed the page tag.
   */
  page?: string;
  /** Design-system version the site was built from. */
  version: string;
  theme: 'light' | 'dark';
  viewport: string;
  /** Milliseconds between opening the card and sending: a robot answers in none. */
  elapsedMs: number;
}

export const COMMENT_MAX = 1000;
/** A person needs at least this long to read the question and pick a score. */
export const MIN_ELAPSED_MS = 1500;
/** One submission per browser in this window, and no more than a handful a day. */
export const COOLDOWN_MS = 30_000;
export const DAILY_MAX = 5;

const STORAGE_KEY = 'wds-site-feedback';
const DAY_MS = 24 * 60 * 60 * 1000;

/** Collapses whitespace runs and caps the length; `undefined` when nothing is left. */
export function cleanComment(raw: string | undefined): string | undefined {
  const text = (raw ?? '').replace(/\s+/g, ' ').trim().slice(0, COMMENT_MAX);
  return text || undefined;
}

export type Refusal = 'too-fast' | 'cooldown' | 'daily-limit';

/** Why a submission should not be sent, or `null` when it may go. `sent` holds past send times. */
export function refusal(elapsedMs: number, sent: number[], now: number): Refusal | null {
  if (elapsedMs < MIN_ELAPSED_MS) return 'too-fast';
  const today = sent.filter(t => now - t < DAY_MS);
  if (today.some(t => now - t < COOLDOWN_MS)) return 'cooldown';
  if (today.length >= DAILY_MAX) return 'daily-limit';
  return null;
}

/** Past send times kept in this browser. Storage can be off (private window): then none. */
export function readSent(): number[] {
  try {
    const parsed: unknown = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? '[]');
    return Array.isArray(parsed) ? parsed.filter((t): t is number => typeof t === 'number') : [];
  } catch {
    return [];
  }
}

export function rememberSent(now: number): void {
  try {
    const recent = readSent().filter(t => now - t < DAY_MS);
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify([...recent, now]));
  } catch {
    // No storage: the receiver's own rate limit is the one that counts anyway.
  }
}
