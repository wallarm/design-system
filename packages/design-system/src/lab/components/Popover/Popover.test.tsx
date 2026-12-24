// Ported from components/Popover/Popover.test.tsx and Popover.nesting.test.tsx: every scenario,
// with `onOpenChange(open, details)`. Dropped half a scenario: a consumer `data-slot` on
// PopoverContent does not replace the kernel's (the kernel owns `data-slot`); the `ref` half is
// kept. The rest pins the lab API, look parity with every components/Popover story, the DS
// defaults, the portal container, the pattern check and the `WithTooltip` behavior measured on Ark.

import {
  createRef,
  type FC,
  type MouseEvent,
  type ReactElement,
  type Ref,
  useRef,
  useState,
} from 'react';

import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { describe, expect, it, rs } from '@rstest/core';
import { act, render, screen, waitFor } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import type { PositionOptions } from '@wallarm-org/behaviors';
import { createAgent } from '@wallarm-org/behaviors/agent';
import { checkPattern } from '@wallarm-org/behaviors/testing';

import { Button } from '../../../components/Button';
import { Card } from '../../../components/Card';
import {
  Popover as ArkPopover,
  PopoverContent as ArkPopoverContent,
  PopoverTrigger as ArkPopoverTrigger,
} from '../../../components/Popover';
import * as ArkStories from '../../../components/Popover/Popover.stories';
import type { PopoverSizeDimension } from '../../../components/Popover/types';
import { VStack } from '../../../components/Stack';
import { PortalContainerContext } from '../../../lib/portal/PortalContainerContext';
import { captureAnalyticsClicks } from '../../../testUtils/captureAnalyticsClicks';
import { defined, ofType, query } from '../../testing/dom';
import { labStory, storyComponent } from '../../testing/labStory';
import { lookParity } from '../../testing/lookParity';
import { parentLayer } from '../../testing/parentLayer';
import type { Equals } from '../../testing/typeEquals';
import { Tooltip, TooltipContent, TooltipTrigger } from '../Tooltip';
import {
  Popover,
  PopoverContent,
  type PopoverContentProps,
  type PopoverOpenChangeDetails,
  type PopoverOpenChangeReason,
  type PopoverProps,
  PopoverTitle,
  PopoverTrigger,
  type PopoverTriggerProps,
  usePopoverOpen,
} from './index';
import * as LabStories from './Popover.stories';

// The lab half of a lab story (`[data-testid=lab]` holds a caption, then the component).
const labHalf = () => screen.getByTestId('lab');

const frame = () => act(() => new Promise(resolve => requestAnimationFrame(resolve)));

describe('Attribute pass-through', () => {
  it('forwards data-analytics-id to the default PopoverTrigger <button>', () => {
    render(
      <Popover>
        <PopoverTrigger data-testid='trigger' data-analytics-id='OPEN_POPOVER'>
          Open
        </PopoverTrigger>
        <PopoverContent>Body</PopoverContent>
      </Popover>,
    );

    const trigger = screen.getByTestId('trigger');
    expect(trigger.tagName).toBe('BUTTON');
    expect(trigger).toHaveAttribute('data-analytics-id', 'OPEN_POPOVER');
  });

  it('forwards data-analytics-props verbatim on PopoverTrigger', () => {
    const payload = JSON.stringify({ feature: 'host', action: 'open' });

    render(
      <Popover>
        <PopoverTrigger
          data-testid='trigger'
          data-analytics-id='OPEN_POPOVER'
          data-analytics-props={payload}
        >
          Open
        </PopoverTrigger>
        <PopoverContent>Body</PopoverContent>
      </Popover>,
    );

    expect(screen.getByTestId('trigger')).toHaveAttribute('data-analytics-props', payload);
  });

  it('preserves analytics on a Button wrapped by PopoverTrigger asChild', () => {
    render(
      <Popover>
        <PopoverTrigger asChild>
          <Button data-testid='trigger' data-analytics-id='OPEN_VIA_CHILD'>
            Open
          </Button>
        </PopoverTrigger>
        <PopoverContent>Body</PopoverContent>
      </Popover>,
    );

    const trigger = screen.getByTestId('trigger');
    expect(trigger.tagName).toBe('BUTTON');
    expect(trigger).toHaveAttribute('data-analytics-id', 'OPEN_VIA_CHILD');
  });

  it('forwards data-analytics-id to PopoverContent', async () => {
    render(
      <Popover open>
        <PopoverTrigger>Open</PopoverTrigger>
        <PopoverContent data-testid='content' data-analytics-id='POPOVER_BODY'>
          Body
        </PopoverContent>
      </Popover>,
    );

    const content = await screen.findByTestId('content');
    expect(content).toHaveAttribute('data-analytics-id', 'POPOVER_BODY');
  });

  it('forwards ref to PopoverContent; the kernel keeps its data-slot', async () => {
    const ref = createRef<HTMLDivElement>();
    render(
      <Popover open>
        <PopoverTrigger>Open</PopoverTrigger>
        <PopoverContent ref={ref} data-testid='content'>
          Body
        </PopoverContent>
      </Popover>,
    );

    const content = await screen.findByTestId('content');
    expect(ref.current).toBe(content);
    expect(content).toHaveAttribute('data-slot', 'popover-content');
  });

  it('cascades test ids from Popover to the trigger and the content', async () => {
    render(
      <Popover data-testid='popover' defaultOpen>
        <PopoverTrigger>Open</PopoverTrigger>
        <PopoverContent>Body</PopoverContent>
      </Popover>,
    );

    expect(screen.getByTestId('popover--trigger')).toHaveTextContent('Open');
    expect(await screen.findByTestId('popover--content')).toHaveTextContent('Body');
  });
});

