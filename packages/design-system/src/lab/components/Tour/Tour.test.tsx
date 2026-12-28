// components/Tour/Tour.test.tsx and every Tour.e2e.ts interaction and a11y scenario, ported by test
// id (jsdom: the e2e screenshots become class and attribute checks; the look is `lookParity`). The
// DS "positioner cva contains z-50" test becomes the `--layer-index` z checks (OB-M11). Plus the
// R159 status table, `details.cancel()`, focus return (O8), types, exports and stories.

import { type ReactNode, StrictMode, useRef, useState } from 'react';

import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { afterEach, describe, expect, it, rs } from '@rstest/core';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { checkPattern } from '@wallarm-org/behaviors/testing';

import * as DsIndex from '../../../components/Tour';
import { Tour as DsTour } from '../../../components/Tour/Tour';
import * as DsStories from '../../../components/Tour/Tour.stories';
import type { TourCloseProps as DsTourCloseProps } from '../../../components/Tour/TourClose';
import type {
  TourStepEffectArgs as DsTourStepEffectArgs,
  TourStepDetails,
} from '../../../components/Tour/types';
import { useTour } from '../../../components/Tour/useTour';
import { PortalContainerContext } from '../../../lib/portal/PortalContainerContext';
import { captureAnalyticsClicks } from '../../../testUtils/captureAnalyticsClicks';
import { ofType, query } from '../../testing/dom';
import { lookParity } from '../../testing/lookParity';
import type { Assignable, Equals, HasKey } from '../../testing/typeEquals';
import { Drawer, DrawerBody, DrawerContent } from '../Drawer';
import { TOUR_Z } from './classes';
import type {
  BeaconStepEffectOptions,
  TourActions,
  TourCloseProps,
  TourOpenChangeDetails,
  TourOpenChangeReason,
  TourProps,
  TourStatus,
  TourStep,
  TourStepAction,
  TourStepChangeDetails,
  TourStepChangeReason,
  TourStepEffectArgs,
  WaitForStepEventOptions,
} from './index';
import * as LabIndex from './index';
import { beaconStepEffect, Tour, TourClose, waitForStepEvent } from './index';
import * as LabStories from './Tour.stories';

const frame = () => act(() => new Promise(resolve => requestAnimationFrame(resolve)));
const flush = async () => {
  await frame();
  await frame();
  await act(() => new Promise(resolve => setTimeout(resolve, 0)));
};
const wait = (ms: number) => act(() => new Promise(resolve => setTimeout(resolve, ms)));

// `true` only for `any` (DS's Zag types use it), without writing `any`.
type IsAny<T> = 0 extends 1 & T ? true : false;

const byId = (id: string) => screen.queryByTestId(id);
const content = () => byId('tour--content');
// Open but waiting (a beacon, a target being resolved): the content is in the page, hidden.
// The beacon helper's body div (the spotlight part, also a body child in the portal, has a test id).
const BEACON = ':scope > .animate-pulse:not([data-testid])';
const visible = () => !!content() && !content()?.closest('[hidden]');
const button = (name: string) => screen.getByRole('button', { name });
const ids = (id: string) => () => document.getElementById(id);

function key(name: string, init: KeyboardEventInit = {}) {
  act(() => {
    (document.activeElement ?? document.body).dispatchEvent(
      new KeyboardEvent('keydown', { key: name, bubbles: true, cancelable: true, ...init }),
    );
  });
}
async function press(target: Element) {
  act(() => {
    for (const type of ['pointerdown', 'pointerup']) {
      target.dispatchEvent(
        new PointerEvent(type, { bubbles: true, pointerType: 'mouse', button: 0 }),
      );
    }
    fireEvent.click(target);
  });
  await flush();
}
const click = async (name: string) => {
  await userEvent.click(button(name));
  await flush();
};

afterEach(() => {
  cleanup();
  rs.useRealTimers();
});

// ---- Fixtures ----

const twoSteps: TourStep[] = [
  {
    id: 'first',
    type: 'dialog',
    title: 'First step',
    description: 'First step description',
    actions: [
      {
        label: 'Skip',
        action: 'skip',
        'data-testid': 'tour-skip',
        'data-analytics-id': 'TOUR_SKIP',
        'data-analytics-props': '{"step":1}',
      },
      {
        label: 'Next',
        action: 'next',
        'data-testid': 'tour-next',
        'data-analytics-id': 'TOUR_NEXT',
        'data-analytics-props': '{"step":1}',
      },
    ],
  },
  {
    id: 'second',
    type: 'dialog',
    title: 'Second step',
    description: 'Second step description',
    actions: [
      {
        label: 'Back',
        action: 'previous',
        'data-testid': 'tour-prev',
        'data-analytics-id': 'TOUR_PREV',
      },
      {
        label: 'Finish',
        action: 'dismiss',
        'data-testid': 'tour-finish',
        'data-analytics-id': 'TOUR_FINISH',
      },
    ],
  },
];

