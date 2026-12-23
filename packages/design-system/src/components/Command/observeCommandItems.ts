import type { RefObject } from 'react';

type IndexListener = (index: number) => void;

interface ListObservation {
  observer: MutationObserver;
  listeners: Map<RefObject<HTMLElement | null>, IndexListener>;
  indices: Map<HTMLElement, number>;
  update: () => void;
}

// All groups in a command share one list and one observer, including memoized items.
const observations = new WeakMap<HTMLElement, ListObservation>();

export const observeCommandItems = (
  list: HTMLElement,
  item: RefObject<HTMLElement | null>,
  listener: IndexListener,
) => {
  let observation = observations.get(list);
  if (!observation) {
    const listeners = new Map<RefObject<HTMLElement | null>, IndexListener>();
    const indices = new Map<HTMLElement, number>();
    const update = () => {
      indices.clear();
      list
        .querySelectorAll<HTMLElement>('[data-search-item]:not([disabled])')
        .forEach((node, index) => {
          indices.set(node, index);
        });
      for (const [ref, notify] of listeners) {
        notify(ref.current ? (indices.get(ref.current) ?? -1) : -1);
      }
    };
    const observer = new MutationObserver(update);
    observer.observe(list, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['disabled'],
    });
    observation = { observer, listeners, indices, update };
    observations.set(list, observation);
    update();
  } else if (observation.observer.takeRecords().length) {
    // A newly mounted item can subscribe before the pending mutation callback runs.
    observation.update();
  }
  observation.listeners.set(item, listener);
  listener(item.current ? (observation.indices.get(item.current) ?? -1) : -1);

  const current = observation;
  return () => {
    current.listeners.delete(item);
    if (!current.listeners.size) {
      current.observer.disconnect();
      observations.delete(list);
    }
  };
};
