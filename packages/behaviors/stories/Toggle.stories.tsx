import { useState } from 'react';

import { createToggleController, type TogglePressedState } from '@wallarm-org/behaviors';
import {
  Portal,
  ToggleIcon,
  ToggleRoot,
  TooltipContent,
  TooltipPositioner,
  TooltipRoot,
  TooltipTrigger,
} from '@wallarm-org/behaviors/react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';

import { ArrowRight, Pin, WrapText } from './icons';

const meta = {
  title: 'Behaviors/Primitives/Toggle',
  component: ToggleRoot,
} satisfies Meta<typeof ToggleRoot>;

export default meta;

const pinned = createToggleController();

/** Press Pin column, or focus it and press Enter or Space: it stays pressed (`aria-pressed="true"`) until pressed again. The story holds the state. */
export const Basic: StoryFn<typeof meta> = () => {
  const [pressed, setPressed] = useState(false);
  return (
    <ToggleRoot data-testid='toggle' pressed={pressed} onPressedChange={setPressed}>
      <ToggleIcon>
        <Pin />
      </ToggleIcon>
      Pin column
    </ToggleRoot>
  );
};

/** Starts pressed and holds its own state from `defaultPressed`. Press it: it releases. */
export const Uncontrolled: StoryFn<typeof meta> = () => (
  <ToggleRoot data-testid='toggle-uncontrolled' defaultPressed>
    Bold
  </ToggleRoot>
);

/** `pressed="mixed"` shows a partly pressed toggle, like Bold over text that is only partly bold: `aria-pressed="mixed"` and `data-mixed`. Press it: it asks for `true`, then flips as usual. */
export const Mixed: StoryFn<typeof meta> = () => {
  const [pressed, setPressed] = useState<TogglePressedState>('mixed');
  return (
    <ToggleRoot data-testid='toggle-mixed' pressed={pressed} onPressedChange={setPressed}>
      Bold
    </ToggleRoot>
  );
};

/** An icon-only toggle under a tooltip trigger (`asChild`): one button with `aria-pressed` and the tooltip's `aria-describedby`. Hover or focus it to show the tooltip. */
export const WithTooltip: StoryFn<typeof meta> = () => {
  const [wrap, setWrap] = useState(false);
  return (
    <TooltipRoot>
      <TooltipTrigger asChild>
        <ToggleRoot
          data-testid='toggle-wrap'
          aria-label='Wrap lines'
          pressed={wrap}
          onPressedChange={setWrap}
        >
          <ToggleIcon>
            <WrapText />
          </ToggleIcon>
        </ToggleRoot>
      </TooltipTrigger>
      <Portal>
        <TooltipPositioner>
          <TooltipContent>{wrap ? 'Lines wrap' : 'Lines scroll'}</TooltipContent>
        </TooltipPositioner>
      </Portal>
    </TooltipRoot>
  );
};

/** Both are disabled. Tab reaches only the second (`focusableWhenDisabled`, `aria-disabled`), so its tooltip can say why; a click on either does nothing. A `fieldset disabled` disables the third. */
export const Disabled: StoryFn<typeof meta> = () => (
  <div data-testid='toggle-disabled'>
    <ToggleRoot disabled aria-label='Wrap lines'>
      <ToggleIcon>
        <WrapText />
      </ToggleIcon>
    </ToggleRoot>
    <TooltipRoot>
      <TooltipTrigger asChild>
        <ToggleRoot disabled focusableWhenDisabled defaultPressed aria-label='Wrap lines'>
          <ToggleIcon>
            <WrapText />
          </ToggleIcon>
        </ToggleRoot>
      </TooltipTrigger>
      <Portal>
        <TooltipPositioner>
          <TooltipContent>Read-only snippet</TooltipContent>
        </TooltipPositioner>
      </Portal>
    </TooltipRoot>
    <fieldset disabled>
      <legend>Locked settings</legend>
      <ToggleRoot>Pin column</ToggleRoot>
    </fieldset>
  </div>
);

/** `mirror` flips an arrow icon in right-to-left text: the second toggle is `dir="rtl"`. The icon is hidden from screen readers, so each toggle has its `aria-label`. */
export const MirroredIcon: StoryFn<typeof meta> = () => {
  const [pressed, setPressed] = useState(false);
  return (
    <div data-testid='toggle-mirror'>
      <ToggleRoot aria-label='Follow' pressed={pressed} onPressedChange={setPressed}>
        <ToggleIcon mirror>
          <ArrowRight />
        </ToggleIcon>
      </ToggleRoot>
      <ToggleRoot dir='rtl' aria-label='Follow, right to left'>
        <ToggleIcon mirror>
          <ArrowRight />
        </ToggleIcon>
      </ToggleRoot>
    </div>
  );
};

const unpin = () => pinned.setPressed(false);
const pin = () => pinned.setPressed(true);
const flip = () => pinned.toggle();

/** A controller presses the toggle from outside it, with the reason `imperative`: Pin, Unpin and Flip below drive the toggle above them. */
export const Controller: StoryFn<typeof meta> = () => {
  const [pressed, setPressed] = useState(true);
  return (
    <>
      <ToggleRoot
        controller={pinned}
        pressed={pressed}
        onPressedChange={setPressed}
        data-testid='toggle-controller'
      >
        Pinned
      </ToggleRoot>
      <div>
        <button type='button' onClick={pin}>
          Pin
        </button>
        <button type='button' onClick={unpin}>
          Unpin
        </button>
        <button type='button' onClick={flip}>
          Flip
        </button>
        <output>{pressed ? 'Pinned' : 'Not pinned'}</output>
      </div>
    </>
  );
};