// The DS Basic story's steps on the lab API.
const basicSteps: TourStep[] = [
  {
    id: 'intro',
    type: 'dialog',
    title: 'Welcome on a board!',
    description: 'Here is the start dialog window',
  },
  {
    id: 'firstStep',
    type: 'tooltip',
    target: ids('first'),
    title: 'Common use case',
    description: 'Tour step with title, descriptions and progress info.',
  },
  {
    id: 'secondStep',
    type: 'tooltip',
    target: ids('second'),
    title: 'Add an image, GIF, or video',
    description: 'Tour step with an optional media slot.',
    positioning: { placement: 'top' },
    media: { src: './tour-cat.jpg', alt: 'Image alt' },
  },
  {
    id: 'thirdStep',
    type: 'tooltip',
    target: ids('third'),
    title: 'A variant where the target element is highlighted without overlay',
    description: 'The rest of the interface remains fully visible and interactive.',
    backdrop: false,
  },
  {
    id: 'fourthStep',
    type: 'tooltip',
    target: ids('fourth'),
    title: 'An alternative spotlight shape',
    description: 'Ideal for highlighting compact or icon-sized elements.',
    backdrop: false,
    spotlight: 'circle',
  },
  {
    id: 'finish',
    type: 'dialog',
    title: 'Done!',
    description: 'You have completed the tour.',
    actions: [
      { label: 'Back', action: 'previous' },
      { label: 'Finish', action: 'dismiss' },
    ],
    media: { src: './tour-dog.gif', alt: 'Completion' },
  },
];

const Page = () => (
  <div>
    <button type='button' id='first'>
      First step
    </button>
    <button type='button' id='second'>
      Second step
    </button>
    <button type='button' id='third'>
      Third step
    </button>
    <span id='fourth'>i</span>
  </div>
);

interface HarnessProps extends Omit<Partial<TourProps>, 'open'> {
  page?: ReactNode;
}

// A controlled tour started by a page button, as the stories do.
function Harness({
  steps = basicSteps,
  onOpenChange,
  page = <Page />,
  closeOnInteractOutside = false,
  ...props
}: HarnessProps) {
  const [open, setOpen] = useState(false);
  function start() {
    setOpen(true);
  }
  function handleOpenChange(next: boolean, details: TourOpenChangeDetails) {
    onOpenChange?.(next, details);
    setOpen(next);
  }
  return (
    <>
      {page}
      <button type='button' data-testid='tour-start' onClick={start}>
        Start tour
      </button>
      <Tour
        data-testid='tour'
        steps={steps}
        open={open}
        onOpenChange={handleOpenChange}
        closeOnInteractOutside={closeOnInteractOutside}
        {...props}
      />
    </>
  );
}

async function startTour() {
  await userEvent.click(screen.getByTestId('tour-start'));
  await flush();
  expect(content()).toBeVisible();
}

// ---- components/Tour/Tour.test.tsx ----

const renderTwo = (closeChild?: ReactNode) =>
  render(
    <Tour data-testid='tour' steps={twoSteps} defaultOpen>
      {closeChild}
    </Tour>,
  );

describe('Attribute pass-through (DS Tour.test.tsx)', () => {
  it('forwards data-analytics-id to the Next action <button>', async () => {
    renderTwo();
    await flush();
    const next = screen.getByTestId('tour-next');
    expect(next.tagName).toBe('BUTTON');
    expect(next).toHaveAttribute('data-analytics-id', 'TOUR_NEXT');
  });

  it('forwards data-analytics-props verbatim on action buttons', async () => {
    renderTwo();
    await flush();
    expect(screen.getByTestId('tour-skip')).toHaveAttribute('data-analytics-props', '{"step":1}');
  });

  it('forwards data-analytics-id to the Previous action after advancing', async () => {
    renderTwo();
    await flush();
    await userEvent.click(screen.getByTestId('tour-next'));
    await flush();
    const prev = screen.getByTestId('tour-prev');
    expect(prev.tagName).toBe('BUTTON');
    expect(prev).toHaveAttribute('data-analytics-id', 'TOUR_PREV');
  });

  it('forwards data-analytics-id to a consumer-rendered TourClose <button>', async () => {
    renderTwo(<TourClose data-testid='tour-close' data-analytics-id='TOUR_CLOSE' />);
    await flush();
    const close = screen.getByTestId('tour-close');
    expect(close.tagName).toBe('BUTTON');
    expect(close).toHaveAttribute('data-analytics-id', 'TOUR_CLOSE');
  });
});

describe('Auto-render opt-out (DS Tour.test.tsx)', () => {
  it('renders the default TourClose when no <TourClose> child is provided', async () => {
    renderTwo();
    await flush();
    expect(byId('tour--close')).toHaveAccessibleName('close tour');
    expect(screen.getAllByRole('button')).toHaveLength(3);
  });

  it('a <TourClose> child replaces the default exactly once', async () => {
    renderTwo(<TourClose data-testid='tour-close' data-analytics-id='TOUR_CLOSE' />);
    await flush();
    expect(screen.getAllByTestId('tour-close')).toHaveLength(1);
    expect(byId('tour--close')).toBeNull();
    expect(screen.getAllByRole('button', { name: 'close tour' })).toHaveLength(1);
  });

  it('other children are ignored', async () => {
    renderTwo(<span data-testid='stray'>x</span>);
    await flush();
    expect(byId('stray')).toBeNull();
  });
});

describe('Handler composition (DS Tour.test.tsx)', () => {
  it('fires a consumer onClick once and the dismiss still unmounts', async () => {
    const onClick = rs.fn();
    const steps: TourStep[] = [
      {
        id: 'only',
        type: 'dialog',
        title: 'Only',
        description: 'Only step',
        actions: [{ label: 'Got it', action: 'dismiss', 'data-testid': 'tour-dismiss', onClick }],
      },
    ];
    render(<Tour steps={steps} defaultOpen />);
    await flush();
    await userEvent.click(screen.getByTestId('tour-dismiss'));
    await flush();
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(byId('tour-dismiss')).toBeNull();
  });

  it('resolves analytics-id via closest() when an action <button> is clicked', async () => {
    const captured = captureAnalyticsClicks();
    renderTwo();
    await flush();
    await userEvent.click(screen.getByTestId('tour-next'));
    expect(captured).toHaveBeenCalledWith('TOUR_NEXT');
  });

  it('preserves analytics attributes across next → back', async () => {
    renderTwo();
    await flush();
    await userEvent.click(screen.getByTestId('tour-next'));
    await flush();
    await userEvent.click(screen.getByTestId('tour-prev'));
    await flush();
    const next = screen.getByTestId('tour-next');
    expect(next).toHaveAttribute('data-analytics-id', 'TOUR_NEXT');
    expect(next).toHaveAttribute('data-analytics-props', '{"step":1}');
  });
});

