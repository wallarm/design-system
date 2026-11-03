import { createContext } from 'react';

import type { CommandContextValue } from './types';

export const CommandContext = createContext<CommandContextValue | null>(null);
