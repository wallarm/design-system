import { useState } from 'react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import {
  type BadgeColor,
  SwatchPicker,
  SwatchPickerContent,
  SwatchPickerLabel,
  SwatchPickerRow,
  SwatchPickerSwatch,
  SwatchPickerTrigger,
} from './index';

const meta = {
  title: 'Behaviors/Lab/Agent-built/SwatchPicker',
  component: SwatchPicker,
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component:
          'Picks a categorical DS color (a `Badge` `color`) from a popover grid of swatches. An agent with no prior context built it from the shipped `@wallarm-org/behaviors` docs and the DS recipes, on a primitive of its own. The trigger is named by the label and the chosen color in words; opening focuses the chosen swatch, arrows move in two dimensions, Enter, Space or a click picks and closes, Escape closes without picking.',
      },
    },
  },
} satisfies Meta<typeof SwatchPicker>;

export default meta;

const WARM: BadgeColor[] = ['red', 'w-orange', 'amber', 'yellow', 'lime', 'green'];
const COOL: BadgeColor[] = ['teal', 'cyan', 'sky', 'blue', 'indigo', 'violet'];
// One neutral only: gray, zinc, neutral and stone are near twins side by side.
const MUTED: BadgeColor[] = ['fuchsia', 'pink', 'gray'];

/** Use to give a label or tag its color; the tag preview follows the pick. */
export const Basic: StoryFn<typeof meta> = () => {
  const [color, setColor] = useState<BadgeColor>('blue');
  const handleValueChange = (next: BadgeColor) => setColor(next);
  return (
    <div className='flex flex-col gap-12'>
      <SwatchPicker
        value={color}
        onValueChange={handleValueChange}
        className='flex-col items-start gap-4'
        data-testid='swatch-picker'
      >
        <SwatchPickerLabel>Label color</SwatchPickerLabel>
        <SwatchPickerTrigger />
        <SwatchPickerContent>
          <SwatchPickerRow value='warm'>
            {WARM.map(swatch => (
              <SwatchPickerSwatch key={swatch} value={swatch} />
            ))}
          </SwatchPickerRow>
          <SwatchPickerRow value='cool'>
            {COOL.map(swatch => (
              <SwatchPickerSwatch key={swatch} value={swatch} />
            ))}
          </SwatchPickerRow>
          <SwatchPickerRow value='muted'>
            {MUTED.map(swatch => (
              <SwatchPickerSwatch key={swatch} value={swatch} />
            ))}
          </SwatchPickerRow>
        </SwatchPickerContent>
      </SwatchPicker>
      <p className='text-sm text-text-secondary' data-testid='swatch-picker--picked'>
        Picked: {color}
      </p>
    </div>
  );
};

/** With no value, the trigger shows its `placeholder` and an empty swatch. */
export const Empty: StoryFn<typeof meta> = () => (
  <SwatchPicker className='flex-col items-start gap-4' data-testid='swatch-picker'>
    <SwatchPickerLabel>Tag color</SwatchPickerLabel>
    <SwatchPickerTrigger placeholder='No color' />
    <SwatchPickerContent>
      <SwatchPickerRow value='warm'>
        {WARM.map(swatch => (
          <SwatchPickerSwatch key={swatch} value={swatch} />
        ))}
      </SwatchPickerRow>
    </SwatchPickerContent>
  </SwatchPicker>
);

/** A short last row: Down from a column it lacks lands on its last swatch. */
export const ShortLastRow: StoryFn<typeof meta> = () => (
  <SwatchPicker
    defaultValue='violet'
    className='flex-col items-start gap-4'
    data-testid='swatch-picker'
  >
    <SwatchPickerLabel>Severity color</SwatchPickerLabel>
    <SwatchPickerTrigger />
    <SwatchPickerContent>
      <SwatchPickerRow value='cool'>
        {COOL.map(swatch => (
          <SwatchPickerSwatch key={swatch} value={swatch} />
        ))}
      </SwatchPickerRow>
      <SwatchPickerRow value='muted'>
        {MUTED.map(swatch => (
          <SwatchPickerSwatch key={swatch} value={swatch} />
        ))}
      </SwatchPickerRow>
    </SwatchPickerContent>
  </SwatchPicker>
);

/** A controlled value can refuse a pick: here gray is not allowed, so the trigger keeps its color. */
export const RefusedPick: StoryFn<typeof meta> = () => {
  const [color, setColor] = useState<BadgeColor>('green');
  const handleValueChange = (next: BadgeColor) => {
    if (next !== 'gray') setColor(next);
  };
  return (
    <SwatchPicker
      value={color}
      onValueChange={handleValueChange}
      className='flex-col items-start gap-4'
      data-testid='swatch-picker'
    >
      <SwatchPickerLabel>Status color</SwatchPickerLabel>
      <SwatchPickerTrigger />
      <SwatchPickerContent>
        <SwatchPickerRow value='muted'>
          {MUTED.map(swatch => (
            <SwatchPickerSwatch key={swatch} value={swatch} />
          ))}
        </SwatchPickerRow>
        <SwatchPickerRow value='warm'>
          {WARM.map(swatch => (
            <SwatchPickerSwatch key={swatch} value={swatch} />
          ))}
        </SwatchPickerRow>
      </SwatchPickerContent>
    </SwatchPicker>
  );
};