describe('defaultOpen (DS "autoStart renders the first step")', () => {
  it('renders the first step', async () => {
    renderTwo();
    await flush();
    expect(screen.getByText('First step')).toBeVisible();
  });

  it('closed: nothing in the page, no highlighted target', () => {
    render(<Harness />);
    expect(content()).toBeNull();
    expect(byId('tour--overlay')).toBeNull();
    expect(document.querySelector('[data-tour-highlighted]')).toBeNull();
  });
});

// ---- Stacking (replaces the DS "positioner cva contains z-50" test) ----

describe('Stacking (OB-M11)', () => {
  it('backdrop is DS Overlay; spotlight, positioner and content carry the --layer-index formula', async () => {
    render(<Harness />);
    await startTour();
    expect(byId('tour--overlay')).toHaveClass(
      'z-[calc(var(--drawer-overlay-z-index)+(var(--layer-index,0)*var(--drawer-level-ratio)))]',
    );
    for (const slot of ['spotlight', 'positioner', 'content']) {
      expect(byId(`tour--${slot}`)).toHaveClass(TOUR_Z);
    }
    expect(TOUR_Z).toBe(
      'z-[calc(var(--drawer-positioner-z-index)+(var(--layer-index,0)*var(--drawer-level-ratio)))]',
    );
    // Top level: index 0 → 40 / 50 / 50.
    for (const slot of ['overlay', 'positioner']) {
      expect(byId(`tour--${slot}`)?.style.getPropertyValue('--layer-index')).toBe('0');
    }
    await click('Start');
    expect(byId('tour--spotlight')?.style.getPropertyValue('--layer-index')).toBe('0');
  });

  it('opened over a lab Drawer, its --layer-index is above the drawer’s', async () => {
    function Over() {
      const [open, setOpen] = useState(false);
      function start() {
        setOpen(true);
      }
      return (
        <Drawer defaultOpen data-testid='drawer'>
          <DrawerContent>
            <DrawerBody>
              <Page />
              <button type='button' data-testid='tour-start' onClick={start}>
                Start tour
              </button>
            </DrawerBody>
          </DrawerContent>
          <Tour data-testid='tour' steps={basicSteps} open={open} />
        </Drawer>
      );
    }
    render(<Over />);
    await flush();
    const drawer = Number(byId('drawer--content')?.style.getPropertyValue('--layer-index'));
    await startTour();
    await click('Start');
    for (const slot of ['overlay', 'spotlight', 'positioner']) {
      const index = Number(byId(`tour--${slot}`)?.style.getPropertyValue('--layer-index'));
      expect(index).toBeGreaterThan(drawer);
    }
  });
});

// ---- Tour.e2e.ts, by test id ----

describe('Tour.e2e.ts Visual, as checks', () => {
  it('dialog step: backdrop shown, "1 of 6", 400 px dialog, primary Start focused', async () => {
    render(<Harness />);
    await startTour();
    expect(byId('tour--overlay')).toBeVisible();
    expect(byId('tour--progress')).toHaveTextContent('1 of 6');
    expect(content()).toHaveClass('w-[400px]');
    expect(byId('tour--positioner')).toHaveClass('fixed', 'inset-0');
    expect(byId('tour--overlay')?.style.position).toBe('fixed');
    expect(byId('tour--overlay')?.style.clipPath).toBe('');
    expect(document.activeElement).toBe(button('Start'));
  });

  it('tooltip step: "2 of 6", the spotlight shows and the target is highlighted', async () => {
    render(<Harness />);
    await startTour();
    await click('Start');
    expect(byId('tour--progress')).toHaveTextContent('2 of 6');
    expect(content()).toHaveClass('bg-component-tooltip-bg');
    expect(byId('tour--overlay')).toBeVisible();
    expect(byId('tour--spotlight')).toBeVisible();
    expect(byId('tour--spotlight')).toHaveClass('rounded-md', 'animate-pulse');
    expect(document.getElementById('first')).toHaveAttribute('data-tour-highlighted');
  });

  it('tooltip with media: "3 of 6", the image and its alt', async () => {
    render(<Harness />);
    await startTour();
    await click('Start');
    await click('Next');
    expect(byId('tour--progress')).toHaveTextContent('3 of 6');
    expect(byId('tour--media')?.querySelector('img')).toHaveAttribute('alt', 'Image alt');
  });

  it('a video src renders a muted looping video', async () => {
    const steps: TourStep[] = [{ id: 'v', type: 'dialog', media: { src: './clip.MP4' } }];
    render(<Tour data-testid='tour' steps={steps} defaultOpen />);
    await flush();
    const video = byId('tour--media')?.querySelector('video');
    expect(video).toHaveAttribute('src', './clip.MP4');
    expect(video).toHaveAttribute('autoplay');
    expect(video).toHaveAttribute('loop');
    expect(video?.muted).toBe(true);
  });

  it('tooltip without backdrop: "4 of 6", no overlay', async () => {
    render(<Harness />);
    await startTour();
    await click('Start');
    await click('Next');
    await click('Next');
    expect(byId('tour--progress')).toHaveTextContent('4 of 6');
    expect(byId('tour--overlay')).toBeNull();
    expect(byId('tour--spotlight')).toBeVisible();
  });

  it('circle spotlight: "5 of 6", rounded-full', async () => {
    render(<Harness />);
    await startTour();
    await click('Start');
    for (let i = 0; i < 3; i++) await click('Next');
    expect(byId('tour--progress')).toHaveTextContent('5 of 6');
    expect(byId('tour--spotlight')).toHaveClass('rounded-full!');
  });

  it('finish dialog with media: "6 of 6", backdrop back', async () => {
    render(<Harness />);
    await startTour();
    await click('Start');
    for (let i = 0; i < 4; i++) await click('Next');
    expect(byId('tour--progress')).toHaveTextContent('6 of 6');
    expect(byId('tour--overlay')).toBeVisible();
    expect(byId('tour--media')?.querySelector('img')).toHaveAttribute('alt', 'Completion');
  });
});

