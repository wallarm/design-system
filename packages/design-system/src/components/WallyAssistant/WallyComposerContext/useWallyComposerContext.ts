import { useContext } from 'react';

import type { WallyComposer } from '../hooks/useWallyComposer';
import { WallyComposerContext } from './WallyComposerContext';

/** The panel's composer, inside `WallyAssistant` slots or a `WallyComposerProvider`. */
export const useWallyComposerContext = (): WallyComposer => {
  const composer = useContext(WallyComposerContext);
  if (!composer) {
    throw new Error(
      'useWallyComposerContext must be used inside WallyAssistant or WallyComposerProvider',
    );
  }
  return composer;
};