describe('Handler composition', () => {
  it('consumer onClick on PopoverTrigger fires alongside the open behavior', async () => {
    const onClick = rs.fn();

    render(
      <Popover>
        <PopoverTrigger data-testid='trigger' onClick={onClick}>
          Open
        </PopoverTrigger>
        <PopoverContent>Body</PopoverContent>
      </Popover>,
    );

    await userEvent.click(screen.getByTestId('trigger'));

    expect(onClick).toHaveBeenCalledTimes(1);
    expect(await screen.findByText('Body')).toBeInTheDocument();
  });

  it('clicks on a Button inside PopoverContent bubble for SDK click capture', async () => {
    const onAnalyticsClick = captureAnalyticsClicks();

    render(
      <Popover open>
        <PopoverTrigger>Open</PopoverTrigger>
        <PopoverContent>
          <Button data-testid='inner' data-analytics-id='POPOVER_ACTION'>
            Action
          </Button>
        </PopoverContent>
      </Popover>,
    );

    const inner = await screen.findByTestId('inner');
    await userEvent.click(inner);

    expect(onAnalyticsClick).toHaveBeenCalledWith('POPOVER_ACTION');
  });
});

describe('Nesting (components/Popover/Popover.nesting.test.tsx)', () => {
  it('trigger click inside a clickable Card resolves analytics, opens, and does not fire the Card onClick', async () => {
    const cardClick = rs.fn();
    const onOpenChange = rs.fn();
    const captured = captureAnalyticsClicks();

    render(
      <Card onClick={cardClick}>
        <Popover onOpenChange={onOpenChange}>
          <PopoverTrigger data-testid='trigger' data-analytics-id='OPEN_POPOVER'>
            Open
          </PopoverTrigger>
          <PopoverContent>Body</PopoverContent>
        </Popover>
      </Card>,
    );

    await userEvent.click(screen.getByTestId('trigger'));

    expect(captured).toHaveBeenCalledWith('OPEN_POPOVER');
    expect(onOpenChange).toHaveBeenCalledWith(
      true,
      expect.objectContaining({ reason: 'trigger-press' }),
    );
    expect(cardClick).not.toHaveBeenCalled();
  });

  it('an inner button click resolves analytics and does not dismiss the Popover', async () => {
    const onOpenChange = rs.fn();
    const onClick = rs.fn();

    render(
      <Popover open onOpenChange={onOpenChange}>
        <PopoverTrigger>Open</PopoverTrigger>
        <PopoverContent>
          <Button data-testid='inner' data-analytics-id='POPOVER_ACTION' onClick={onClick}>
            Action
          </Button>
        </PopoverContent>
      </Popover>,
    );

    const inner = await screen.findByTestId('inner');
    const captured = captureAnalyticsClicks();

    await userEvent.click(inner);

    expect(captured).toHaveBeenCalledWith('POPOVER_ACTION');
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(onOpenChange).not.toHaveBeenCalledWith(false, expect.anything());
  });

  it('clicking a nested trigger does not dismiss the outer Popover', async () => {
    const outerOpenChange = rs.fn();
    const innerOpenChange = rs.fn();
    const captured = captureAnalyticsClicks();

    render(
      <Popover open onOpenChange={outerOpenChange}>
        <PopoverTrigger>Open outer</PopoverTrigger>
        <PopoverContent>
          <Popover onOpenChange={innerOpenChange}>
            <PopoverTrigger data-testid='inner-trigger' data-analytics-id='OPEN_INNER'>
              Open inner
            </PopoverTrigger>
            <PopoverContent>Inner body</PopoverContent>
          </Popover>
        </PopoverContent>
      </Popover>,
    );

    const innerTrigger = await screen.findByTestId('inner-trigger');
    await userEvent.click(innerTrigger);

    expect(captured).toHaveBeenCalledWith('OPEN_INNER');
    expect(innerOpenChange).toHaveBeenCalledWith(
      true,
      expect.objectContaining({ reason: 'trigger-press' }),
    );
    expect(outerOpenChange).not.toHaveBeenCalledWith(false, expect.anything());
  });
});