describe('Tour.e2e.ts Interactions', () => {
  it('the per-step primary focus does not scroll (a not yet positioned step would scroll the page to its top)', async () => {
    const focus = rs.spyOn(HTMLElement.prototype, 'focus');
    render(<Harness />);
    await startTour();
    await click('Start');
    const calls = focus.mock.contexts
      .map((el, i) => [el, focus.mock.calls[i]?.[0]] as const)
      .filter(([el]) => el instanceof HTMLElement && el.textContent === 'Next');
    expect(calls.length).toBeGreaterThan(0);
    for (const [, options] of calls) expect(options).toMatchObject({ preventScroll: true });
    focus.mockRestore();
  });

  it('Back returns to the previous step', async () => {
    render(<Harness />);
    await startTour();
    await click('Start');
    await click('Next');
    await click('Back');
    expect(content()).toHaveTextContent('Common use case');
  });

  it('Skip closes the tour, status skipped (O3)', async () => {
    const onOpenChange = rs.fn();
    render(<Harness onOpenChange={onOpenChange} />);
    await startTour();
    await click('Skip');
    expect(content()).toBeNull();
    expect(onOpenChange).toHaveBeenCalledTimes(1);
    expect(onOpenChange.mock.calls[0]?.[1]).toMatchObject({
      reason: 'action',
      status: 'skipped',
      step: 'intro',
    });
  });

  it('Finish closes the tour, status completed', async () => {
    const onOpenChange = rs.fn();
    render(<Harness onOpenChange={onOpenChange} />);
    await startTour();
    await click('Start');
    for (let i = 0; i < 4; i++) await click('Next');
    await click('Finish');
    expect(content()).toBeNull();
    expect(onOpenChange.mock.calls.map(call => call[1].status)).toEqual(['completed']);
  });

  it('the close button closes the tour, status dismissed', async () => {
    const onOpenChange = rs.fn();
    render(<Harness onOpenChange={onOpenChange} />);
    await startTour();
    await userEvent.click(screen.getByTestId('tour--close'));
    await flush();
    expect(content()).toBeNull();
    expect(onOpenChange.mock.calls[0]?.[1]).toMatchObject({
      reason: 'close-press',
      status: 'dismissed',
    });
  });

  it.each([
    ['', false],
    [' (StrictMode)', true],
  ])(
    'beacon%s: pulses, content hidden; a click on the target shows the step; close',
    async (_, strict) => {
      function Beacon() {
        const steps: TourStep[] = [
          {
            id: 'beacon',
            type: 'tooltip',
            target: ids('tip'),
            title: 'Quick tip',
            description: 'One step: a single Got it.',
            backdrop: false,
            effect: beaconStepEffect(),
          },
        ];
        return (
          <>
            <button type='button' id='tip'>
              Quick tip
            </button>
            <Tour data-testid='tour' steps={steps} defaultOpen closeOnInteractOutside={false} />
          </>
        );
      }
      render(
        strict ? (
          <StrictMode>
            <Beacon />
          </StrictMode>
        ) : (
          <Beacon />
        ),
      );
      await flush();
      // StrictMode reran the effect: one beacon, the first one cleaned up.
      expect(document.body.querySelectorAll(BEACON)).toHaveLength(1);
      const beacon = document.body.querySelector(BEACON);
      expect(beacon).not.toBeNull();
      expect(visible()).toBe(false);
      await userEvent.click(button('Quick tip'));
      await flush();
      expect(beacon?.isConnected).toBe(false);
      expect(content()).toHaveTextContent('Quick tip');
      // An effect step: no actions, the close stays.
      expect(byId('tour--footer')?.querySelector('button')).toBeNull();
      await userEvent.click(screen.getByTestId('tour--close'));
      await flush();
      expect(content()).toBeNull();
    },
  );

  it('a revisited beacon target shows at once (no beacon)', async () => {
    const target = document.createElement('button');
    document.body.append(target);
    const show = rs.fn();
    const effect = beaconStepEffect({ shape: 'circle' } satisfies BeaconStepEffectOptions);
    const args = { show, next: rs.fn(), goto: rs.fn(), dismiss: rs.fn(), target: () => target };
    const cleanupFirst = effect(args);
    const beacon = query(document.body, BEACON, HTMLElement);
    expect(beacon).toHaveClass('rounded-full!');
    expect(beacon.style.width).toBe('16px');
    target.click();
    expect(show).toHaveBeenCalledTimes(1);
    expect(beacon.isConnected).toBe(false);
    cleanupFirst();
    effect(args);
    expect(show).toHaveBeenCalledTimes(2);
    expect(document.body.querySelector(BEACON)).toBeNull();
    target.remove();
  });

  function Interaction() {
    const steps: TourStep[] = [
      {
        id: 'intro',
        type: 'dialog',
        title: 'New feature available!',
        description: 'Complete each step to proceed.',
        actions: [{ label: 'Start', action: 'next' }],
      },
      {
        id: 'firstButton',
        type: 'tooltip',
        title: 'Click the Add button',
        target: ids('add'),
        effect: args => waitForStepEvent('click', args),
      },
      {
        id: 'secondButton',
        type: 'tooltip',
        title: 'Click the Change button',
        target: ids('change'),
        effect: args => waitForStepEvent('click', args),
      },
      { id: 'done', type: 'dialog', title: 'Great!', description: 'Let`s move on' },
    ];
    return (
      <Harness
        steps={steps}
        page={
          <>
            <button type='button' id='add'>
              Add Item
            </button>
            <button type='button' id='change'>
              Change Item
            </button>
          </>
        }
      />
    );
  }

  it('wait-for-click: each target click advances; Finish closes', async () => {
    render(<Interaction />);
    await startTour();
    await click('Start');
    expect(content()).toHaveTextContent('Click the Add button');
    await click('Add Item');
    expect(content()).toHaveTextContent('Click the Change button');
    await click('Change Item');
    expect(content()).toHaveTextContent('Great!');
    await click('Finish');
    expect(content()).toBeNull();
  });

  it('wait-for-click: the target gets focus 150 ms after show() and keeps it', async () => {
    render(<Interaction />);
    await startTour();
    await click('Start');
    await wait(160);
    await flush();
    expect(document.activeElement).toBe(button('Add Item'));
  });

  it('wait-for-input: "J" plus 2 s stays; "John" advances after the debounce', async () => {
    function Input() {
      const steps: TourStep[] = [
        {
          id: 'enter-name',
          type: 'tooltip',
          title: 'Enter Your Name',
          target: ids('name'),
          positioning: { placement: 'bottom-start' },
          effect: args =>
            waitForStepEvent('input', args, {
              predicate: el => el instanceof HTMLInputElement && el.value.trim().length >= 2,
              delay: 1500,
            }),
        },
        { id: 'enter-email', type: 'tooltip', title: 'Enter Your Email', target: ids('email') },
      ];
      return (
        <Harness
          steps={steps}
          page={
            <>
              <input id='name' placeholder='Enter your name' />
              <input id='email' placeholder='Enter your email' />
            </>
          }
        />
      );
    }
    render(<Input />);
    await startTour();
    expect(content()).toHaveTextContent('Enter Your Name');
    // The listener attaches a frame after show(); fake timers from here, for the debounce only.
    await flush();
    rs.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    const name = screen.getByPlaceholderText('Enter your name');
    fireEvent.input(name, { target: { value: 'J' } });
    act(() => rs.advanceTimersByTime(2000));
    expect(content()).toHaveTextContent('Enter Your Name');
    fireEvent.input(name, { target: { value: 'John' } });
    act(() => rs.advanceTimersByTime(1499));
    expect(content()).toHaveTextContent('Enter Your Name');
    act(() => rs.advanceTimersByTime(1));
    act(() => rs.advanceTimersByTime(200));
    rs.useRealTimers();
    await flush();
    expect(content()).toHaveTextContent('Enter Your Email');
  });
});

