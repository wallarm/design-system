import { describe, expect, it } from '@rstest/core';

import * as DS from '../../index';
import * as Entry from './index';

const NAMES = [
  'WallySuggestions',
  'WallyContextChip',
  'WallyPermissionsMenu',
  'WallyCodeHighlighting',
  'useWallyComposer',
  'useWallyComposerContext',
  'WallyComposerProvider',
  'useApprovalDockFocus',
  'useChatLabels',
] as const;

describe('WallyAssistant public exports (WDS-211)', () => {
  it.each(NAMES)('%s is exported from the package root and the WallyAssistant entry', name => {
    expect((DS as Record<string, unknown>)[name]).toBeDefined();
    expect((Entry as Record<string, unknown>)[name]).toBeDefined();
  });
});