describe('Props', () => {
  it('pins the public props of every part, with no third-party type', () => {
    type Pins = [
      Equals<PopoverProps['open'], boolean | undefined>,
      Equals<PopoverProps['defaultOpen'], boolean | undefined>,
      Equals<
        PopoverProps['onOpenChange'],
        ((open: boolean, details: PopoverOpenChangeDetails) => void) | undefined
      >,
      // `item-press` / `action`: a lab Calendar's close; `imperative`: an agent's setOpen.
      Equals<
        PopoverOpenChangeReason,
        | 'trigger-press'
        | 'close-press'
        | 'item-press'
        | 'action'
        | 'escape-key'
        | 'back'
        | 'outside-press'
        | 'focus-out'
        | 'parent-close'
        | 'imperative'
      >,
      Equals<PopoverOpenChangeDetails['reason'], PopoverOpenChangeReason>,
      Equals<PopoverProps['positioning'], PositionOptions | undefined>,
      Equals<PopoverProps['data-testid'], string | undefined>,
      Equals<'ids' extends keyof PopoverProps ? true : false, false>,
      Equals<PopoverTriggerProps['ref'], Ref<HTMLButtonElement> | undefined>,
      Equals<PopoverTriggerProps['asChild'], boolean | undefined>,
      Equals<PopoverTriggerProps['value'], string | undefined>,
      Equals<'id' extends keyof PopoverTriggerProps ? true : false, false>,
      Equals<PopoverContentProps['ref'], Ref<HTMLDivElement> | undefined>,
      Equals<PopoverContentProps['minHeight'], PopoverSizeDimension | undefined>,
      Equals<PopoverContentProps['maxHeight'], PopoverSizeDimension | undefined>,
      Equals<PopoverContentProps['minWidth'], PopoverSizeDimension | undefined>,
      Equals<PopoverContentProps['maxWidth'], PopoverSizeDimension | undefined>,
      Equals<'style' | 'id' extends keyof PopoverContentProps ? true : false, false>,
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
    ];
    expect(pins.every(Boolean)).toBe(true);
  });

  it('popover-api: the deprecated unkeyed details alias is gone', () => {
    // PopoverChangeDetails → PopoverOpenChangeDetails
    expect(readFileSync(join(__dirname, 'index.ts'), 'utf8')).not.toMatch(
      /\bPopoverChangeDetails\b/,
    );
  });

  it("an agent's setOpen reaches onOpenChange as imperative", async () => {
    const onOpenChange = rs.fn<(open: boolean, details: PopoverOpenChangeDetails) => void>();
    render(
      <Popover onOpenChange={onOpenChange}>
        <PopoverTrigger asChild>
          <Button>Filters</Button>
        </PopoverTrigger>
        <PopoverContent>Popover content</PopoverContent>
      </Popover>,
    );
    const agent = createAgent();
    const entry = defined(
      agent.snapshot().find(item => item.component === 'popover'),
      'the popover',
    );
    await act(() => agent.act({ steps: [{ ref: entry.ref, action: 'setOpen', args: [true] }] }));
    const [open, details] = defined(onOpenChange.mock.lastCall, 'the change');
    expect([open, details.reason]).toEqual([true, 'imperative']);
  });
});