describe('Tour.e2e.ts Accessibility', () => {
  it('ArrowRight goes to the next step, ArrowLeft back', async () => {
    const onStepChange = rs.fn();
    render(<Harness onStepChange={onStepChange} />);
    await startTour();
    await click('Start');
    expect(content()).toHaveTextContent('Common use case');
    key('ArrowRight');
    await flush();
    expect(content()).toHaveTextContent('Add an image, GIF, or video');
    expect(onStepChange.mock.lastCall?.[1]).toMatchObject({ reason: 'list-navigation', index: 2 });
    key('ArrowLeft');
    await flush();
    expect(content()).toHaveTextContent('Common use case');
  });

  it('Escape closes the tour (dismissed)', async () => {
    const onOpenChange = rs.fn();
    render(<Harness onOpenChange={onOpenChange} />);
    await startTour();
    key('Escape');
    await flush();
    expect(content()).toBeNull();
    expect(onOpenChange.mock.calls[0]?.[1]).toMatchObject({
      reason: 'escape-key',
      status: 'dismissed',
    });
  });

  it('5× Tab keeps focus inside the content and the target', async () => {
    render(<Harness />);
    await startTour();
    await click('Start');
    const target = document.getElementById('first');
    for (let i = 0; i < 5; i++) {
      await userEvent.tab();
      const active = document.activeElement;
      expect(content()?.contains(active) || active === target).toBe(true);
    }
  });

  it('ArrowRight is blocked during an effect step; ArrowLeft still goes back', async () => {
    function Effect() {
      const steps: TourStep[] = [
        { id: 'intro', type: 'dialog', title: 'Intro', actions: [{ label: 'Go', action: 'next' }] },
        {
          id: 'wait',
          type: 'dialog',
          title: 'Click the Add button',
          effect: args => waitForStepEvent('click', { ...args, target: ids('add') }),
        },
        { id: 'done', type: 'dialog', title: 'Great!' },
      ];
      return (
        <Harness
          steps={steps}
          page={
            <button type='button' id='add'>
              Add Item
            </button>
          }
        />
      );
    }
    render(<Effect />);
    await startTour();
    await click('Go');
    content()?.focus();
    key('ArrowRight');
    await flush();
    expect(content()).toHaveTextContent('Click the Add button');
    key('ArrowLeft');
    await flush();
    expect(content()).toHaveTextContent('Intro');
  });

  it("checkPattern(content, 'alertdialog') gives 0 problems", async () => {
    render(<Harness />);
    await startTour();
    await checkPattern(screen.getByTestId('tour--content'), 'alertdialog', { act });
  });

  it('labelled actions carry no aria-label (O4); the X keeps "close tour"', async () => {
    render(<Harness />);
    await startTour();
    expect(button('Start')).not.toHaveAttribute('aria-label');
    expect(button('Skip')).not.toHaveAttribute('aria-label');
    expect(byId('tour--close')).toHaveAttribute('aria-label', 'close tour');
  });

  it('focus returns to the Start button after close (O8)', async () => {
    render(<Harness />);
    await startTour();
    key('Escape');
    await flush();
    expect(document.activeElement).toBe(screen.getByTestId('tour-start'));
  });
});

