import { useState } from 'react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import { createToggleController } from '@wallarm-org/behaviors';
import {
  Portal,
  ToggleIcon,
  ToggleRoot,
  TooltipContent,
  TooltipPositioner,
  TooltipRoot,
  TooltipTrigger,
} from '@wallarm-org/behaviors/react';
import { ChevronRight, Pin, WrapText } from '../../icons';
import {
  buttonBasePartRecipe,
  buttonBaseRecipe,
  buttonRecipe,
  cn,
  toggleButtonPartRecipe,
  toggleButtonRecipe,
  tooltipRecipe,
} from '../../recipes';

const meta = {
  title: 'Behaviors/Primitives/Toggle',
  component: ToggleRoot,
} satisfies Meta<typeof ToggleRoot>;

export default meta;

// The DS ToggleButton look: the button base, and the toggle colors with `active` from the state.
const toggleClasses = (active: boolean, iconOnly = false) =>
  cn(
    buttonBaseRecipe({ size: 'medium', iconOnly, hasNonTextEnd: false, fullWidth: false }),
    toggleButtonRecipe({ variant: 'outline', color: 'brand', active }),
  );
// A disabled toggle that keeps focus is aria-disabled: the part recipes draw that as disabled.
const ghostIcon = (active: boolean) =>
  cn(
    buttonBasePartRecipe({ size: 'small', iconOnly: true, hasNonTextEnd: false, fullWidth: false }),
    toggleButtonPartRecipe({ variant: 'ghost', color: 'neutral', active }),
  );
const action = cn(
  buttonBaseRecipe({ size: 'medium', fullWidth: false }),
  buttonRecipe({ variant: 'outline', color: 'neutral' }),
);
const tip = tooltipRecipe({ hasNonTextEnd: false });
const row = 'flex items-center gap-8';
const note = 'text-sm text-text-secondary';

const pinned = createToggleController();

/** Press Pin, or focus it and press Enter or Space: it stays pressed (`aria-pressed="true"`) until pressed again. The pressed look comes from the state you hold. */
export const Basic: StoryFn<typeof meta> = () => {
  const [pressed, setPressed] = useState(false);
  return (
    <ToggleRoot
      data-testid='toggle'
      pressed={pressed}
      onPressedChange={setPressed}
      className={toggleClasses(pressed)}
    >
      <ToggleIcon>
        <Pin />
      </ToggleIcon>
      Pin column
    </ToggleRoot>
  );
};

/** An icon-only toggle under a tooltip trigger (`asChild`), as the DS CodeSnippet's wrap button: one button with `aria-pressed` and the tooltip's `aria-describedby`. The tooltip follows the state. */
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
          className={ghostIcon(wrap)}
        >
          <ToggleIcon>
            <WrapText />
          </ToggleIcon>
        </ToggleRoot>
      </TooltipTrigger>
      <Portal>
        <TooltipPositioner>
          <TooltipContent className={tip}>{wrap ? 'Unwrap lines' : 'Wrap lines'}</TooltipContent>
        </TooltipPositioner>
      </Portal>
    </TooltipRoot>
  );
};

/** Both are disabled. Tab reaches only the second (`focusableWhenDisabled`, `aria-disabled`), so its tooltip can say why; a click on either does nothing. */
export const Disabled: StoryFn<typeof meta> = () => (
  <div className={row} data-testid='toggle-disabled'>
    <ToggleRoot disabled aria-label='Wrap lines' className={ghostIcon(false)}>
      <ToggleIcon>
        <WrapText />
      </ToggleIcon>
    </ToggleRoot>
    <TooltipRoot>
      <TooltipTrigger asChild>
        <ToggleRoot
          disabled
          focusableWhenDisabled
          defaultPressed
          aria-label='Wrap lines'
          className={ghostIcon(true)}
        >
          <ToggleIcon>
            <WrapText />
          </ToggleIcon>
        </ToggleRoot>
      </TooltipTrigger>
      <Portal>
        <TooltipPositioner>
          <TooltipContent className={tip}>Read-only snippet</TooltipContent>
        </TooltipPositioner>
      </Portal>
    </TooltipRoot>
  </div>
);

/** `mirror` flips an arrow icon in right-to-left pages (switch the Direction toolbar); the icon is hidden from screen readers, so the toggle needs its `aria-label`. */
export const MirroredIcon: StoryFn<typeof meta> = () => {
  const [pressed, setPressed] = useState(false);
  return (
    <ToggleRoot
      data-testid='toggle-mirror'
      aria-label='Follow'
      pressed={pressed}
      onPressedChange={setPressed}
      className={toggleClasses(pressed, true)}
    >
      <ToggleIcon mirror>
        <ChevronRight />
      </ToggleIcon>
    </ToggleRoot>
  );
};

const unpin = () => pinned.setPressed(false);
const pin = () => pinned.setPressed(true);

/** A controller presses the toggle from outside it, with the reason `imperative`: Pin and Unpin below drive the toggle above them. */
export const Controller: StoryFn<typeof meta> = () => {
  const [pressed, setPressed] = useState(true);
  return (
    <div className='flex flex-col items-start gap-8' data-testid='toggle-controller'>
      <ToggleRoot
        controller={pinned}
        pressed={pressed}
        onPressedChange={setPressed}
        className={toggleClasses(pressed)}
      >
        Pinned
      </ToggleRoot>
      <div className={row}>
        <button type='button' className={action} onClick={pin}>
          Pin
        </button>
        <button type='button' className={action} onClick={unpin}>
          Unpin
        </button>
        <span className={note}>{pressed ? 'Pinned' : 'Not pinned'}</span>
      </div>
    </div>
  );
};