describe('Look parity with components/Popover', () => {
  // Closed, a story draws only its triggers, so the content is left short.
  const button = (label: string, testId?: string) => (
    <Button data-testid={testId} variant='outline' color='neutral'>
      {label}
    </Button>
  );
  const sized = (labels: string[]) => (
    <VStack gap={32}>
      {labels.map(label => (
        <Popover key={label}>
          <PopoverTrigger asChild>{button(label)}</PopoverTrigger>
          <PopoverContent>Lorem Ipsum</PopoverContent>
        </Popover>
      ))}
    </VStack>
  );
  const labStories: Record<string, ReactElement> = {
    Basic: (
      <Popover data-testid='popover'>
        <PopoverTrigger asChild>{button('Click me')}</PopoverTrigger>
        <PopoverContent>Body</PopoverContent>
      </Popover>
    ),
    WithTooltip: (
      <Popover data-testid='with-tooltip-popover'>
        <Tooltip data-testid='with-tooltip-tooltip'>
          <TooltipTrigger asChild>
            <PopoverTrigger asChild>{button('Actions', 'popover-tooltip-trigger')}</PopoverTrigger>
          </TooltipTrigger>
          <TooltipContent>More actions</TooltipContent>
        </Tooltip>
        <PopoverContent>Popover content</PopoverContent>
      </Popover>
    ),
    MinMaxWidth: sized(['Min Width', 'Max Width']),
    MinMaxHeight: sized(['Min Height', 'Max Height']),
  };
  for (const [name, lab] of Object.entries(labStories)) {
    it(`${name}: the closed story looks the same`, async () => {
      const ArkStory = storyComponent(ArkStories, name);
      expect(await lookParity(lab, <ArkStory />)).toBe('');
    });
  }

  const open = (
    Root: typeof Popover | typeof ArkPopover,
    Trigger: typeof PopoverTrigger | typeof ArkPopoverTrigger,
    Content: typeof PopoverContent | typeof ArkPopoverContent,
    sizes: Pick<PopoverContentProps, 'minHeight' | 'maxHeight' | 'minWidth' | 'maxWidth'> = {},
  ) => (
    <Root open data-testid='popover'>
      <Trigger>Open</Trigger>
      <Content {...sizes} className='w-200'>
        Body
      </Content>
    </Root>
  );

  it('open, default sizes: trigger, positioner and content look the same', async () => {
    expect(
      await lookParity(
        open(Popover, PopoverTrigger, PopoverContent),
        open(ArkPopover, ArkPopoverTrigger, ArkPopoverContent),
      ),
    ).toBe('');
  });

  it('open, with every size bound: the content sets the same size variables', () => {
    const sizes = {
      minHeight: '40px',
      maxHeight: 'unset',
      minWidth: 'auto',
      maxWidth: '320px',
    } as const;
    render(open(Popover, PopoverTrigger, PopoverContent, sizes));
    const lab = screen.getByTestId('popover--content').getAttribute('style');
    render(open(ArkPopover, ArkPopoverTrigger, ArkPopoverContent, sizes));
    const ark = screen.getAllByTestId('popover--content')[1]?.getAttribute('style') ?? '';
    for (const variable of [
      'min-height: 40px',
      'max-height: unset',
      'min-width: auto',
      'max-width: 320px',
    ]) {
      expect([lab?.includes(variable), ark.includes(variable)]).toEqual([true, true]);
    }
  });
});

