// Ported from UI SDK (vercel-labs/ui, 220c1a0), Apache-2.0; modified.
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import { Lock } from '../../../icons';
import { buttonClass } from './classes';
import {
  Desktop,
  DesktopAction,
  DesktopCorner,
  DesktopHint,
  DesktopScreen,
  DesktopWindow,
  titles,
} from './resizeWindows.primitive';

const meta = {
  title: 'Behaviors Lab/Canvas/ResizeWindows',
  component: Desktop,
  parameters: {
    layout: 'centered',
    docs: {
      description: {
        component:
          'UI SDK’s `resize-windows` example on the behaviors kernel (`createResize` with `scale`, `disabled`, `label` and `message`, behavior as UI SDK 220c1a0). The screen is drawn at 75%, and a window still follows the pointer exactly: screen deltas are divided by the scale. Drag a window to move it, or its corner to resize it, at least 100 × 60 and inside the screen; the locked Notes window does neither. Maximize calls `resizeTo`, Grow `resizeBy` by 40. Mail’s title shows its size as it changes, and screen readers hear “Mail moved.” or “Mail is 360 by 220.”. Parity skips the rects of the button row and of the size readout, whose widths follow the font; the readout’s text, the screen and the windows are compared.',
      },
    },
  },
} satisfies Meta<typeof Desktop>;

export default meta;

export const ResizeWindows: StoryFn<typeof meta> = () => (
  <Desktop className='flex flex-col gap-24' data-testid='desktop'>
    <div data-slot='controls' className='flex justify-center gap-8'>
      <DesktopAction value='maximize' className={buttonClass}>
        Maximize
      </DesktopAction>
      <DesktopAction value='grow' className={buttonClass}>
        Grow
      </DesktopAction>
    </div>
    <div
      data-slot='resize-stage'
      className='relative box-border h-165 w-270 overflow-hidden rounded-10 bg-bg-surface-1 bg-[radial-gradient(var(--color-border-primary-light)_1px,transparent_1px)] bg-size-[16px_16px] shadow-sm'
    >
      <DesktopScreen className='relative h-220 w-360 origin-top-left'>
        {Object.entries(titles).map(([key, title]) => (
          <DesktopWindow
            key={key}
            value={key}
            className='group box-border cursor-move touch-none overflow-hidden rounded-8 bg-bg-surface-1 text-sm text-text-primary shadow-sm data-resizing:z-1 data-resizing:shadow-md aria-disabled:cursor-default aria-disabled:text-text-disable-primary aria-disabled:shadow-none aria-disabled:ring-1 aria-disabled:ring-inset aria-disabled:ring-border-primary-light'
          >
            <div
              data-slot='resize-titlebar'
              className='flex items-center justify-between gap-8 border-b border-border-primary-light bg-bg-surface-2 px-12 py-4 font-medium group-aria-disabled:bg-bg-surface-1'
            >
              {title}
              {key === 'mail' ? (
                <DesktopHint className='font-normal tabular-nums' />
              ) : (
                <Lock aria-hidden='true' size='sm' />
              )}
            </div>
            <DesktopCorner
              box={key}
              className='absolute right-3 bottom-3 size-12 cursor-nwse-resize bg-[linear-gradient(135deg,transparent_50%,var(--color-border-primary)_50%)] before:absolute before:-inset-12 before:content-[""] group-aria-disabled:bg-[linear-gradient(135deg,transparent_50%,var(--color-border-primary-light)_50%)]'
            />
          </DesktopWindow>
        ))}
      </DesktopScreen>
    </div>
  </Desktop>
);
