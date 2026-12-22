import type { FC, ReactNode } from 'react';

import type { WallyComposer } from '../hooks/useWallyComposer';
import { WallyComposerContext } from './WallyComposerContext';

export interface WallyComposerProviderProps {
  value: WallyComposer;
  children: ReactNode;
}

/** Shares one composer with custom parts (`input`, `footerStart`, …). `WallyAssistant` provides it. */
export const WallyComposerProvider: FC<WallyComposerProviderProps> = ({ value, children }) => (
  <WallyComposerContext.Provider value={value}>{children}</WallyComposerContext.Provider>
);

WallyComposerProvider.displayName = 'WallyComposerProvider';
