import { type FC, type ReactNode, useEffect, useLayoutEffect, useMemo, useState } from 'react';

import { ThemeProviderContext } from './ThemeProviderContext';
import type { FrameStyle, Theme } from './types';

interface ThemeProviderProps {
  children: ReactNode;
  defaultTheme?: Theme;
  storageKey?: string;
  /** Frame style used until the user picks one. */
  defaultFrameStyle?: FrameStyle;
  frameStyleStorageKey?: string;
}

export const ThemeProvider: FC<ThemeProviderProps> = ({
  children,
  defaultTheme = 'light',
  storageKey = 'wasd-theme',
  defaultFrameStyle = 'neutral',
  frameStyleStorageKey = 'wasd-frame-style',
  ...props
}) => {
  const [theme, setTheme] = useState<Theme>(() => {
    if (typeof localStorage === 'undefined') return defaultTheme;
    return (localStorage.getItem(storageKey) as Theme) || defaultTheme;
  });
  const [frameStyle, setFrameStyle] = useState<FrameStyle>(() => {
    if (typeof localStorage === 'undefined') return defaultFrameStyle;
    const stored = localStorage.getItem(frameStyleStorageKey);
    return stored === 'neutral' || stored === 'branded' ? stored : defaultFrameStyle;
  });

  useLayoutEffect(() => {
    const root = window.document.documentElement;
    const previousTheme = root.getAttribute('data-theme');
    if (previousTheme === theme) return;

    // Initial setup has no previous palette to transition from.
    if (previousTheme === null) {
      root.setAttribute('data-theme', theme);
      return;
    }

    root.setAttribute('data-theme-changing', '');
    root.setAttribute('data-theme', theme);
    // Commit the new palette with transitions disabled before the next frame
    // restores them; otherwise the browser can coalesce both attribute changes.
    window.getComputedStyle(root).getPropertyValue('transition-property');
    const frame = window.requestAnimationFrame(() => {
      root.removeAttribute('data-theme-changing');
    });

    return () => {
      window.cancelAnimationFrame(frame);
      root.removeAttribute('data-theme-changing');
    };
  }, [theme]);

  // On <html> like the theme, so every micro-frontend in the document picks the style up.
  useEffect(() => {
    window.document.documentElement.setAttribute('data-frame-style', frameStyle);
  }, [frameStyle]);

  const value = useMemo(
    () => ({
      theme,
      setTheme: (theme: Theme) => {
        localStorage.setItem(storageKey, theme);
        setTheme(theme);
      },
      frameStyle,
      setFrameStyle: (frameStyle: FrameStyle) => {
        localStorage.setItem(frameStyleStorageKey, frameStyle);
        setFrameStyle(frameStyle);
      },
    }),
    [theme, storageKey, frameStyle, frameStyleStorageKey],
  );

  return (
    <ThemeProviderContext.Provider {...props} value={value}>
      {children}
    </ThemeProviderContext.Provider>
  );
};

ThemeProvider.displayName = 'ThemeProvider';