describe('Behavior', () => {
  it('passes checkPattern dialog (non-modal: Tab may leave)', async () => {
    const { container } = render(
      <div>
        <button type='button'>before</button>
        <Popover data-testid='popover'>
          <PopoverTrigger>Open</PopoverTrigger>
          <PopoverContent aria-label='Details'>
            <Button>Action</Button>
          </PopoverContent>
        </Popover>
        <button type='button'>after</button>
      </div>,
    );
    act(() => screen.getByTestId('popover--trigger').focus());
    await userEvent.keyboard('{Enter}');
    await frame();
    await checkPattern(ofType(container.firstElementChild, Element, 'the page'), 'dialog', { act });
  });

  it('a click opens it, moves focus to the first tabbable element; Escape closes and focuses the trigger', async () => {
    const Basic = storyComponent(LabStories, 'Basic');
    render(<Basic />);
    const trigger = query(labHalf(), 'button', HTMLButtonElement);
    await userEvent.click(trigger);
    await frame();
    const dialog = screen.getByRole('dialog');
    expect(dialog.contains(document.activeElement)).toBe(true);
    expect(document.activeElement?.textContent).toBe('Button');
    await userEvent.keyboard('{Escape}');
    await frame();
    expect(screen.queryByRole('dialog')).toBe(null);
    expect(document.activeElement).toBe(trigger);
  });

  it('defaultOpen opens at mount; details.cancel() keeps it open', async () => {
    const onOpenChange = rs.fn((_open: boolean, details: PopoverOpenChangeDetails) =>
      details.cancel(),
    );
    render(
      <Popover defaultOpen onOpenChange={onOpenChange}>
        <PopoverTrigger>Open</PopoverTrigger>
        <PopoverContent>Body</PopoverContent>
      </Popover>,
    );
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Open' }));
    expect(onOpenChange).toHaveBeenCalledWith(
      false,
      expect.objectContaining({ reason: 'trigger-press' }),
    );
    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });

  it('sits below its trigger by default; positioning replaces the default', async () => {
    for (const [positioning, side] of [
      [undefined, 'bottom'],
      [{ placement: 'right' }, 'right'],
    ] as const) {
      const { unmount } = render(
        <Popover open positioning={positioning}>
          <PopoverTrigger>Open</PopoverTrigger>
          <PopoverContent>Body</PopoverContent>
        </Popover>,
      );
      await waitFor(() => expect(screen.getByRole('dialog')).toHaveAttribute('data-side', side));
      unmount();
    }
  });

  it('portals to the body, or into the PortalContainerContext element', () => {
    function InContainer() {
      const ref = useRef<HTMLDivElement>(null);
      const [open, setOpen] = useState(false);
      const handleOpen = () => setOpen(true);
      return (
        <PortalContainerContext value={ref}>
          <div ref={ref} data-testid='container' />
          <button type='button' onClick={handleOpen}>
            Show
          </button>
          {open ? (
            <Popover open>
              <PopoverTrigger>Open</PopoverTrigger>
              <PopoverContent>Body</PopoverContent>
            </Popover>
          ) : null}
        </PortalContainerContext>
      );
    }
    const { unmount } = render(
      <Popover open>
        <PopoverTrigger>Open</PopoverTrigger>
        <PopoverContent>Body</PopoverContent>
      </Popover>,
    );
    expect(screen.getByRole('dialog').parentElement?.parentElement).toBe(document.body);
    unmount();
    render(<InContainer />);
    act(() => screen.getByRole('button', { name: 'Show' }).click());
    expect(screen.getByRole('dialog').parentElement?.parentElement).toBe(
      screen.getByTestId('container'),
    );
  });

  it('portals into a container placed after the content in the same commit', async () => {
    // claude-design's Root renders the host div after `children`: its ref attaches after the
    // content's layout effects, as Ark's Portal reads it in a passive effect.
    function HostAfter() {
      const ref = useRef<HTMLDivElement>(null);
      return (
        <PortalContainerContext value={ref}>
          <Popover open>
            <PopoverTrigger>Open</PopoverTrigger>
            <PopoverContent>Body</PopoverContent>
          </Popover>
          <div ref={ref} data-testid='container' />
        </PortalContainerContext>
      );
    }
    render(<HostAfter />);
    await waitFor(() =>
      expect(screen.getByRole('dialog').parentElement?.parentElement).toBe(
        screen.getByTestId('container'),
      ),
    );
  });
});

