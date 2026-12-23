import { StrictMode } from 'react';

import { describe, expect, it, rs } from '@rstest/core';
import { act, renderHook } from '@testing-library/react';

import { useLineChartZoomState } from './useLineChartZoomState';

const data = [{ x: 'a' }, { x: 'b' }, { x: 'c' }];

describe('useLineChartZoomState', () => {
  it('calls onZoomChange once per confirm in StrictMode', () => {
    const onZoomChange = rs.fn();
    const onZoomChangeRef = { current: onZoomChange };
    const { result } = renderHook(
      () => useLineChartZoomState({ data, xKey: 'x', onZoomChangeRef }),
      { wrapper: StrictMode },
    );

    act(() => result.current.startDrag(0, 0, 0));
    act(() => result.current.updateDrag(2, 10, 0));
    act(() => result.current.endDrag());
    expect(result.current.pending?.range).toEqual({ fromIndex: 0, toIndex: 2, from: 'a', to: 'c' });

    act(() => result.current.confirmZoom());

    expect(onZoomChange).toHaveBeenCalledTimes(1);
    expect(onZoomChange).toHaveBeenCalledWith({ fromIndex: 0, toIndex: 2, from: 'a', to: 'c' });
    expect(result.current.pending).toBeNull();
  });
});
