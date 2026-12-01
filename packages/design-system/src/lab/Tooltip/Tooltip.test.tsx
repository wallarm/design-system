// Ported from components/Tooltip/Tooltip.test.tsx: all five scenarios (none asserts Zag
// internals, so none is dropped). The rest pins the lab API, look parity with every
// components/Tooltip story but WithNestedDialog (step 5 brings the lab Dialog), the DS defaults,
// the portal container and the pattern check.
import { type FC, type ReactNode, type Ref, useRef } from 'react';
import { afterEach, beforeEach, describe, expect, it, rs } from '@rstest/core';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import type { PositionOptions } from '@wallarm-org/behaviors';
import { checkPattern } from '@wallarm-org/behaviors/testing';
import { Button } from '../../components/Button';
import { Kbd } from '../../components/Kbd';
import { Link } from '../../components/Link';
import { Text } from '../../components/Text';
import {
  Tooltip as ArkTooltip,
  TooltipContent as ArkTooltipContent,
  TooltipTrigger as ArkTooltipTrigger,
} from '../../components/Tooltip';
import * as ArkStories from '../../components/Tooltip/Tooltip.stories';
import { ChevronRight } from '../../icons';
import { PortalContainerContext } from '../../lib/portal/PortalContainerContext';
import { lookParity } from '../testing/lookParity';
import type { Equals } from '../testing/typeEquals';
import {
  Tooltip,
  type TooltipChangeDetails,
  TooltipContent,
  type TooltipContentProps,
  type TooltipProps,
  TooltipTrigger,
  type TooltipTriggerProps,
} from './index';

const Ark = ArkStories as unknown as Record<string, FC>;

describe('Attribute pass-through', () => {
  it('forwards data-analytics-id to the default TooltipTrigger element', () => {
    render(
      <Tooltip>
        <TooltipTrigger data-testid='trigger' data-analytics-id='OPEN_TOOLTIP'>
          Hover
        </TooltipTrigger>
        <TooltipContent>Body</TooltipContent>
      </Tooltip>,
    );

    const trigger = screen.getByTestId('trigger');
    expect(trigger).toHaveAttribute('data-analytics-id', 'OPEN_TOOLTIP');
  });

  it('forwards data-analytics-props verbatim on TooltipTrigger', () => {
    const payload = JSON.stringify({ feature: 'host', tooltip: 'edit' });

    render(
      <Tooltip>
        <TooltipTrigger
          data-testid='trigger'
          data-analytics-id='OPEN_TOOLTIP'
          data-analytics-props={payload}
        >
          Hover
        </TooltipTrigger>
        <TooltipContent>Body</TooltipContent>
      </Tooltip>,
    );

    expect(screen.getByTestId('trigger')).toHaveAttribute('data-analytics-props', payload);
  });

  it('preserves analytics on a Button wrapped by TooltipTrigger asChild', () => {
    render(
      <Tooltip>
        <TooltipTrigger asChild>
          <Button data-testid='trigger' data-analytics-id='EDIT_BUTTON'>
            Edit
          </Button>
        </TooltipTrigger>
        <TooltipContent>Body</TooltipContent>
      </Tooltip>,
    );

    const trigger = screen.getByTestId('trigger');
    expect(trigger.tagName).toBe('BUTTON');
    expect(trigger).toHaveAttribute('data-analytics-id', 'EDIT_BUTTON');
  });

  it('forwards data-analytics-id to TooltipContent', async () => {
    render(
      <Tooltip open>
        <TooltipTrigger>Hover</TooltipTrigger>
        <TooltipContent data-testid='content' data-analytics-id='TOOLTIP_BODY'>
          Body
        </TooltipContent>
      </Tooltip>,
    );

    const content = await screen.findByTestId('content');
    expect(content).toHaveAttribute('data-analytics-id', 'TOOLTIP_BODY');
  });
});

describe('Testid cascade', () => {
  it('inherits the parent testid when Tooltip itself has none (regression)', () => {
    render(
      <div data-testid='owner'>
        <Tooltip>
          <TooltipTrigger>Hover</TooltipTrigger>
          <TooltipContent>Body</TooltipContent>
        </Tooltip>
      </div>,
    );

    expect(screen.getByTestId('owner')).toBeInTheDocument();
  });

  it('cascades test ids from Tooltip to the trigger and the content', () => {
    render(
      <Tooltip data-testid='tooltip' defaultOpen>
        <TooltipTrigger>Hover</TooltipTrigger>
        <TooltipContent>Body</TooltipContent>
      </Tooltip>,
    );

    expect(screen.getByTestId('tooltip--trigger')).toHaveTextContent('Hover');
    expect(screen.getByTestId('tooltip--content')).toHaveTextContent('Body');
  });
});

