import { onTestFinished, rs } from '@rstest/core';
import { isAgentEvent } from '@wallarm-org/behaviors/agent';

/**
 * Mirrors how analytics SDKs (GTM, Amplitude, in-house) capture clicks: a
 * document-level listener walks up from `event.target` via `closest()` to find
 * the nearest `[data-analytics-id]` ancestor. Returns a spy that receives the
 * resolved id every time a user click registers under one. A click the agent
 * bridge makes is skipped (`isAgentEvent`): agent steps report through
 * `wds:agent-action` instead. Auto-cleans up after the current test via
 * `onTestFinished`.
 */
export const captureAnalyticsClicks = (): ReturnType<typeof rs.fn<(id: string) => void>> => {
  const spy = rs.fn<(id: string) => void>();
  const listener: EventListener = e => {
    // Not `!e.isTrusted`: user-event clicks are untrusted too.
    if (isAgentEvent(e)) return;
    const id = (e.target as Element)
      .closest('[data-analytics-id]')
      ?.getAttribute('data-analytics-id');
    if (id) spy(id);
  };
  document.addEventListener('click', listener);
  onTestFinished(() => document.removeEventListener('click', listener));
  return spy;
};
