// Ported from UI SDK (vercel-labs/ui, c0159a7b), Apache-2.0; modified.
// The toolbar's roving scope, for the toggles inside.
// UI SDK's toolbar-context.ts: apart from the toolbar, so a toggle joins one without bundling it.
import { createContext, useContext } from 'react';

import type { RovingScope } from '../behaviors/focus-and-keys/rovingScope';

/**
 * The roving scope around a part: a `ToolbarRoot`'s (a disabled `ToolbarGroup`'s is disabled),
 * `undefined` elsewhere and inside a `ToolbarItem`. `ToggleRoot`, `ToggleGroupRoot` and
 * `RadioGroupRoot` join it.
 * @experimental
 */
export const RovingScopeContext = createContext<RovingScope | undefined>(undefined);

/**
 * The roving scope of the toolbar around (disabled inside a disabled `ToolbarGroup`), or
 * `undefined` outside one. `ToggleRoot`, `ToggleGroupRoot` and `RadioGroupRoot` join it on their
 * own; pass it as `scope` to a member of your own primitive (UI SDK `useToolbarScope`).
 * @experimental
 */
export const useToolbarScope = (): RovingScope | undefined => useContext(RovingScopeContext);
