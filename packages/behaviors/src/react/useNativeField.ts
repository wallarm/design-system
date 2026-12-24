import { useState } from 'react';

import type { TextControl } from '../kernel/writeValue';
import { nativeField } from '../primitives/nativeField/nativeFieldPrimitive';
import { usePrimitive } from './usePrimitive';

/**
 * Joins a plain `<input>` or `<textarea>` to the kernel (the `nativeField` primitive), so the agent
 * bridge sees it. Returns a stable ref callback; the markup does not change.
 * @experimental
 */
export function useNativeField(): (el: TextControl | null) => void {
  const { instance } = usePrimitive(nativeField, {});
  const [ref] = useState(() => (el: TextControl | null) => {
    if (!el) return;
    const unbind = instance.api.bind(el);
    instance.parts.set('root:', { slot: 'root', key: '', props: {}, el });
    return () => {
      if (instance.parts.get('root:')?.el === el) instance.parts.delete('root:');
      unbind();
    };
  });
  return ref;
}
