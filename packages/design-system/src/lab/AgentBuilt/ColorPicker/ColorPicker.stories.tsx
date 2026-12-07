import { useState } from 'react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import {
  ColorPicker,
  ColorPickerAlphaSlider,
  ColorPickerArea,
  ColorPickerAreaThumb,
  ColorPickerHexInput,
  ColorPickerHueSlider,
  ColorPickerSwatch,
  parseHex,
} from './index';

const meta = {
  title: 'Behaviors/Lab/Agent-built/ColorPicker',
  component: ColorPicker,
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component:
          'Picks any color, with alpha, as a hex string. An agent with no prior context built it from the shipped `@wallarm-org/behaviors` docs and the DS recipes, on a primitive of its own. The area is a 2D slider: Left and Right move saturation, Up and Down brightness, Shift by ten; the hue and alpha sliders are behaviors sliders; the hex field applies on Enter or leaving it and Escape puts the color back, and the swatch shows the color with its alpha over a checkerboard. An agent sees one component, named by the root, and sets it with `setValue`. For a categorical DS color, use `SwatchPicker` instead.',
      },
    },
  },
} satisfies Meta<typeof ColorPicker>;

export default meta;

/** Use to brand the blocking page Wallarm shows to a blocked request; the preview follows the pick. */
export const Basic: StoryFn<typeof meta> = () => {
  const [color, setColor] = useState('#e5484d');
  const handleValueChange = (next: string) => setColor(next);
  return (
    <ColorPicker
      aria-label='Blocking page accent'
      value={color}
      onValueChange={handleValueChange}
      data-testid='color-picker'
    >
      <ColorPickerArea>
        <ColorPickerAreaThumb aria-label='Saturation and brightness' />
      </ColorPickerArea>
      <ColorPickerHueSlider aria-label='Hue' />
      <ColorPickerAlphaSlider aria-label='Opacity' />
      <div className='flex items-center gap-8'>
        <ColorPickerSwatch />
        <ColorPickerHexInput aria-label='Hex' />
      </div>
      <div className='flex flex-col gap-4 rounded-8 border border-border-primary p-12'>
        <ColorPickerSwatch className='h-4 w-full rounded-full border-0' />
        <p className='text-sm font-medium text-text-primary'>Request blocked</p>
        <p className='text-xs text-text-secondary' data-testid='color-picker--picked'>
          Accent {color} · Support ID 7f3a9c2e
        </p>
      </div>
    </ColorPicker>
  );
};

/** A highlight with alpha: incidents on the attack timeline are drawn over the traffic chart. */
export const Translucent: StoryFn<typeof meta> = () => (
  <ColorPicker aria-label='Incident highlight' defaultValue='#f5a52466' data-testid='color-picker'>
    <ColorPickerArea>
      <ColorPickerAreaThumb aria-label='Saturation and brightness' />
    </ColorPickerArea>
    <ColorPickerHueSlider aria-label='Hue' />
    <ColorPickerAlphaSlider aria-label='Opacity' />
    <div className='flex items-center gap-8'>
      <ColorPickerSwatch />
      <ColorPickerHexInput aria-label='Hex' />
    </div>
  </ColorPicker>
);

/** Parts are optional: a host group's chart color takes only a hue and a hex field. */
export const HueAndHexOnly: StoryFn<typeof meta> = () => (
  <ColorPicker aria-label='Host group color' defaultValue='#3b82f6' data-testid='color-picker'>
    <ColorPickerHueSlider aria-label='Hue' />
    <div className='flex items-center gap-8'>
      <ColorPickerSwatch />
      <ColorPickerHexInput aria-label='Hex' />
    </div>
  </ColorPicker>
);

/** Read-only for a role without settings rights: out of the tab order, ignores keys and drags. */
export const Disabled: StoryFn<typeof meta> = () => (
  <ColorPicker
    aria-label='Blocking page accent'
    defaultValue='#e5484d'
    disabled
    data-testid='color-picker'
  >
    <ColorPickerArea>
      <ColorPickerAreaThumb aria-label='Saturation and brightness' />
    </ColorPickerArea>
    <ColorPickerHueSlider aria-label='Hue' />
    <ColorPickerAlphaSlider aria-label='Opacity' />
    <div className='flex items-center gap-8'>
      <ColorPickerSwatch />
      <ColorPickerHexInput aria-label='Hex' />
    </div>
  </ColorPicker>
);

const tooLight = (hex: string) => (parseHex(hex)?.v ?? 0) > 90 && (parseHex(hex)?.s ?? 0) < 20;

/** A controlled value can refuse a change: the rule label color must stay readable on white. */
export const RefusedChange: StoryFn<typeof meta> = () => {
  const [color, setColor] = useState('#2f6fde');
  const [refused, setRefused] = useState(false);
  const handleValueChange = (next: string, details: { cancel: () => void }) => {
    if (tooLight(next)) {
      details.cancel();
      setRefused(true);
      return;
    }
    setRefused(false);
    setColor(next);
  };
  return (
    <ColorPicker
      aria-label='Rule label color'
      value={color}
      onValueChange={handleValueChange}
      data-testid='color-picker'
    >
      <ColorPickerArea>
        <ColorPickerAreaThumb aria-label='Saturation and brightness' />
      </ColorPickerArea>
      <ColorPickerHueSlider aria-label='Hue' />
      <div className='flex items-center gap-8'>
        <ColorPickerSwatch />
        <ColorPickerHexInput aria-label='Hex' />
      </div>
      <p className='text-xs text-text-secondary' data-testid='color-picker--status'>
        {refused ? 'Too light for a label on white; kept ' : 'Label color '}
        {color}
      </p>
    </ColorPicker>
  );
};
