// Ported from UI SDK (vercel-labs/ui, 220c1a0), Apache-2.0; modified.
import type { Meta, StoryFn } from 'storybook-react-rsbuild';

import { ArrowLeft, ArrowRight, MapPin, ZoomIn, ZoomOut } from '../../../../icons';
import { cn } from '../../../../utils/cn';
import { buttonClass, surfaceClass } from './classes';
import {
  SightsMap,
  SightsMapAction,
  SightsMapFrame,
  SightsMapSight,
  SightsMapWorld,
  SightsMapZoom,
  sights,
} from './viewportFit.primitive';

const meta = {
  title: 'Behaviors/Canvas/ViewportFit',
  component: SightsMap,
  parameters: {
    layout: 'centered',
    docs: {
      description: {
        component:
          'UI SDK’s `viewport-fit` example on the behaviors kernel (`createViewport`, behavior as UI SDK 220c1a0). Fit shows every sight whole and centered (16 px padding, never above 100%), the zoom buttons zoom by 1.25 at the center, 100% zooms back at the center, the arrows pan by 80 px. Zoom stays within 25%–200%; with the map focused `+`, `-` and `0` announce “Map at N percent”. Tabbing to a sight pans the least that shows it with 16 px around it. The readout under the map renders only when the rounded zoom changes.',
      },
    },
  },
} satisfies Meta<typeof SightsMap>;

export default meta;

const iconButtonClass = cn(buttonClass, 'w-28 px-0');

const sightClass =
  'absolute box-border inline-flex h-28 w-96 items-center justify-center gap-4 whitespace-nowrap rounded-6 border-0 bg-bg-surface-1 px-8 py-2 text-xs font-medium text-text-primary shadow-sm ring-1 ring-inset ring-border-strong-primary hover:bg-bg-surface-2 focus-visible:bg-bg-surface-2 focus-visible:outline-none';

export const ViewportFit: StoryFn<typeof meta> = () => (
  <SightsMap className='flex w-320 max-w-full flex-col gap-8' data-testid='map'>
    <SightsMapFrame aria-label='Sights' className={cn(surfaceClass, 'overflow-clip')}>
      <SightsMapWorld className='absolute top-0 left-0'>
        {sights.map(sight => (
          <SightsMapSight key={sight.value} value={sight.value} className={sightClass}>
            <MapPin className='size-14' />
            {sight.label}
          </SightsMapSight>
        ))}
      </SightsMapWorld>
    </SightsMapFrame>
    <div data-slot='row' className='flex flex-wrap items-center gap-8'>
      <SightsMapAction value='fit' className={buttonClass}>
        Fit
      </SightsMapAction>
      <SightsMapAction value='out' className={iconButtonClass} aria-label='Zoom out'>
        <ZoomOut className='size-16' />
      </SightsMapAction>
      <SightsMapAction value='in' className={iconButtonClass} aria-label='Zoom in'>
        <ZoomIn className='size-16' />
      </SightsMapAction>
      <SightsMapAction value='reset' className={buttonClass}>
        100%
      </SightsMapAction>
      <SightsMapAction value='left' className={iconButtonClass} aria-label='Pan left'>
        <ArrowLeft className='size-16' />
      </SightsMapAction>
      <SightsMapAction value='right' className={iconButtonClass} aria-label='Pan right'>
        <ArrowRight className='size-16' />
      </SightsMapAction>
      <SightsMapZoom className='ms-auto font-mono text-xs text-text-secondary tabular-nums after:content-[attr(data-zoom)]' />
    </div>
  </SightsMap>
);
