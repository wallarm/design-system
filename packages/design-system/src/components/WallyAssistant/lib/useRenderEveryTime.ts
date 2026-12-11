'use no memo';

/**
 * Calls `render` on every render of the caller — never memoized.
 *
 * This file opts out of the React Compiler on purpose. The chat views call a
 * consumer callback (`renderPart`, `renderMessageActions`, `renderStepContent`) as a
 * plain function during render, because `undefined` from it means "use the
 * default node" and the view must see that value. Inside a compiled component
 * the call would be cached in a memo scope and skipped whenever the scope's
 * inputs look unchanged, leaving whatever the callback reads stale. A hook
 * call itself is never skipped by the compiler, so routing the callback
 * through this uncompiled hook keeps it running every render.
 */
export const useRenderEveryTime = <V>(render: () => V): V => render();
