// The lab SplitButton is the DS file re-exported. This pins the oracle (same exports), the root
// contract (role, slot, test id cascade, attributes and ref), and the look of the composed group
// with lab Buttons against the DS group with DS Buttons, including the menu half.

import type { ReactElement, ReactNode } from 'react';

import { describe, expect, it } from '@rstest/core';
import { render, screen } from '@testing-library/react';

import { Button as DsButton, type ButtonProps as DsButtonProps } from '../../../components/Button';
import {
  DropdownMenu as DsDropdownMenu,
  DropdownMenuTrigger as DsDropdownMenuTrigger,
} from '../../../components/DropdownMenu';
import * as DsIndex from '../../../components/SplitButton';
import { ChevronDown } from '../../../icons';
import { lookParity } from '../../testing/lookParity';
import { Button, type ButtonProps } from '../Button';
import { DropdownMenu, DropdownMenuTrigger } from '../DropdownMenu';
import * as LabIndex from './index';
import { SplitButton } from './index';

describe('SplitButton', () => {
  it('is the DS component', () => {
    expect(Object.keys(LabIndex).sort()).toEqual(Object.keys(DsIndex).sort());
    expect(LabIndex.SplitButton).toBe(DsIndex.SplitButton);
  });

  it('forwards consumer attributes and the ref to the group root', () => {
    let node: HTMLElement | null = null;
    const ref = (el: HTMLDivElement | null) => {
      node = el;
    };
    render(
      <SplitButton
        ref={ref}
        id='s'
        data-testid='split'
        data-analytics-id='SAVE_GROUP'
        aria-label='Save'
      >
        <Button>Save</Button>
        <Button aria-label='More actions'>
          <ChevronDown />
        </Button>
      </SplitButton>,
    );
    const group = screen.getByTestId('split');
    expect(group.tagName).toBe('DIV');
    expect(group).toHaveAttribute('role', 'group');
    expect(group).toHaveAttribute('data-slot', 'split-button');
    expect(group).toHaveAttribute('id', 's');
    expect(group).toHaveAttribute('data-analytics-id', 'SAVE_GROUP');
    expect(group).toHaveAccessibleName('Save');
    expect(node).toBe(group);
  });
});

describe('look parity with components/SplitButton', () => {
  // As in the lab Button's parity: the `aria-disabled:` / `data-disabled:` tokens of the lab
  // part recipes are compared on neither side.
  const opts = {
    ignoreAttrs: { button: ['data-disabled', 'aria-disabled'] },
    labOnlyClasses: {
      button: (el: Element) =>
        [...el.classList].filter(token => /^(aria|data)-disabled:/.test(token)).join(' '),
    },
  };
  // What both Buttons take, so a pair spreads into either.
  type Look = Pick<ButtonProps, 'variant' | 'color' | 'size'> &
    Pick<DsButtonProps, 'variant' | 'color' | 'size'>;
  const pairs: Look[] = [
    { variant: 'primary', color: 'brand' },
    { variant: 'outline', color: 'neutral' },
    { variant: 'secondary', color: 'neutral' },
    { variant: 'ghost', color: 'neutral' },
    { variant: 'secondary', color: 'brand' },
    { variant: 'ghost', color: 'brand' },
    { variant: 'ghost', color: 'neutral-alt' },
    { variant: 'secondary', color: 'neutral-alt' },
    { variant: 'primary', color: 'brand', size: 'small' },
    { variant: 'primary', color: 'brand', size: 'large' },
  ];
  // `half(children, label)` renders one half with the pair's look.
  const group = (half: (children: ReactNode, label?: string) => ReactElement) => (
    <LabIndex.SplitButton>
      {half('Save')}
      {half(<ChevronDown />, 'More actions')}
    </LabIndex.SplitButton>
  );

  it.each(pairs)('%o', async props => {
    const lab = group((children, label) => (
      <Button data-slot='button' {...props} aria-label={label}>
        {children}
      </Button>
    ));
    const ds = group((children, label) => (
      <DsButton data-slot='button' {...props} aria-label={label}>
        {children}
      </DsButton>
    ));
    expect(await lookParity(lab, ds, opts)).toBe('');
  });

  it('with the menu trigger on the trailing half', async () => {
    expect(
      await lookParity(
        <DropdownMenu>
          <SplitButton>
            <Button data-slot='button'>Save</Button>
            <DropdownMenuTrigger asChild>
              <Button data-slot='button' aria-label='More actions'>
                <ChevronDown />
              </Button>
            </DropdownMenuTrigger>
          </SplitButton>
        </DropdownMenu>,
        <DsDropdownMenu>
          <DsIndex.SplitButton>
            <DsButton data-slot='button'>Save</DsButton>
            <DsDropdownMenuTrigger asChild>
              <DsButton data-slot='button' aria-label='More actions'>
                <ChevronDown />
              </DsButton>
            </DsDropdownMenuTrigger>
          </DsIndex.SplitButton>
        </DsDropdownMenu>,
        opts,
      ),
    ).toBe('');
  });
});
