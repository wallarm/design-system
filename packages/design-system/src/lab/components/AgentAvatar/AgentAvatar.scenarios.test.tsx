// The scenarios of components/AgentAvatar/AgentAvatar.e2e.ts on the lab stories, under the same
// titles, with the engine's clock faked. The animation-frame and perf ones measure a real frame
// loop, so they run in `lab:a11y`.
import { afterEach, beforeEach, describe, expect, it, rs } from '@rstest/core';
import { act, fireEvent, screen } from '@testing-library/react';
import { RUNTIME_KEY } from '../../../lib/agent-characters/runtime';
import { renderStory } from '../../testing/labStory';
import * as Stories from './AgentAvatar.stories';

const fresh = () => {
  delete (globalThis as Record<symbol, unknown>)[RUNTIME_KEY];
};
const advance = (ms: number) =>
  act(() => {
    rs.advanceTimersByTime(ms);
  });

beforeEach(() => {
  fresh();
  rs.useFakeTimers({
    toFake: [
      'setTimeout',
      'clearTimeout',
      'requestAnimationFrame',
      'cancelAnimationFrame',
      'performance',
    ],
  });
});
afterEach(() => {
  rs.useRealTimers();
  fresh();
});

describe('Interactions', () => {
  it('Should return to the state when the Done beat is played', () => {
    renderStory(Stories.Beats);
    const avatar = screen.getByTestId('agent-avatar-beats-wally');
    advance(100);
    fireEvent.click(screen.getByTestId('agent-avatar-beats-done'));
    expect(avatar).toHaveAttribute('data-state', 'done');
    advance(2200);
    expect(screen.getByTestId('agent-avatar-beats-ended')).toHaveTextContent('done ended');
    expect(avatar).toHaveAttribute('data-state', 'idle');
  });

  it('Should land in On duty when Activate is clicked', () => {
    renderStory(Stories.Activation);
    const avatar = screen.getByTestId('agent-avatar-activation-bard');
    advance(200);
    fireEvent.click(screen.getByTestId('agent-avatar-activation-toggle'));
    expect(avatar).toHaveAttribute('data-state', 'power');
    advance(1200);
    expect(avatar).toHaveAttribute('data-state', 'idle');
    expect(avatar).not.toHaveAttribute('data-veiled');
  });
});

describe('Accessibility', () => {
  it('Should be decorative via aria-hidden when unlabelled', () => {
    renderStory(Stories.Basic, Stories.Basic.args);
    expect(screen.getByTestId('agent-avatar')).toHaveAttribute('aria-hidden', 'true');
  });
});