// ---- R159: one status per close ----

describe('Status table (Review Focus 6)', () => {
  const statuses = (spy: ReturnType<typeof rs.fn>) =>
    spy.mock.calls.map(call => [call[1].reason, call[1].status]);

  it('Escape on the last step is dismissed, not completed (O2)', async () => {
    const onOpenChange = rs.fn();
    render(<Harness onOpenChange={onOpenChange} defaultStep='finish' />);
    await startTour();
    expect(content()).toHaveTextContent('Done!');
    key('Escape');
    await flush();
    expect(statuses(onOpenChange)).toEqual([['escape-key', 'dismissed']]);
  });

  it('the X on the last step is dismissed', async () => {
    const onOpenChange = rs.fn();
    render(<Harness onOpenChange={onOpenChange} defaultStep='finish' />);
    await startTour();
    await userEvent.click(screen.getByTestId('tour--close'));
    await flush();
    expect(statuses(onOpenChange)).toEqual([['close-press', 'dismissed']]);
  });

  it('a one-step Got it is completed', async () => {
    const onOpenChange = rs.fn();
    render(<Harness onOpenChange={onOpenChange} steps={[{ id: 'one', type: 'dialog' }]} />);
    await startTour();
    expect(byId('tour--progress')).toBeNull();
    await click('Got it');
    expect(statuses(onOpenChange)).toEqual([['action', 'completed']]);
  });

  it("a function action's next() on the last step completes (O1: no wrap)", async () => {
    const onOpenChange = rs.fn();
    const last: TourStepAction = { label: 'Done', action: tour => tour.next() };
    const steps: TourStep[] = [
      { id: 'a', type: 'dialog' },
      { id: 'b', type: 'dialog', actions: [last] },
    ];
    render(<Harness onOpenChange={onOpenChange} steps={steps} defaultStep='b' />);
    await startTour();
    await click('Done');
    expect(statuses(onOpenChange)).toEqual([['action', 'completed']]);
  });

  it("an effect's next() on the last step completes", async () => {
    const onOpenChange = rs.fn();
    let next: () => void = () => undefined;
    const steps: TourStep[] = [
      { id: 'a', type: 'dialog' },
      {
        id: 'b',
        type: 'dialog',
        effect: args => {
          next = args.next;
          args.show();
        },
      },
    ];
    render(<Harness onOpenChange={onOpenChange} steps={steps} />);
    await startTour();
    await click('Start');
    act(() => next());
    await flush();
    expect(statuses(onOpenChange)).toEqual([['imperative', 'completed']]);
  });

  it('a target that never appears closes after 3 s with not-found, even when canceled', async () => {
    const onOpenChange = rs.fn((_open: boolean, details: TourOpenChangeDetails) =>
      details.cancel(),
    );
    const steps: TourStep[] = [{ id: 'x', target: () => null, title: 'Missing' }];
    rs.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    render(<Tour data-testid='tour' steps={steps} defaultOpen onOpenChange={onOpenChange} />);
    expect(visible()).toBe(false);
    act(() => rs.advanceTimersByTime(2999));
    expect(onOpenChange).not.toHaveBeenCalled();
    act(() => rs.advanceTimersByTime(1));
    expect(statuses(onOpenChange)).toEqual([['anchor-hidden', 'not-found']]);
    rs.useRealTimers();
    await flush();
    expect(content()).toBeNull();
  });
});

// ---- Review Focus 4: the kernel details, cancelable, in uncontrolled mode ----

describe('details.cancel() (Review Focus 4)', () => {
  it('a canceled step change keeps the step', async () => {
    const onStepChange = rs.fn((_step: string | null, details: TourStepChangeDetails) =>
      details.cancel(),
    );
    render(<Tour data-testid='tour' steps={twoSteps} defaultOpen onStepChange={onStepChange} />);
    await flush();
    await userEvent.click(screen.getByTestId('tour-next'));
    await flush();
    expect(onStepChange).toHaveBeenCalledWith(
      'second',
      expect.objectContaining({ reason: 'next-press', index: 1, total: 2, canceled: true }),
    );
    expect(content()).toHaveTextContent('First step');
  });

  it('a canceled Escape keeps the tour open', async () => {
    const onOpenChange = rs.fn((_open: boolean, details: TourOpenChangeDetails) =>
      details.cancel(),
    );
    render(<Tour data-testid='tour' steps={twoSteps} defaultOpen onOpenChange={onOpenChange} />);
    await flush();
    key('Escape');
    await flush();
    expect(onOpenChange).toHaveBeenCalledTimes(1);
    expect(content()).toBeVisible();
  });
});

