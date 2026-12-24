import { afterEach, describe, expect, it, rs } from '@rstest/core';
import { renderHook, waitFor } from '@testing-library/react';

import { loadGamePlugins } from './game-plugins';
import type { SweepEngine } from './index';
import { useGame } from './useGame';

rs.mock('./game-plugins', () => ({ loadGamePlugins: rs.fn() }));

const createEngine = (): SweepEngine => ({
  start: rs.fn(),
  stop: rs.fn(),
  setOptions: rs.fn(),
  renderStatic: rs.fn(),
  resize: rs.fn(),
  setGameActive: rs.fn(),
  catchAt: rs.fn(() => false),
  setMode: rs.fn(),
  startRound: rs.fn(),
  exitGame: rs.fn(),
  setCannonDir: rs.fn(),
  setFiring: rs.fn(),
  onStats: rs.fn(),
  setExclusion: rs.fn(),
  celebrate: rs.fn(),
  setSound: rs.fn(),
  setPlugins: rs.fn(),
});

describe('useGame', () => {
  afterEach(() => {
    rs.restoreAllMocks();
  });

  it('warns and keeps the engine without plugins when they fail to load', async () => {
    const error = new Error('chunk load failed');
    rs.mocked(loadGamePlugins).mockRejectedValue(error);
    const warn = rs.spyOn(console, 'warn').mockImplementation(() => {});
    const unhandled = rs.fn();
    process.on('unhandledRejection', unhandled);

    try {
      const canvasRef = { current: null };
      const engine = createEngine();
      const { result } = renderHook(() => useGame({ game: true, isHalftone: true, canvasRef }));
      result.current.onEngineCreated(engine);

      await waitFor(() => expect(warn).toHaveBeenCalledTimes(2));
      await new Promise(resolve => setTimeout(resolve, 0));

      expect(warn).toHaveBeenCalledWith(expect.stringContaining('game plugins failed'), error);
      expect(engine.setPlugins).not.toHaveBeenCalled();
      expect(unhandled).not.toHaveBeenCalled();
    } finally {
      process.off('unhandledRejection', unhandled);
      warn.mockRestore();
    }
  });
});
