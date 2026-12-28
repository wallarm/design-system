// Real-browser check of the toast ghosts: jsdom keeps `inset` whole, Chromium splits it into
// `top` / `right` / `bottom` / `left`, so only here does removing a longhand erase a side.

import { useSyncExternalStore } from 'react';

import { afterEach, describe, expect, it } from '@rstest/core';
import { act, cleanup, render, screen } from '@testing-library/react';

import { createToastStore, type ToastStore } from '../../../primitives/toast/toaster';
import { query } from '../../../tests/dom';
import { ToastRegion, ToastRoot } from './ToastRegion';

function Region({ store }: { store: ToastStore }) {
  const toasts = useSyncExternalStore(store.subscribe, store.toasts, store.toasts);
  return (
    <ToastRegion store={store}>
      {toasts.map(toast => (
        <ToastRoot key={toast.id} value={toast.id} data-testid={toast.id}>
          <div className='h-40 w-200'>{toast.id}</div>
        </ToastRoot>
      ))}
    </ToastRegion>
  );
}

afterEach(cleanup);

describe('toast ghosts in a browser', () => {
  it('the `before` ghost covers the toast on every side, open and closing', () => {
    const store = createToastStore();
    render(<Region store={store} />);
    act(() => {
      store.create({ id: 'a', type: 'info', duration: 60_000, content: {} });
    });
    const toast = screen.getByTestId('a');
    const before = query(toast, ':scope > [data-ghost=before]', HTMLElement);
    const sides = () =>
      ['top', 'right', 'bottom', 'left'].map(side => before.style.getPropertyValue(side));
    expect(sides()).toEqual(['0px', '0px', '0px', '0px']);
    act(() => store.dismiss('a'));
    expect(sides()).toEqual(['0px', '0px', '0px', '0px']);
  });
});
