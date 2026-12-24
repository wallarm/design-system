import { createRef } from 'react';

import { describe, expect, it } from '@rstest/core';
import { act, render, screen } from '@testing-library/react';

import { Button } from '../Button';
import {
  SegmentedControl,
  SegmentedControlButton,
  SegmentedControlItem,
} from '../SegmentedControl';
import { SplitButton } from '../SplitButton';
import { Tabs, TabsButton, TabsList, TabsTrigger } from '../Tabs';

describe('Button press feedback', () => {
  it('transitions scale, colours and shadows together, with no scale under reduced motion', () => {
    render(<Button data-testid='button'>Save</Button>);

    expect(screen.getByTestId('button')).toHaveClass(
      'transition-[color,background-color,border-color,box-shadow,opacity,scale]',
      'duration-press',
      'ease-out',
      '[&::before]:duration-press',
      'active:not-disabled:scale-[.97]',
      'motion-reduce:active:not-disabled:scale-none',
    );
  });

  it.each([{ fullWidth: true }, { disabled: true }, { loading: true }])(
    'omits press scale for %j',
    props => {
      render(
        <Button {...props} data-testid='button'>
          Save
        </Button>,
      );
      expect(screen.getByTestId('button').className).not.toContain('scale-[.97]');
    },
  );

  it('also excludes disabled polymorphic targets', () => {
    render(
      <Button as='a' href='/save' disabled data-testid='button'>
        Save
      </Button>,
    );
    expect(screen.getByTestId('button').className).not.toContain('scale-[.97]');
  });

  it('preserves the asChild target, ref and direct children', () => {
    const ref = createRef<HTMLAnchorElement>();
    render(
      <Button asChild ref={ref}>
        <a href='/save' data-testid='button' data-analytics-id='SAVE'>
          Save
        </a>
      </Button>,
    );
    const button = screen.getByTestId('button');
    expect(ref.current).toBe(button);
    expect(button.tagName).toBe('A');
    expect(button).toHaveAttribute('data-analytics-id', 'SAVE');
    expect(button.children).toHaveLength(0);
    expect(button).toHaveClass('active:not-disabled:scale-[.97]');
  });

  it('keeps both SplitButton halves unscaled, including asChild targets', () => {
    render(
      <SplitButton data-testid='split'>
        <Button data-testid='primary'>Save</Button>
        <Button asChild>
          <a href='/options' data-testid='menu'>
            Options
          </a>
        </Button>
      </SplitButton>,
    );
    expect(screen.getByTestId('split')).toHaveAttribute('data-slot', 'split-button');
    for (const id of ['primary', 'menu']) {
      expect(screen.getByTestId(id)).toHaveClass(
        '[[data-slot=split-button]_&]:active:not-disabled:scale-none',
      );
    }
  });

  it('keeps Tabs triggers and the extra button colour-only', () => {
    render(
      <Tabs defaultValue='one' data-testid='tabs'>
        <TabsList>
          <TabsTrigger value='one' data-testid='trigger'>
            One
          </TabsTrigger>
          <TabsTrigger value='two' asChild>
            <Button data-testid='composed-trigger'>Two</Button>
          </TabsTrigger>
          <TabsButton>More</TabsButton>
        </TabsList>
      </Tabs>,
    );
    for (const id of ['trigger', 'composed-trigger', 'tabs--button']) {
      expect(screen.getByTestId(id).className).not.toContain('scale-[.97]');
      expect(screen.getByTestId(id)).toHaveClass(
        'transition-[color,background-color,box-shadow,opacity]',
      );
    }
    expect(screen.getByTestId('tabs--button')).toHaveClass(
      'active:not-disabled:scale-none',
      'duration-hover',
    );
  });

  it('keeps SegmentedControl choices and the extra button colour-only', async () => {
    await act(async () => {
      render(
        <SegmentedControl defaultValue='one' data-testid='segments'>
          <SegmentedControlItem value='one' data-testid='item'>
            One
          </SegmentedControlItem>
          <SegmentedControlButton>More</SegmentedControlButton>
        </SegmentedControl>,
      );
    });
    for (const id of ['item', 'segments--button']) {
      expect(screen.getByTestId(id).className).not.toContain('scale-[.97]');
    }
    expect(screen.getByTestId('segments--button')).toHaveClass(
      'active:not-disabled:scale-none',
      'transition-[color,background-color,border-color,box-shadow,opacity]',
      'duration-hover',
    );
  });
});
