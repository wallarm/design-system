import { describe, expect, it } from '@rstest/core';

import { mergeProps } from './mergeProps';

const fakeEvent = () => ({
  defaultPrevented: false,
  preventDefault() {
    this.defaultPrevented = true;
  },
});

describe('mergeProps', () => {
  it('runs user handler first and skips built-in when user prevented default', () => {
    const calls: string[] = [];
    const run = (preventInUser: boolean) => {
      const merged = mergeProps(
        { onClick: () => calls.push('built-in') },
        {
          onClick: (event: ReturnType<typeof fakeEvent>) => {
            calls.push('user');
            if (preventInUser) event.preventDefault();
          },
        },
      );
      const { onClick } = merged;
      if (typeof onClick !== 'function') throw new Error('No merged onClick');
      onClick(fakeEvent());
    };

    run(false);
    expect(calls).toEqual(['user', 'built-in']);
    calls.length = 0;
    run(true);
    expect(calls).toEqual(['user']);
  });

  it('concatenates className and merges style with user winning', () => {
    const merged = mergeProps(
      { className: 'kernel', style: { color: 'red', margin: 0 } },
      { className: 'consumer', style: { color: 'blue' } },
    );
    expect(merged.className).toBe('consumer kernel');
    expect(merged.style).toEqual({ color: 'blue', margin: 0 });
    expect(mergeProps({ className: 'kernel' }, {}).className).toBe('kernel');
  });

  it('keeps author-owned and consumer data-* attributes', () => {
    const merged = mergeProps(
      { 'aria-label': 'y', role: 'tab', 'data-slot': 'tabs-tab', id: 'kernel' },
      {
        'aria-label': 'x',
        role: 'link',
        'data-analytics-id': 'A',
        'data-slot': 'mine',
        id: 'own',
      },
    );
    expect(merged).toEqual({
      'aria-label': 'x',
      role: 'tab',
      'data-analytics-id': 'A',
      'data-slot': 'tabs-tab',
      id: 'own',
    });
  });

  it('lets the consumer win for author-owned attributes in React camel case', () => {
    const merged = mergeProps(
      { autoComplete: 'current-password', spellCheck: 'false', inputMode: 'text' },
      { autoComplete: 'new-password', spellCheck: true },
    );
    expect(merged).toEqual({ autoComplete: 'new-password', spellCheck: true, inputMode: 'text' });
  });

  it('calls both refs and honors cleanup returns', () => {
    const calls: string[] = [];
    const object: { current: unknown } = { current: null };
    const merged = mergeProps(
      {
        ref: (node: unknown) => {
          calls.push(`built-in ${String(node)}`);
          return () => calls.push('built-in cleanup');
        },
      },
      { ref: object },
    );
    const { ref } = merged;
    if (typeof ref !== 'function') throw new Error('No merged ref');
    const cleanup: unknown = ref('el');
    if (typeof cleanup !== 'function') throw new Error('No ref cleanup');
    expect(object.current).toBe('el');
    cleanup();
    expect(object.current).toBe(null);
    expect(calls).toEqual(['built-in el', 'built-in cleanup']);
  });
});