describe('Outside press', () => {
  it('closeOnInteractOutside (default true): a backdrop press closes (outside-press)', async () => {
    const onOpenChange = rs.fn();
    render(<Harness onOpenChange={onOpenChange} closeOnInteractOutside />);
    await startTour();
    await press(screen.getByTestId('tour--overlay'));
    expect(content()).toBeNull();
    expect(onOpenChange.mock.calls[0]?.[1]).toMatchObject({ reason: 'outside-press' });
  });

  it('false: a backdrop press keeps it', async () => {
    render(<Harness />);
    await startTour();
    await press(screen.getByTestId('tour--overlay'));
    expect(content()).toBeVisible();
  });
});

// ---- Look parity per step of Basic ----

const dsBasicSteps = (): TourStepDetails[] =>
  basicSteps.map(({ positioning, media, spotlight, actions, ...step }) => ({
    ...step,
    title: step.title,
    description: step.description,
    ...(positioning?.placement && { placement: positioning.placement }),
    ...((media || spotlight) && {
      meta: { mediaSrc: media?.src, mediaAlt: media?.alt, shape: spotlight },
    }),
    ...(actions && {
      actions: actions.map(({ label, action }) => ({
        label,
        action: action === 'previous' ? 'prev' : typeof action === 'function' ? 'dismiss' : action,
      })),
    }),
  }));

function DsBasic() {
  const tour = useTour({ steps: dsBasicSteps(), autoStart: true, closeOnInteractOutside: false });
  return (
    <>
      <Page />
      <DsTour data-testid='tour' tour={tour} />
    </>
  );
}

function LabBasic() {
  return (
    <>
      <Page />
      <Tour data-testid='tour' steps={basicSteps} defaultOpen closeOnInteractOutside={false} />
    </>
  );
}

// The DS body, media and footer are plain divs: give them the lab's slots to pair them.
const PAIR = { body: 'tour-body', media: 'tour-media', footer: 'tour-footer' };
const pairDs = () => {
  for (const [slot, name] of Object.entries(PAIR)) {
    byId(`tour--${slot}`)?.setAttribute('data-slot', name);
  }
};

describe('Look parity with components/Tour, per step of Basic', () => {
  for (const [index, name] of [
    'dialog',
    'tooltip',
    'tooltip with media',
    'tooltip without backdrop',
    'circle spotlight',
    'finish dialog with media',
  ].entries()) {
    it(`step ${index + 1}: ${name}`, async () => {
      const prepare = async () => {
        await flush();
        for (let i = 0; i < index; i++) {
          // The primary button (DS names it "next step" by its aria-label, O4).
          const buttons = byId('tour--footer')?.querySelectorAll('button');
          await userEvent.click(ofType(buttons?.[buttons.length - 1], HTMLElement, 'the primary'));
          await flush();
        }
        pairDs();
      };
      const result = await lookParity(<LabBasic />, <DsBasic />, {
        prepare,
        aliases: {
          'tour-action-trigger': 'tour-action',
          'tour-progress-text': 'tour-progress',
          'tour-control': 'tour-footer',
          'tour-close-trigger': 'tour-close',
          // DS title and description are Ark tooltip triggers; the lab's are kernel tour parts.
          'tooltip-trigger': 'tour-text',
          'tour-title': 'tour-text',
          'tour-description': 'tour-text',
        },
        // Ark's spotlight presence state: no spotlight class reads it.
        ignoreAttrs: { 'tour-spotlight': ['data-state'] },
        // OB-M11: DS z-50 on the spotlight, positioner and content is the formula at index 0.
        classAliases: { 'z-50': TOUR_Z },
      });
      expect(result).toBe('');
    });
  }
});

// ---- Public API ----

