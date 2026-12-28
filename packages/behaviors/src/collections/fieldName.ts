// Ported from UI SDK (vercel-labs/ui, 64223f12), Apache-2.0; modified.
// Ours: ids come from `view.id`, so `bindFieldName` takes the label part's id and `listName` the
// slot id builder (an `ids` option renames them); `later` is a `queueMicrotask`.
import { labelElements } from '../kernel/accessibleName';
import type { Store } from '../kernel/types';

// How the field is named when no label part names it. A list labelled by the
// input itself would be named by the text typed in it.
type FieldName = { labelledBy: string } | { label: string } | null;

function fieldNameOf(el: HTMLElement, labelId: string): FieldName {
  const labelledBy = el.getAttribute('aria-labelledby');
  if (labelledBy && labelledBy !== labelId) {
    return { labelledBy };
  }
  const labels = labelElements(el)
    .map(label => label.id)
    .filter(Boolean);
  if (labels.length) {
    return { labelledBy: labels.join(' ') };
  }
  const label = el.getAttribute('aria-label');
  return label ? { label } : null;
}

// A microtask later, like the flags parts set when they bind: in Vue a list
// hydrating after a synchronous write keeps the server's attributes. Read
// again as the name changes, since a Field names its control only once it binds.
function bindFieldName(
  el: HTMLElement,
  store: Store<{ fieldName: FieldName }>,
  labelId: string,
): () => void {
  const read = () =>
    queueMicrotask(() => {
      const next = fieldNameOf(el, labelId);
      if (JSON.stringify(next) !== JSON.stringify(store.get().fieldName)) {
        store.set({ fieldName: next });
      }
    });
  read();
  const observer = typeof MutationObserver === 'undefined' ? undefined : new MutationObserver(read);
  observer?.observe(el, { attributeFilter: ['aria-labelledby', 'aria-label'] });
  return () => observer?.disconnect();
}

type ListNameState = { labeled?: boolean; fieldName: FieldName };

// The label names the list, or else what names the field.
function listName(
  state: ListNameState,
  id: (slot: string) => string,
): { 'aria-labelledby': string | undefined; 'aria-label': string | undefined } {
  const named = state.labeled ? null : state.fieldName;
  return {
    'aria-labelledby': state.labeled
      ? id('label')
      : named && 'label' in named
        ? undefined
        : (named?.labelledBy ?? id('input')),
    'aria-label': named && 'label' in named ? named.label : undefined,
  };
}

export { bindFieldName, type FieldName, type ListNameState, listName };
