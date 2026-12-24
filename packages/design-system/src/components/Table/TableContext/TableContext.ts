import { createContext } from 'react';

import type { TableContextValue } from './types';

// The row type is erased here and restored by `useTableContext<T>()`.
// oxlint-disable-next-line typescript/no-explicit-any -- generic row type erased at the context boundary
export const TableContext = createContext<TableContextValue<any> | null>(null);