describe('Props', () => {
  it('pins the public props of every part, with no third-party type', () => {
    type Pins = [
      Equals<TooltipProps['open'], boolean | undefined>,
      Equals<TooltipProps['defaultOpen'], boolean | undefined>,
      Equals<
        TooltipProps['onOpenChange'],
        ((open: boolean, details: TooltipChangeDetails) => void) | undefined
      >,
      Equals<
        TooltipChangeDetails['reason'],
        'pointer' | 'focus' | 'escape' | 'pointer-down' | 'trigger-press' | 'scroll' | 'imperative'
      >,
      Equals<TooltipProps['openDelay'], number | undefined>,
      Equals<TooltipProps['closeDelay'], number | undefined>,
      Equals<TooltipProps['closeOnPointerDown'], boolean | undefined>,
      Equals<TooltipProps['closeOnEscape'], boolean | undefined>,
      Equals<TooltipProps['closeOnScroll'], boolean | undefined>,
      Equals<TooltipProps['interactive'], boolean | undefined>,
      Equals<TooltipProps['disabled'], boolean | undefined>,
      Equals<TooltipProps['positioning'], PositionOptions | undefined>,
      Equals<TooltipProps['data-testid'], string | undefined>,
      Equals<'ids' extends keyof TooltipProps ? true : false, false>,
      Equals<TooltipTriggerProps['ref'], Ref<HTMLButtonElement> | undefined>,
      Equals<TooltipTriggerProps['asChild'], boolean | undefined>,
      Equals<TooltipContentProps['ref'], Ref<HTMLDivElement> | undefined>,
      Equals<TooltipContentProps['asChild'], boolean | undefined>,
      Equals<'id' extends keyof TooltipContentProps ? true : false, false>,
    ];
    const pins: Pins = [
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
    ];
    expect(pins.every(Boolean)).toBe(true);
  });
});

// The content of every components/Tooltip story, as a list: its last child sets the padding.
const contents: Record<string, ReactNode[]> = {
  Basic: ['Right'],
  WithDescription: [
    <Text key='title' size='xs' weight='medium'>
      Title
    </Text>,
    <Text key='description' size='xs'>
      Description
    </Text>,
  ],
  WithKbd: ['Add instance ', <Kbd key='kbd'>⌘</Kbd>],
};

const story = (
  Root: typeof Tooltip | typeof ArkTooltip,
  Trigger: typeof TooltipTrigger | typeof ArkTooltipTrigger,
  Content: typeof TooltipContent | typeof ArkTooltipContent,
  content: ReactNode[],
  open?: boolean,
) => (
  <Root open={open} data-testid='tooltip'>
    <Trigger asChild>
      <Button variant='outline' color='neutral'>
        <ChevronRight />
      </Button>
    </Trigger>
    <Content>{content}</Content>
  </Root>
);

describe('Look parity with components/Tooltip', () => {
  for (const [name, content] of Object.entries(contents)) {
    it(`${name}: the closed story looks the same`, async () => {
      const ArkStory = Ark[name] as FC;
      expect(
        await lookParity(story(Tooltip, TooltipTrigger, TooltipContent, content), <ArkStory />),
      ).toBe('');
    });

    it(`${name}: open, trigger, positioner and content look the same`, async () => {
      expect(
        await lookParity(
          story(Tooltip, TooltipTrigger, TooltipContent, content, true),
          story(ArkTooltip, ArkTooltipTrigger, ArkTooltipContent, content, true),
        ),
      ).toBe('');
    });
  }
});

describe('Behavior, DS defaults', () => {
  beforeEach(() => {
    rs.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
  });
  afterEach(() => {
    rs.useRealTimers();
  });

  const mouse = { pointerType: 'mouse' };
  const wait = (ms: number) => act(() => rs.advanceTimersByTime(ms));
  const basic = (props: Partial<TooltipProps> = {}) => (
    <Tooltip data-testid='tooltip' {...props}>
      <TooltipTrigger>Hover</TooltipTrigger>
      <TooltipContent>Right</TooltipContent>
    </Tooltip>
  );

  it('opens 400ms after the pointer moves on the trigger and closes 150ms after it leaves (Ark)', () => {
    render(basic());
    const trigger = screen.getByTestId('tooltip--trigger');
    fireEvent.pointerMove(trigger, mouse);
    wait(399);
    expect(screen.queryByRole('tooltip')).toBe(null);
    wait(1);
    expect(screen.getByRole('tooltip')).toHaveTextContent('Right');
    expect(trigger).toHaveAttribute('aria-describedby', screen.getByRole('tooltip').id);
    fireEvent.pointerLeave(trigger, mouse);
    wait(149);
    expect(trigger).toHaveAttribute('data-state', 'open');
    wait(1);
    expect(trigger).toHaveAttribute('data-state', 'closed');
  });

  it('openDelay, closeDelay and disabled pass through', () => {
    const { rerender } = render(basic({ openDelay: 0, closeDelay: 0 }));
    const trigger = screen.getByTestId('tooltip--trigger');
    fireEvent.pointerMove(trigger, mouse);
    wait(0);
    expect(trigger).toHaveAttribute('data-state', 'open');
    rerender(basic({ openDelay: 0, closeDelay: 0, disabled: true }));
    expect(trigger).toHaveAttribute('data-state', 'closed');
  });

  it('onOpenChange(open, details) reports the reason; details.cancel() keeps it closed', () => {
    const onOpenChange = rs.fn((_open: boolean, details: TooltipChangeDetails) => details.cancel());
    render(basic({ onOpenChange }));
    fireEvent.pointerMove(screen.getByTestId('tooltip--trigger'), mouse);
    wait(400);
    expect(onOpenChange).toHaveBeenCalledWith(true, expect.objectContaining({ reason: 'pointer' }));
    expect(screen.queryByRole('tooltip')).toBe(null);
  });
});

