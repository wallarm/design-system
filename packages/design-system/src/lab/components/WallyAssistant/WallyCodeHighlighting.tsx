// components/WallyAssistant/parts/WallyCodeHighlighting.tsx on the lab twins: only the import lines change.
import type { FC, ReactNode } from 'react';

import {
  AdapterContext,
  type AdapterContextValue,
} from '../../../components/CodeSnippet/CodeSnippetContext';
import { type HighlightResult, loadPrismAdapter, plainAdapter, useAdapter } from '../CodeSnippet';

// Prism takes any language at run time: one it has no grammar for comes back plain. Its type names
// only the listed ones; the method syntax here takes it as it runs (aliases such as `js` included).
interface AnyLanguageAdapter {
  highlight(code: string, language: string): Promise<HighlightResult>;
  getSupportedLanguages(): readonly string[];
}

let prism: AnyLanguageAdapter | undefined;
/** Prism behind a stable adapter: the lazy chunk loads on the first highlight of a closed fence (an open
 *  fence renders as 'text', which stays on the plain adapter). Unknown languages come back plain. */
const LAZY_PRISM: AdapterContextValue = {
  adapter: {
    name: 'prism',
    highlight: async (code, language) => {
      if (language === 'text') return plainAdapter.highlight(code, language);
      prism ??= await loadPrismAdapter();
      return prism.highlight(code, language);
    },
    getSupportedLanguages: () => prism?.getSupportedLanguages() ?? [],
  },
};

export interface WallyCodeHighlightingProps {
  children: ReactNode;
}

/** Code-block highlighting for a Wally layout: a lazy Prism adapter unless an outer
 *  `CodeSnippetAdapterProvider` supplies one (that one wins). */
export const WallyCodeHighlighting: FC<WallyCodeHighlightingProps> = ({ children }) => {
  // ponytail: an outer lazy provider reads as null until its adapter resolves, so Prism covers that window
  // (and may load once); it is the same provider node either way, so nothing remounts.
  const outerAdapter = useAdapter();
  return (
    <AdapterContext.Provider value={outerAdapter ?? LAZY_PRISM}>{children}</AdapterContext.Provider>
  );
};

WallyCodeHighlighting.displayName = 'WallyCodeHighlighting';
