import { describe, expect, it } from '@rstest/core';
import { lookParity } from './lookParity';
import type { Equals } from './typeEquals';

describe('lookParity', () => {
  it('returns an empty report for identical trees', () => {
    const tree = (
      <div data-slot='tabs' className='flex gap-4' data-orientation='horizontal'>
        <button
          type='button'
          data-slot='tabs-trigger'
          data-testid='t--one'
          className='px-2 py-1'
          aria-selected='true'
          data-state='active'
        >
          One
        </button>
        <button
          type='button'
          data-slot='tabs-trigger'
          data-testid='t--two'
          className='py-1 px-2'
          aria-selected='false'
          data-state='inactive'
        >
          Two
        </button>
      </div>
    );
    expect(lookParity(tree, tree)).toBe('');
  });

  it('ignores class order and attributes DS CSS does not select on', () => {
    expect(
      lookParity(
        <div data-slot='box' className='a b' id='lab-1' />,
        <div data-slot='box' className='b  a' id='ark-1' data-part='root' data-scope='tabs' />,
      ),
    ).toBe('');
  });

  it('names the slot and both class lists when a class differs', () => {
    const report = lookParity(
      <div data-slot='root'>
        <span data-slot='label' className='text-sm font-medium' />
      </div>,
      <div data-slot='root'>
        <span data-slot='label' className='text-xs font-medium' />
      </div>,
    );
    expect(report).toContain('label');
    expect(report).toContain('font-medium text-sm');
    expect(report).toContain('font-medium text-xs');
    expect(report).not.toContain('root');
  });

  it('reports a differing state attribute on a repeated slot by its test id', () => {
    const report = lookParity(
      <div>
        <i data-slot='item' data-testid='x--a' data-state='open' />
        <i data-slot='item' data-testid='x--b' data-state='closed' />
      </div>,
      <div>
        <i data-slot='item' data-testid='x--a' data-state='open' />
        <i data-slot='item' data-testid='x--b' data-state='open' />
      </div>,
    );
    expect(report).toContain('item[x--b]');
    expect(report).toContain('data-state');
    expect(report).not.toContain('x--a');
  });

  it('reports a slot missing on either side', () => {
    const report = lookParity(
      <div data-slot='root'>
        <span data-slot='indicator' />
      </div>,
      <div data-slot='root'>
        <span data-slot='control' />
      </div>,
    );
    expect(report).toMatch(/indicator.*missing in ark/);
    expect(report).toMatch(/control.*missing in lab/);
  });

  it('skips ignored slots', () => {
    expect(
      lookParity(
        <div data-slot='root'>
          <span data-slot='extra' />
        </div>,
        <div data-slot='root' />,
        {
          ignoreSlots: ['extra'],
        },
      ),
    ).toBe('');
  });
});

describe('Equals', () => {
  it('is true only for identical types', () => {
    const same: Equals<{ a: string }, { a: string }> = true;
    const optional: Equals<{ a?: string }, { a: string | undefined }> = false;
    // @ts-expect-error a wider type is not equal
    const wider: Equals<string, string | null> = true;
    expect([same, optional, wider]).toEqual([true, false, true]);
  });
});