describe('Behavior', () => {
  it('an asChild child keeps its own data-slot, as with Ark (no tooltip-trigger over it)', () => {
    const onClick = rs.fn();
    render(
      <Tooltip openDelay={0}>
        <TooltipTrigger asChild data-testid='t'>
          <button type='button' data-slot='file-upload-item-delete-trigger' onClick={onClick}>
            Delete
          </button>
        </TooltipTrigger>
        <TooltipContent>Delete</TooltipContent>
      </Tooltip>,
    );
    const trigger = screen.getByTestId('t');
    expect(trigger).toHaveAttribute('data-slot', 'file-upload-item-delete-trigger');
    expect(trigger).toHaveAttribute('data-state', 'closed');
    fireEvent.click(trigger);
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  // Ark sets no `type` on an `<a>` trigger (the DS HoverCard WithTooltip story, probed for R127).
  it('an asChild link trigger gets no type: a DS Link, and an <a> with its own data-slot', () => {
    render(
      <>
        <Tooltip>
          <TooltipTrigger asChild>
            <Link href='#docs' data-testid='link'>
              Docs
            </Link>
          </TooltipTrigger>
          <TooltipContent>Docs</TooltipContent>
        </Tooltip>
        <Tooltip>
          <TooltipTrigger asChild data-testid='own-slot'>
            <a href='#docs' data-slot='own-link'>
              Own
            </a>
          </TooltipTrigger>
          <TooltipContent>Own</TooltipContent>
        </Tooltip>
      </>,
    );
    const link = screen.getByTestId('link');
    expect(link.tagName).toBe('A');
    expect(link).not.toHaveAttribute('type');
    const own = screen.getByTestId('own-slot');
    expect(own).toHaveAttribute('data-slot', 'own-link');
    expect(own).not.toHaveAttribute('type');
  });

  it('passes checkPattern tooltip', async () => {
    const { container } = render(
      <div>
        <button type='button'>before</button>
        <Tooltip data-testid='tooltip'>
          <TooltipTrigger>Hover</TooltipTrigger>
          <TooltipContent>Right</TooltipContent>
        </Tooltip>
      </div>,
    );
    fireEvent.keyDown(document.body, { key: 'Tab' });
    act(() => screen.getByTestId('tooltip--trigger').focus());
    await checkPattern(container.firstElementChild as Element, 'tooltip', { act });
  });

  it('sits below the trigger by default (data-side); positioning replaces it', async () => {
    for (const [positioning, side] of [
      [undefined, 'bottom'],
      [{ placement: 'right' }, 'right'],
    ] as const) {
      const { unmount } = render(
        <Tooltip open positioning={positioning}>
          <TooltipTrigger>Hover</TooltipTrigger>
          <TooltipContent>Right</TooltipContent>
        </Tooltip>,
      );
      await waitFor(() => expect(screen.getByRole('tooltip')).toHaveAttribute('data-side', side));
      unmount();
    }
  });

  it('portals to the body, or into the PortalContainerContext element', () => {
    function InContainer() {
      const ref = useRef<HTMLDivElement>(null);
      return (
        <PortalContainerContext value={ref}>
          <div ref={ref} data-testid='container' />
          <Tooltip>
            <TooltipTrigger>Hover</TooltipTrigger>
            <TooltipContent>Right</TooltipContent>
          </Tooltip>
        </PortalContainerContext>
      );
    }
    const { unmount } = render(
      <Tooltip open>
        <TooltipTrigger>Hover</TooltipTrigger>
        <TooltipContent>Right</TooltipContent>
      </Tooltip>,
    );
    expect(screen.getByRole('tooltip').parentElement?.parentElement).toBe(document.body);
    unmount();
    render(<InContainer />);
    fireEvent.keyDown(document.body, { key: 'Tab' });
    act(() => screen.getByRole('button', { name: 'Hover' }).focus());
    expect(screen.getByRole('tooltip').parentElement?.parentElement).toBe(
      screen.getByTestId('container'),
    );
  });
});
