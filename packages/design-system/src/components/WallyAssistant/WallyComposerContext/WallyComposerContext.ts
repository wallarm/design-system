import { createContext } from 'react';

import type { WallyComposer } from '../hooks/useWallyComposer';

export const WallyComposerContext = createContext<WallyComposer | null>(null);
