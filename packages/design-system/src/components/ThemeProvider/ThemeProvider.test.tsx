import { afterEach, beforeEach, describe, expect, it, rs } from '@rstest/core';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { renderToString } from 'react-dom/server';

import { ThemeProvider } from './ThemeProvider';
import { useTheme } from './useTheme';

/**
 * Node 25+ ships a built-in global `localStorage` that is active by default
 * without a `--localstorage-file`, and it shadows jsdom's own working
 * implementation in this environment. That global exists (`typeof
 * localStorage === 'object'`) but every method throws
 * `TypeError: ... is not a function`, so a real Storage stub is needed for
 * the ThemeProvider persistence assertions below. The repo runs the Node of
 * `.nvmrc` (26), so this in-file stub is what keeps the suite working.
 * Scoped here via `rs.stubGlobal` rather than in the shared `rstest.setup.ts`,
 * since this suite is the only one that reads/writes `localStorage`.
 */
const createMemoryStorage = (): Storage => {
  const store = new Map<string, string>();
  return {
    getItem: (key: string) => (store.has(key) ? (store.get(key) as string) : null),
    setItem: (key: string, value: string) => {
      store.set(key, String(value));
    },
    removeItem: (key: string) => {
      store.delete(key);
    },
    clear: () => {
      store.clear();
    },
    key: (index: number) => Array.from(store.keys())[index] ?? null,
    get length() {
      return store.size;
    },
  } as Storage;
};

const FrameStyleProbe = () => {
  const { frameStyle, setFrameStyle } = useTheme();
  return (
    <button type='button' onClick={() => setFrameStyle('branded')}>
      {frameStyle}
    </button>
  );
};

const ThemeProbe = () => {
  const { theme, setTheme } = useTheme();
  return (
    <button type='button' onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')}>
      {theme}
    </button>
  );
};

describe('ThemeProvider transition suppression', () => {
  const frames = new Map<number, FrameRequestCallback>();
  let frameId = 0;

  beforeEach(() => {
    rs.stubGlobal('localStorage', createMemoryStorage());
    document.documentElement.setAttribute('data-theme', 'light');
    frames.clear();
    rs.spyOn(window, 'requestAnimationFrame').mockImplementation(callback => {
      frames.set(++frameId, callback);
      return frameId;
    });
    rs.spyOn(window, 'cancelAnimationFrame').mockImplementation(id => {
      frames.delete(id);
    });
  });

  afterEach(() => {
    rs.restoreAllMocks();
    rs.unstubAllGlobals();
    document.documentElement.removeAttribute('data-theme-changing');
  });

  it('suppresses transitions during the palette change and restores them next frame', () => {
    const root = document.documentElement;
    render(
      <ThemeProvider>
        <ThemeProbe />
      </ThemeProvider>,
    );
    expect(root).not.toHaveAttribute('data-theme-changing');
    expect(frames.size).toBe(0);

    fireEvent.click(screen.getByRole('button'));
    expect(root).toHaveAttribute('data-theme', 'dark');
    expect(root).toHaveAttribute('data-theme-changing');
    expect(localStorage.getItem('wasd-theme')).toBe('dark');
    expect(frames.size).toBe(1);

    act(() => frames.forEach(callback => callback(0)));
    expect(root).not.toHaveAttribute('data-theme-changing');
  });

  it('cancels the previous cleanup when toggled again before the next frame', () => {
    render(
      <ThemeProvider>
        <ThemeProbe />
      </ThemeProvider>,
    );
    fireEvent.click(screen.getByRole('button'));
    fireEvent.click(screen.getByRole('button'));

    expect(window.cancelAnimationFrame).toHaveBeenCalledTimes(1);
    expect(frames.size).toBe(1);
    expect(document.documentElement).toHaveAttribute('data-theme', 'light');
    expect(document.documentElement).toHaveAttribute('data-theme-changing');
    act(() => frames.forEach(callback => callback(0)));
    expect(document.documentElement).not.toHaveAttribute('data-theme-changing');
  });

  it('removes suppression and cancels the frame when unmounted during a switch', () => {
    const { unmount } = render(
      <ThemeProvider>
        <ThemeProbe />
      </ThemeProvider>,
    );
    fireEvent.click(screen.getByRole('button'));
    unmount();

    expect(frames.size).toBe(0);
    expect(document.documentElement).not.toHaveAttribute('data-theme-changing');
  });

  it('does not suppress entry transitions on the first theme assignment', () => {
    document.documentElement.removeAttribute('data-theme');
    render(
      <ThemeProvider>
        <ThemeProbe />
      </ThemeProvider>,
    );

    expect(document.documentElement).toHaveAttribute('data-theme', 'light');
    expect(document.documentElement).not.toHaveAttribute('data-theme-changing');
    expect(frames.size).toBe(0);
  });
});

describe('ThemeProvider frame style', () => {
  beforeEach(() => {
    rs.stubGlobal('localStorage', createMemoryStorage());
    document.documentElement.removeAttribute('data-frame-style');
  });

  afterEach(() => {
    rs.unstubAllGlobals();
  });

  it('defaults to neutral and writes it on <html>', () => {
    render(
      <ThemeProvider>
        <FrameStyleProbe />
      </ThemeProvider>,
    );

    expect(screen.getByRole('button')).toHaveTextContent('neutral');
    expect(document.documentElement).toHaveAttribute('data-frame-style', 'neutral');
  });

  it('switches to branded and remembers the choice', () => {
    render(
      <ThemeProvider>
        <FrameStyleProbe />
      </ThemeProvider>,
    );

    fireEvent.click(screen.getByRole('button'));

    expect(screen.getByRole('button')).toHaveTextContent('branded');
    expect(document.documentElement).toHaveAttribute('data-frame-style', 'branded');
    expect(localStorage.getItem('wasd-frame-style')).toBe('branded');
  });

  it('restores a stored choice on mount', () => {
    localStorage.setItem('wasd-frame-style', 'branded');

    render(
      <ThemeProvider>
        <FrameStyleProbe />
      </ThemeProvider>,
    );

    expect(document.documentElement).toHaveAttribute('data-frame-style', 'branded');
  });

  it('ignores an unknown stored value and uses the default', () => {
    localStorage.setItem('wasd-frame-style', 'Branded');

    render(
      <ThemeProvider>
        <FrameStyleProbe />
      </ThemeProvider>,
    );

    expect(screen.getByRole('button')).toHaveTextContent('neutral');
    expect(document.documentElement).toHaveAttribute('data-frame-style', 'neutral');
  });

  it('uses defaultFrameStyle until the user picks one', () => {
    render(
      <ThemeProvider defaultFrameStyle='branded'>
        <FrameStyleProbe />
      </ThemeProvider>,
    );

    expect(screen.getByRole('button')).toHaveTextContent('branded');
  });

  it('persists under a custom storage key', () => {
    render(
      <ThemeProvider frameStyleStorageKey='custom-frame-style'>
        <FrameStyleProbe />
      </ThemeProvider>,
    );

    fireEvent.click(screen.getByRole('button'));

    expect(localStorage.getItem('custom-frame-style')).toBe('branded');
    expect(localStorage.getItem('wasd-frame-style')).toBeNull();
  });

  it('renders on the server without localStorage', () => {
    rs.stubGlobal('localStorage', undefined);

    try {
      const html = renderToString(
        <ThemeProvider defaultTheme='dark'>
          <span>x</span>
        </ThemeProvider>,
      );

      expect(html).toContain('x');
    } finally {
      rs.stubGlobal('localStorage', createMemoryStorage());
    }
  });
});