describe('WithTooltip (measured on Ark)', () => {
  // The story's lab half, its state in a hook (`storyComponent` would let React Compiler skip it).
  const withTooltip = () => labStory(LabStories.WithTooltip);
  const trigger = () => query(labHalf(), '[data-testid=popover-tooltip-trigger]', HTMLElement);
  const tooltip = () => screen.queryByRole('tooltip');

  it('hover shows the tooltip; the button keeps the popover data-state', async () => {
    render(withTooltip());
    await userEvent.hover(trigger());
    await waitFor(() => expect(tooltip()).not.toBe(null));
    expect(trigger()).toHaveAttribute('data-state', 'closed');
    expect(trigger()).toHaveAttribute('aria-describedby', tooltip()?.id);
  });

  it('the tooltip stays shut while the popover is open; Escape closes the popover, focus returns and shows the tooltip', async () => {
    render(withTooltip());
    act(() => trigger().focus());
    await userEvent.keyboard('{Enter}');
    await frame();
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(trigger()).toHaveAttribute('data-state', 'open');
    expect(tooltip()).toBe(null);
    await userEvent.hover(trigger());
    await new Promise(resolve => setTimeout(resolve, 450));
    expect(tooltip()).toBe(null);
    await userEvent.keyboard('{Escape}');
    await frame();
    expect(screen.queryByRole('dialog')).toBe(null);
    expect(document.activeElement).toBe(trigger());
    await waitFor(() => expect(tooltip()).not.toBe(null));
  });
});

describe('Logical parent close (step 10, R149)', () => {
  it('closes with parent-close when its kernel dialog-preset parent layer is removed', async () => {
    const { layer, wrap } = parentLayer();
    const onOpenChange = rs.fn();
    render(
      wrap(
        <Popover defaultOpen onOpenChange={onOpenChange}>
          <PopoverTrigger>Open</PopoverTrigger>
          <PopoverContent>Body</PopoverContent>
        </Popover>,
      ),
    );
    await waitFor(() => expect(screen.getByRole('dialog')).toBeInTheDocument());
    act(() => layer.remove());
    expect(onOpenChange).toHaveBeenCalledWith(
      false,
      expect.objectContaining({ reason: 'parent-close' }),
    );
  });
});

describe('Seams for parts built inside (DS: Ark Popover.Title, usePopoverContext)', () => {
  it('PopoverTitle names the content and cascades its test id', () => {
    render(
      <Popover defaultOpen data-testid='popover'>
        <PopoverTrigger>Open</PopoverTrigger>
        <PopoverContent>
          <PopoverTitle className='title'>Notifications</PopoverTitle>
        </PopoverContent>
      </Popover>,
    );
    const title = screen.getByTestId('popover--title');
    expect(title.tagName).toBe('H2');
    expect(title).toHaveClass('title');
    expect(screen.getByRole('dialog', { name: 'Notifications' })).toBeInTheDocument();
  });

  it('usePopoverOpen reads open and closes as a close press', async () => {
    const onOpenChange = rs.fn();
    const State: FC = () => {
      const { open, close } = usePopoverOpen();
      const handleClick = (event: MouseEvent) => close(event.nativeEvent);
      return (
        <button type='button' data-testid='state' onClick={handleClick}>
          {open ? 'open' : 'closed'}
        </button>
      );
    };
    render(
      <Popover data-testid='popover' onOpenChange={onOpenChange}>
        <PopoverTrigger>Open</PopoverTrigger>
        <State />
        <PopoverContent aria-label='Details'>
          <State />
        </PopoverContent>
      </Popover>,
    );
    expect(screen.getByTestId('state')).toHaveTextContent('closed');
    await userEvent.click(screen.getByTestId('popover--trigger'));
    expect(screen.getAllByTestId('state').map(el => el.textContent)).toEqual(['open', 'open']);
    await userEvent.click(defined(screen.getAllByTestId('state')[1], 'the inner state'));
    expect(onOpenChange).toHaveBeenLastCalledWith(
      false,
      expect.objectContaining({ reason: 'close-press' }),
    );
    // The inner State stays mounted until focus returns to the trigger.
    await waitFor(() => expect(screen.getByTestId('state')).toHaveTextContent('closed'));
  });
});