describe('Public API', () => {
  it('has a lab story for every DS story, plus the lab-only ones', () => {
    expect(Object.keys(LabStories).sort()).toEqual(
      [...Object.keys(DsStories), 'MissingTarget', 'OutsidePress', 'TallPage'].sort(),
    );
  });

  it('exports these values', () => {
    expect(Object.keys(LabIndex).sort()).toEqual([
      'Tour',
      'TourClose',
      'beaconStepEffect',
      'waitForStepEvent',
    ]);
    expect('useTour' in LabIndex).toBe(false);
    expect('useTour' in DsIndex).toBe(true);
  });

  it('pins the props, details, reasons and removed DS keys', () => {
    type Pins = [
      Equals<
        keyof TourProps,
        | 'steps'
        | 'open'
        | 'defaultOpen'
        | 'onOpenChange'
        | 'step'
        | 'defaultStep'
        | 'onStepChange'
        | 'closeOnInteractOutside'
        | 'children'
        | 'data-testid'
      >,
      Equals<Parameters<NonNullable<TourProps['onOpenChange']>>, [boolean, TourOpenChangeDetails]>,
      Equals<
        Parameters<NonNullable<TourProps['onStepChange']>>,
        [string | null, TourStepChangeDetails]
      >,
      // `started` only from an agent's start: a user's start never calls back (T3).
      Equals<TourStatus, 'started' | 'completed' | 'skipped' | 'dismissed' | 'not-found'>,
      Equals<
        TourOpenChangeReason,
        | 'imperative'
        | 'close-press'
        | 'action'
        | 'escape-key'
        | 'outside-press'
        | 'focus-out'
        | 'anchor-hidden'
      >,
      Equals<
        TourStepChangeReason,
        'next-press' | 'previous-press' | 'list-navigation' | 'action' | 'imperative'
      >,
      Equals<TourOpenChangeDetails['reason'], TourOpenChangeReason>,
      Equals<TourOpenChangeDetails['status'], TourStatus>,
      Equals<TourOpenChangeDetails['step'], string | null>,
      Equals<TourStepChangeDetails['reason'], TourStepChangeReason>,
      Equals<TourStepChangeDetails['index'], number>,
      Equals<TourStepChangeDetails['total'], number>,
      Equals<TourProps['closeOnInteractOutside'], boolean | undefined>,
      Equals<TourStep['spotlight'], 'rect' | 'circle' | undefined>,
      Equals<TourStep['media'], { src: string; alt?: string } | undefined>,
      Equals<
        TourStepAction['action'],
        'next' | 'previous' | 'dismiss' | 'skip' | ((tour: TourActions) => void)
      >,
      Equals<keyof TourActions, 'next' | 'previous' | 'dismiss' | 'skip' | 'goto'>,
      Equals<keyof TourStepEffectArgs, 'show' | 'next' | 'goto' | 'dismiss' | 'target'>,
      Equals<Extract<keyof TourStep, 'placement' | 'offset' | 'arrow'>, never>,
      Equals<Extract<keyof TourProps, 'tour' | 'lazyMount' | 'unmountOnExit'>, never>,
      Equals<Extract<keyof typeof LabIndex, 'useTour'>, never>,
      Equals<WaitForStepEventOptions['delay'], number | undefined>,
      Equals<TourCloseProps['data-testid'], string | undefined>,
      // The kept TourStep keys against DS (R132): equal, or the documented difference.
      Equals<TourStep['id'], TourStepDetails['id']>,
      Equals<TourStep['target'], TourStepDetails['target']>,
      Equals<TourStep['backdrop'], TourStepDetails['backdrop']>,
      // title / description: Zag's required `any` → optional ReactNode (T12).
      IsAny<TourStepDetails['title']>,
      IsAny<TourStepDetails['description']>,
      Equals<TourStep['title'], ReactNode>,
      Equals<TourStep['description'], ReactNode>,
      // type: minus Zag's 'floating' (T9).
      Equals<TourStepDetails['type'], TourStep['type'] | 'floating'>,
      // effect: same return; the args lose `update` (T9).
      Equals<
        ReturnType<NonNullable<TourStep['effect']>>,
        ReturnType<NonNullable<TourStepDetails['effect']>>
      >,
      Equals<Parameters<NonNullable<TourStep['effect']>>, [TourStepEffectArgs]>,
      Equals<Parameters<NonNullable<TourStepDetails['effect']>>, [DsTourStepEffectArgs]>,
      Equals<keyof DsTourStepEffectArgs, keyof TourStepEffectArgs | 'update'>,
      Equals<Pick<DsTourStepEffectArgs, keyof TourStepEffectArgs>, TourStepEffectArgs>,
      // meta: Record<string, any> → Record<string, unknown> (T12).
      IsAny<NonNullable<TourStepDetails['meta']>[string]>,
      Equals<TourStep['meta'], Record<string, unknown> | undefined>,
      // actions: the lab TourStepAction (T7).
      Equals<TourStep['actions'], TourStepAction[] | undefined>,
      // TourCloseProps: DS's minus Ark `asChild` (T12); `key` is JSX's, not a prop.
      Equals<TourCloseProps, Omit<DsTourCloseProps, 'asChild' | 'key'>>,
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
      true,
      true,
    ];
    expect(pins.every(Boolean)).toBe(true);
    // The `tour` prop and useTour are gone (T1); Ark render-strategy props are gone (T8).
    const tourGone: HasKey<TourProps, 'tour'> = false;
    const lazyGone: HasKey<TourProps, 'lazyMount'> = false;
    expect([tourGone, lazyGone]).toEqual([false, false]);
    // action 'prev' → 'previous' (T7)
    const prev: Assignable<{ label: string; action: 'prev' }, TourStepAction> = false;
    // step placement and offset → positioning.placement / positioning.offset (T6b)
    const placed: HasKey<TourStep, 'placement'> = false;
    const offset: HasKey<TourStep, 'offset'> = false;
    // `meta` is consumer data now: `meta.mediaSrc` no longer draws (T6), but still type-checks.
    const meta: TourStep = { id: 'a', meta: { mediaSrc: './x.png' } };
    expect([prev, placed, offset, meta]).toHaveLength(4);
    // TourStepDetails → TourStep (T5); TourStatusChangeDetails removed: status is in the open
    // details (T3, T5); TourStepChangeDetailsExtended removed (T4, T5).
    expect(readFileSync(join(__dirname, 'index.ts'), 'utf8')).not.toMatch(
      /\b(TourStepDetails|TourStatusChangeDetails|TourStepChangeDetailsExtended)\b/,
    );
  });
});

// Portal audit #6: DS `TourInner` portals into the `PortalContainerContext` element; so does the twin.
describe('Portal container (DS TourInner)', () => {
  it('renders the step into the PortalContainerContext element', async () => {
    function InContainer() {
      const ref = useRef<HTMLDivElement>(null);
      return (
        <PortalContainerContext value={ref}>
          <div ref={ref} data-testid='container' />
          <Tour data-testid='tour' steps={twoSteps} defaultOpen />
        </PortalContainerContext>
      );
    }
    render(<InContainer />);
    await flush();
    expect(screen.getByTestId('container').contains(content())).toBe(true);
  });
});
