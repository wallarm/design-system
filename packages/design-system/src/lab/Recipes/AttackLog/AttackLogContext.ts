import { createContext, type RefObject, use } from 'react';

export interface AttackLogContextValue {
  following: boolean;
  scrollToBottom: () => void;
  /** The viewport, which takes focus when the jump button leaves the page. */
  viewport: RefObject<HTMLDivElement | null>;
  stickRef: (el: HTMLElement | null) => (() => void) | undefined;
}

export const AttackLogContext = createContext<AttackLogContextValue | null>(null);

/** The row a viewport renders: where it sits and which it is. */
export const AttackLogRowContext = createContext<{
  index: number;
  start: number;
  count: number;
} | null>(null);

export function useAttackLog(part: string): AttackLogContextValue {
  const log = use(AttackLogContext);
  if (!log) throw new Error(`<${part}> must be inside <AttackLog>.`);
  return log;
}
