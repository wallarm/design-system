// The lab Kbd is the DS Kbd re-exported, so the checks pin that: the same exports, the attribute
// surface landing on the `<kbd>`, look parity for every DS story, and the tooltip restyle on the
// lab Tooltip (the one part of the DS stories that moves to a lab twin).
import type { ComponentProps } from 'react';

import { describe, expect, it } from '@rstest/core';
import { render, screen } from '@testing-library/react';

import { Button as DsButton } from '../../../components/Button';
import * as DsIndex from '../../../components/Kbd';
import {
  Tooltip as DsTooltip,
  TooltipContent as DsTooltipContent,
  TooltipTrigger as DsTooltipTrigger,
} from '../../../components/Tooltip';
import { Info } from '../../../icons';
import { lookParity } from '../../testing/lookParity';
import { Button } from '../Button';
import { Tooltip, TooltipContent, TooltipTrigger } from '../Tooltip';
import * as LabIndex from './index';
import { Kbd, KbdGroup } from './index';

describe('Public API', () => {
  it('exports what the DS index exports, the same components', () => {
    expect(Object.keys(LabIndex).sort()).toEqual(Object.keys(DsIndex).sort());
    expect(Kbd).toBe(DsIndex.Kbd);
    expect(KbdGroup).toBe(DsIndex.KbdGroup);
  });
});

describe('Kbd', () => {
  it('renders a <kbd> with its slot, default size small', () => {
    render(<Kbd data-testid='kbd'>⌘</Kbd>);
    const kbd = screen.getByTestId('kbd');
    expect(kbd.tagName).toBe('KBD');
    expect(kbd).toHaveAttribute('data-slot', 'kbd');
    expect(kbd).toHaveClass('h-20', 'min-w-20', 'p-4');
  });

  it('forwards arbitrary props to the <kbd>', () => {
    render(
      <KbdGroup data-testid='group' data-analytics-id='shortcut' id='g'>
        <Kbd data-testid='kbd' data-analytics-id='cmd' aria-label='Command'>
          ⌘
        </Kbd>
      </KbdGroup>,
    );
    expect(screen.getByTestId('group')).toHaveAttribute('data-analytics-id', 'shortcut');
    expect(screen.getByTestId('group')).toHaveAttribute('id', 'g');
    expect(screen.getByTestId('kbd')).toHaveAttribute('data-analytics-id', 'cmd');
    expect(screen.getByTestId('kbd')).toHaveAttribute('aria-label', 'Command');
  });
});

const sizes: ComponentProps<typeof Kbd>['size'][] = ['xsmall', 'small', 'medium'];

describe('Look parity with components/Kbd', () => {
  it.each(sizes)('size %s', async size => {
    expect(
      await lookParity(<Kbd size={size}>⌘</Kbd>, <DsIndex.Kbd size={size}>⌘</DsIndex.Kbd>),
    ).toBe('');
  });

  it('a group', async () => {
    const group = (K: typeof Kbd, G: typeof KbdGroup) => (
      <G>
        <K>Ctrl</K>+<K>B</K>
      </G>
    );
    expect(await lookParity(group(Kbd, KbdGroup), group(DsIndex.Kbd, DsIndex.KbdGroup))).toBe('');
  });

  it('inside an open Tooltip: the lab Tooltip and Button look as the DS ones', async () => {
    const lab = (
      <Tooltip open>
        <TooltipTrigger asChild>
          <Button variant='outline' color='neutral' aria-label='Add instance'>
            <Info />
          </Button>
        </TooltipTrigger>
        <TooltipContent>
          Add instance <Kbd>⌘</Kbd>
        </TooltipContent>
      </Tooltip>
    );
    const ds = (
      <DsTooltip open>
        <DsTooltipTrigger asChild>
          <DsButton variant='outline' color='neutral' aria-label='Add instance'>
            <Info />
          </DsButton>
        </DsTooltipTrigger>
        <DsTooltipContent>
          Add instance <DsIndex.Kbd>⌘</DsIndex.Kbd>
        </DsTooltipContent>
      </DsTooltip>
    );
    // The lab Button writes data-slot="button" (Ark names the trigger `tooltip-trigger`) and carries
    // the `aria-disabled:` / `data-disabled:` tokens of its part recipes (lab/components/Button's look test).
    expect(
      await lookParity(lab, ds, {
        aliases: { 'tooltip-trigger': 'button' },
        labOnlyClasses: {
          button: (el: Element) =>
            [...el.classList].filter(token => /^(aria|data)-disabled:/.test(token)).join(' '),
        },
      }),
    ).toBe('');
  });

  it('inside the lab Tooltip the cap sits under the content that restyles it', () => {
    render(
      <Tooltip open>
        <TooltipTrigger asChild>
          <Button>Open</Button>
        </TooltipTrigger>
        <TooltipContent>
          Add instance <Kbd data-testid='kbd'>⌘</Kbd>
        </TooltipContent>
      </Tooltip>,
    );
    expect(screen.getByTestId('kbd').parentElement).toHaveClass(
      '[&>[data-slot=kbd]]:bg-component-kbi-tooltip-bg',
    );
  });
});
