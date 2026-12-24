import { describe, expect, it, rs } from '@rstest/core';
import { act } from '@testing-library/react';
import { createPortal } from 'react-dom';

import * as Ark from '../../components/DropdownMenu';
import * as Lab from '../components/DropdownMenu';
import { lookParity } from './lookParity';
import type { Equals } from './typeEquals';

describe('lookParity', () => {
  it('look parity leaves no Zag dismissable warning and no act() warning', async () => {
    // The lab DropdownMenu Basic parity, open: Zag sets up its dismissable layer a frame later.
    const basic = (K: typeof Lab | typeof Ark) => (
      <K.DropdownMenu open>
        <K.DropdownMenuTrigger>Open</K.DropdownMenuTrigger>
        <K.DropdownMenuContent>
          <K.DropdownMenuItem>Profile</K.DropdownMenuItem>
        </K.DropdownMenuContent>
      </K.DropdownMenu>
    );
    const warn = rs.spyOn(console, 'warn').mockImplementation(() => undefined);
    const error = rs.spyOn(console, 'error').mockImplementation(() => undefined);
    try {
      await lookParity(basic(Lab), basic(Ark));
      await act(() => new Promise(resolve => setTimeout(resolve, 50)));
      const zag = warn.mock.calls.filter(([message]) => String(message).includes('@zag-js'));
      expect(zag).toEqual([]);
      expect(error.mock.calls.filter(([message]) => String(message).includes('act('))).toEqual([]);
    } finally {
      warn.mockRestore();
      error.mockRestore();
    }
  });

  it('returns an empty report for identical trees', async () => {
    const tree = (
      <div data-slot='tabs' className='flex gap-4' data-orientation='horizontal'>
        <button
          type='button'
          role='tab'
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
          role='tab'
          data-slot='tabs-trigger'
          data-testid='t--two'
          className='px-2 py-1'
          aria-selected='false'
          data-state='inactive'
        >
          Two
        </button>
      </div>
    );
    expect(await lookParity(tree, tree)).toBe('');
  });

  it('ignores class order and attributes DS CSS does not select on', async () => {
    expect(
      await lookParity(
        <div data-slot='box' className='a b' id='lab-1' />,
        <div data-slot='box' className='b a' id='ark-1' data-part='root' data-scope='tabs' />,
      ),
    ).toBe('');
  });

  it('names the slot and both class lists when a class differs', async () => {
    const report = await lookParity(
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

  it('reports a differing state attribute on a repeated slot by its test id', async () => {
    const report = await lookParity(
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

  it('reports a slot missing on either side', async () => {
    const report = await lookParity(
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

  it('skips ignored slots', async () => {
    expect(
      await lookParity(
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

  it('names an Ark part without a data-slot after its scope and part, as the kernel names slots', async () => {
    const lab = (
      <div data-slot='tabs' className='relative'>
        <button type='button' aria-label='Tab' data-slot='tabs-trigger' className='px-2' />
      </div>
    );
    expect(
      await lookParity(
        lab,
        <div data-scope='tabs' data-part='root' className='relative'>
          <button
            type='button'
            aria-label='Tab'
            data-scope='tabs'
            data-part='trigger'
            className='px-2'
          />
        </div>,
      ),
    ).toBe('');
    expect(
      await lookParity(
        lab,
        <div data-scope='tabs' data-part='root' className='relative'>
          <button
            type='button'
            aria-label='Tab'
            data-scope='tabs'
            data-part='trigger'
            className='px-4'
          />
        </div>,
      ),
    ).toMatch(/tabs-trigger:\n {2}lab: class="px-2"\n {2}ark: class="px-4"/);
  });

  it('skips hidden elements and what they contain: they draw nothing', async () => {
    expect(
      await lookParity(
        <div data-slot='root'>
          <div data-slot='panel' className='p-4' />
          <div data-slot='panel' className='p-8' hidden>
            <span data-slot='label' />
          </div>
        </div>,
        <div data-slot='root'>
          <div data-slot='panel' className='p-4' />
        </div>,
      ),
    ).toBe('');
  });

  it('moves an Ark ancestor class keyed to [data-part=x] onto the parts it selects', async () => {
    // The lab may not key styles to data-part (spec §5.6 rule 8): it puts the class on the part.
    const ark = (
      <div data-scope='tabs' data-part='root' className='relative [&_[data-part=list]]:w-full'>
        <div data-scope='tabs' data-part='list' className='flex w-fit' />
      </div>
    );
    expect(
      await lookParity(
        <div data-slot='tabs' className='relative'>
          <div data-slot='tabs-list' className='flex w-full' />
        </div>,
        ark,
      ),
    ).toBe('');
    expect(
      await lookParity(
        <div data-slot='tabs' className='relative'>
          <div data-slot='tabs-list' className='flex w-fit' />
        </div>,
        ark,
      ),
    ).toMatch(/tabs-list:\n {2}lab: class="flex w-fit"\n {2}ark: class="flex w-full"/);
  });

  it('reads an Ark class selecting a part by [data-part=x] or data-[part=x] as the same selector on its data-slot', async () => {
    // The lab rewrites `[data-part=…]` selectors to the kernel's data-slot names (spec §5.6 rule 8).
    const ark = (
      <div
        data-scope='checkbox'
        data-part='root'
        className='*:data-[part=description]:col-start-2 [&_[data-part=root][data-state=checked]]:border [&:has([data-part=description])]:grid'
      >
        <p data-scope='checkbox' data-part='description' />
      </div>
    );
    const lab = (classes: string) => (
      <div data-slot='checkbox' className={classes}>
        <p data-slot='checkbox-description' />
      </div>
    );
    expect(
      await lookParity(
        lab(
          '[&:has([data-slot=checkbox-description])]:grid *:data-[slot=checkbox-description]:col-start-2 [&_[data-slot=checkbox][data-state=checked]]:border',
        ),
        ark,
      ),
    ).toBe('');
    expect(
      await lookParity(
        lab(
          '[&:has([data-part=description])]:grid *:data-[part=description]:col-start-2 [&_[data-part=root][data-state=checked]]:border',
        ),
        ark,
      ),
    ).toMatch(/^checkbox:/);
  });

  it('keeps an Ark class that names its own [data-scope=…]: it selects another widget, the same on both sides', async () => {
    // InputGroupAddon inside a menu: its select-trigger selectors are not the menu's parts.
    const token = '[&>[data-scope=select]]:[&>[data-part=trigger]]:border-none';
    const tree = (
      <div data-scope='menu' data-part='content'>
        <div data-slot='input-group-addon' className={token} />
      </div>
    );
    const lab = (
      <div data-slot='menu-content'>
        <div data-slot='input-group-addon' className={token} />
      </div>
    );
    expect(await lookParity(lab, tree)).toBe('');
  });

  it('compares what a tree portals into the body, as an open overlay does', async () => {
    const tree = (cls: string) => (
      <div data-slot='popover'>
        {createPortal(<div data-slot='popover-content' className={cls} />, document.body)}
      </div>
    );
    expect(await lookParity(tree('p-12'), tree('p-12'))).toBe('');
    expect(await lookParity(tree('p-12'), tree('p-8'))).toMatch(/^popover-content:/);
  });

  it('pairs a repeated slot by position, even when the test ids repeat', async () => {
    const tree = (second: string) => (
      <div>
        <i data-slot='item' data-testid='x--item' className='a' />
        <i data-slot='item' data-testid='x--item' className={second} />
      </div>
    );
    expect(await lookParity(tree('b'), tree('b'))).toBe('');
    expect(await lookParity(tree('b'), tree('c'))).toContain('item[x--item#1]');
  });

  it('pairs an Ark part named apart from its scope (a DS part with its own data-scope) by an alias', async () => {
    const lab = <p data-slot='radio-group-description' className='a' />;
    const ark = <p data-scope='radio' data-part='description' className='a' />;
    expect(await lookParity(lab, ark)).toMatch(/missing in ark/);
    const aliases = { 'radio-description': 'radio-group-description' };
    expect(await lookParity(lab, ark, { aliases })).toBe('');
    expect(
      await lookParity(lab, <p data-scope='radio' data-part='description' className='b' />, {
        aliases,
      }),
    ).toMatch(/^radio-group-description:/);
  });

  it('reads an Ark class as the lab class that draws it (classAliases), only on the Ark side', async () => {
    const ark = <div data-slot='item' className='px-2 focus-visible:ring-3' />;
    const lab = (cls: string) => <div data-slot='item' className={cls} />;
    const classAliases = { 'focus-visible:ring-3': 'has-focus-visible:ring-3' };
    expect(await lookParity(lab('px-2 has-focus-visible:ring-3'), ark)).toMatch(/^item:/);
    expect(await lookParity(lab('px-2 has-focus-visible:ring-3'), ark, { classAliases })).toBe('');
    // The lab keeping Ark's token, or dropping the ring, still differs.
    expect(await lookParity(lab('px-2 focus-visible:ring-3'), ark, { classAliases })).toMatch(
      /^item:/,
    );
    expect(await lookParity(lab('px-2'), ark, { classAliases })).toMatch(/^item:/);
  });

  it('an empty class alias reads an Ark class as nothing: a state the lab never sets', async () => {
    const ark = <div data-slot='item' className='data-highlighted:bg-x px-2' />;
    const lab = (cls: string) => <div data-slot='item' className={cls} />;
    const classAliases = { 'data-highlighted:bg-x': '' };
    expect(await lookParity(lab('px-2'), ark)).toMatch(/^item:/);
    expect(await lookParity(lab('px-2'), ark, { classAliases })).toBe('');
    // The lab keeping the dead token still differs.
    expect(await lookParity(lab('px-2 data-highlighted:bg-x'), ark, { classAliases })).toMatch(
      /^item:/,
    );
  });

  it('a lab-only attribute must be on the lab slot and is then left out on both sides', async () => {
    const ark = <div data-slot='item' aria-expanded='true' />;
    const lab = (checked?: 'true' | 'mixed') => (
      <div data-slot='item' aria-expanded='true' aria-checked={checked} />
    );
    const labOnlyAttrs = { item: ['aria-checked'] };
    expect(await lookParity(lab('mixed'), ark)).toMatch(/^item:/);
    expect(await lookParity(lab('mixed'), ark, { labOnlyAttrs })).toBe('');
    // Missing on the lab side is a difference; the other attributes still compare.
    expect(await lookParity(lab(), ark, { labOnlyAttrs })).toMatch(/aria-checked/);
    expect(
      await lookParity(<div data-slot='item' aria-checked='true' />, ark, { labOnlyAttrs }),
    ).toMatch(/aria-expanded/);
  });

  it('extraAttrs compares more attributes for this call (data-invalid)', async () => {
    const lab = <input data-slot='cell' data-invalid='' />;
    const ark = <input data-slot='cell' />;
    expect(await lookParity(lab, ark)).toBe('');
    expect(await lookParity(lab, ark, { extraAttrs: ['data-invalid'] })).toMatch(
      /^cell:\n {2}lab: .*data-invalid=""\n {2}ark: /,
    );
    expect(await lookParity(lab, lab, { extraAttrs: ['data-invalid'] })).toBe('');
  });

  it("extraAttrs with 'hidden' compares hidden elements instead of skipping them", async () => {
    const tree = (cls: string, hidden?: boolean) => (
      <div data-slot='root'>
        <img data-slot='image' className={cls} hidden={hidden} alt='' />
      </div>
    );
    // Skipped by default: a hidden pair never differs.
    expect(await lookParity(tree('a', true), tree('b', true))).toBe('');
    const opts = { extraAttrs: ['hidden'] };
    expect(await lookParity(tree('a', true), tree('a', true), opts)).toBe('');
    expect(await lookParity(tree('a', true), tree('b', true), opts)).toMatch(/^image:/);
    expect(await lookParity(tree('a', true), tree('a'), opts)).toMatch(/hidden=""/);
  });

  it('lab-only classes stand in for an Ark inline style: required on the lab slot, then left out', async () => {
    // Ark places a slider thumb with an inline style; the lab writes the same with classes.
    const ark = <div data-slot='thumb' className='h-16 w-12' style={{ position: 'absolute' }} />;
    const lab = (cls: string) => <div data-slot='thumb' className={cls} />;
    const labOnlyClasses = { thumb: 'absolute left-[var(--p)]' };
    expect(await lookParity(lab('h-16 w-12 absolute left-[var(--p)]'), ark)).toMatch(/^thumb:/);
    expect(
      await lookParity(lab('h-16 w-12 absolute left-[var(--p)]'), ark, { labOnlyClasses }),
    ).toBe('');
    // A missing one is a difference, and the rest still compares.
    expect(await lookParity(lab('h-16 w-12 absolute'), ark, { labOnlyClasses })).toMatch(
      /no class left-\[var\(--p\)\]/,
    );
    expect(await lookParity(lab('h-16 absolute left-[var(--p)]'), ark, { labOnlyClasses })).toMatch(
      /^thumb:/,
    );
  });
});

describe('Equals', () => {
  it('is true only for identical types', () => {
    const same: Equals<{ a: string }, { a: string }> = true;
    const optional: Equals<{ a?: string }, { a: string | undefined }> = false;
    const wider: Equals<string, string | null> = false;
    expect([same, optional, wider]).toEqual([true, false, false]);
  });
});
