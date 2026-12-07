import { createParts } from '@wallarm-org/behaviors/react';
import { splitter } from './splitterPrimitive';

export const SplitterParts = createParts(splitter, { root: 'div', panel: 'div', separator: 'div' });
