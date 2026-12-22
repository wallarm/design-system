import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import { VStack } from '../../../components/Stack';
import * as DS from '../../../index';
import { Tooltip, TooltipContent, TooltipTrigger } from '../Tooltip';
import { ResizableHandle, ResizablePanel, ResizablePanelGroup } from './index';

const DESCRIPTION = [
  'The lab Resizable (on the behaviors `resizable` primitive) above, the DS `Resizable` story (react-resizable-panels) below.',
  'Same API, classes and keys: arrows step 5 %, with or without Shift, Home and End go to the bounds, Enter collapses and expands a collapsible panel, a double-click resets a panel to its `defaultSize`, F6 and Shift+F6 move between handles, and the brand bar shows while a handle is hovered or dragged (`data-separator`).',
  'Different on purpose (MIGRATION.md): `autoSaveId` saves the layout (rrp v4 never did), `aria-valuenow` is rounded, a panel’s DOM id comes from the group, handles of nested groups that meet drag together, and the group no longer reports its first layout through `onLayoutChange` / `onLayoutChanged`.',
].join(' ');

const meta = {
  title: 'Behaviors/Components/Resizable',
  component: ResizablePanelGroup,
  subcomponents: { ResizablePanel, ResizableHandle },
  parameters: {
    layout: 'centered',
    docs: { description: { component: DESCRIPTION } },
  },
} satisfies Meta<typeof ResizablePanelGroup>;

export default meta;

const label = 'text-xs text-text-secondary mb-8';

/** Two panels side by side with a resizable divider. */
export const Horizontal: StoryFn<typeof meta> = () => (
  <DS.VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <div className='h-[320px] w-[600px] rounded-8 border border-border-primary'>
        <ResizablePanelGroup orientation='horizontal'>
          <ResizablePanel id='left' defaultSize={'50%'}>
            <div className='flex h-full items-center justify-center p-24'>
              <span className='text-text-secondary'>Panel A</span>
            </div>
          </ResizablePanel>
          <ResizableHandle />
          <ResizablePanel id='right' defaultSize={'50%'}>
            <div className='flex h-full items-center justify-center p-24'>
              <span className='text-text-secondary'>Panel B</span>
            </div>
          </ResizablePanel>
        </ResizablePanelGroup>
      </div>
    </div>
    {/* DS: Horizontal (from components/Resizable/Resizable.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <div className='h-[320px] w-[600px] rounded-8 border border-border-primary'>
        <DS.ResizablePanelGroup orientation='horizontal'>
          <DS.ResizablePanel id='left' defaultSize='50%'>
            <div className='flex h-full items-center justify-center p-24'>
              <span className='text-text-secondary'>Panel A</span>
            </div>
          </DS.ResizablePanel>
          <DS.ResizableHandle />
          <DS.ResizablePanel id='right' defaultSize='50%'>
            <div className='flex h-full items-center justify-center p-24'>
              <span className='text-text-secondary'>Panel B</span>
            </div>
          </DS.ResizablePanel>
        </DS.ResizablePanelGroup>
      </div>
    </div>
  </DS.VStack>
);

/** Two panels stacked vertically. */
export const Vertical: StoryFn<typeof meta> = () => (
  <DS.VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <div className='w-[400px] h-[400px] rounded-8 border border-border-primary'>
        <ResizablePanelGroup orientation='vertical'>
          <ResizablePanel id='top' defaultSize={'50%'}>
            <div className='flex h-full items-center justify-center p-24'>
              <span className='text-text-secondary'>Top</span>
            </div>
          </ResizablePanel>
          <ResizableHandle />
          <ResizablePanel id='bottom' defaultSize={'50%'}>
            <div className='flex h-full items-center justify-center p-24'>
              <span className='text-text-secondary'>Bottom</span>
            </div>
          </ResizablePanel>
        </ResizablePanelGroup>
      </div>
    </div>
    {/* DS: Vertical (from components/Resizable/Resizable.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <div className='h-[400px] w-[400px] rounded-8 border border-border-primary'>
        <DS.ResizablePanelGroup orientation='vertical'>
          <DS.ResizablePanel id='top' defaultSize='50%'>
            <div className='flex h-full items-center justify-center p-24'>
              <span className='text-text-secondary'>Top</span>
            </div>
          </DS.ResizablePanel>
          <DS.ResizableHandle />
          <DS.ResizablePanel id='bottom' defaultSize='50%'>
            <div className='flex h-full items-center justify-center p-24'>
              <span className='text-text-secondary'>Bottom</span>
            </div>
          </DS.ResizablePanel>
        </DS.ResizablePanelGroup>
      </div>
    </div>
  </DS.VStack>
);

/** Three panels with two resize handles; F6 moves between them. */
export const ThreePanels: StoryFn<typeof meta> = () => (
  <DS.VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <div className='h-[320px] w-[800px] rounded-8 border border-border-primary'>
        <ResizablePanelGroup orientation='horizontal'>
          <ResizablePanel id='left' defaultSize={'25%'}>
            <div className='flex h-full items-center justify-center p-24'>
              <span className='text-text-secondary'>Sidebar</span>
            </div>
          </ResizablePanel>
          <ResizableHandle />
          <ResizablePanel id='center' defaultSize={'50%'}>
            <div className='flex h-full items-center justify-center p-24'>
              <span className='text-text-secondary'>Content</span>
            </div>
          </ResizablePanel>
          <ResizableHandle />
          <ResizablePanel id='right' defaultSize={'25%'}>
            <div className='flex h-full items-center justify-center p-24'>
              <span className='text-text-secondary'>Inspector</span>
            </div>
          </ResizablePanel>
        </ResizablePanelGroup>
      </div>
    </div>
    {/* DS: ThreePanels (from components/Resizable/Resizable.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <div className='h-[320px] w-[800px] rounded-8 border border-border-primary'>
        <DS.ResizablePanelGroup orientation='horizontal'>
          <DS.ResizablePanel id='left' defaultSize='25%'>
            <div className='flex h-full items-center justify-center p-24'>
              <span className='text-text-secondary'>Sidebar</span>
            </div>
          </DS.ResizablePanel>
          <DS.ResizableHandle />
          <DS.ResizablePanel id='center' defaultSize='50%'>
            <div className='flex h-full items-center justify-center p-24'>
              <span className='text-text-secondary'>Content</span>
            </div>
          </DS.ResizablePanel>
          <DS.ResizableHandle />
          <DS.ResizablePanel id='right' defaultSize='25%'>
            <div className='flex h-full items-center justify-center p-24'>
              <span className='text-text-secondary'>Inspector</span>
            </div>
          </DS.ResizablePanel>
        </DS.ResizablePanelGroup>
      </div>
    </div>
  </DS.VStack>
);

/** A panel that collapses past its minimum, with Enter, or by dragging. Double-click the handle to reset it. */
export const Collapsible: StoryFn<typeof meta> = () => (
  <DS.VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <div className='h-[320px] w-[600px] rounded-8 border border-border-primary'>
        <ResizablePanelGroup orientation='horizontal'>
          <ResizablePanel
            id='sidebar'
            defaultSize={'30%'}
            collapsible
            minSize='15%'
            collapsedSize='0%'
          >
            <div className='flex h-full items-center justify-center p-24'>
              <span className='text-text-secondary'>Collapsible</span>
            </div>
          </ResizablePanel>
          <ResizableHandle />
          <ResizablePanel id='content' defaultSize={'70%'}>
            <div className='flex h-full items-center justify-center p-24'>
              <span className='text-text-secondary'>Content</span>
            </div>
          </ResizablePanel>
        </ResizablePanelGroup>
      </div>
    </div>
    {/* DS: Collapsible (from components/Resizable/Resizable.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <div className='h-[320px] w-[600px] rounded-8 border border-border-primary'>
        <DS.ResizablePanelGroup orientation='horizontal'>
          <DS.ResizablePanel
            id='sidebar'
            defaultSize='30%'
            collapsible
            minSize='15%'
            collapsedSize='0%'
          >
            <div className='flex h-full items-center justify-center p-24'>
              <span className='text-text-secondary'>Collapsible</span>
            </div>
          </DS.ResizablePanel>
          <DS.ResizableHandle />
          <DS.ResizablePanel id='content' defaultSize='70%'>
            <div className='flex h-full items-center justify-center p-24'>
              <span className='text-text-secondary'>Content</span>
            </div>
          </DS.ResizablePanel>
        </DS.ResizablePanelGroup>
      </div>
    </div>
  </DS.VStack>
);

/** Panels with minimum and maximum sizes: Home and End stop at them. */
export const WithConstraints: StoryFn<typeof meta> = () => (
  <DS.VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <div className='h-[320px] w-[600px] rounded-8 border border-border-primary'>
        <ResizablePanelGroup orientation='horizontal'>
          <ResizablePanel id='constrained' defaultSize={'40%'} minSize='20%' maxSize='60%'>
            <div className='flex h-full items-center justify-center p-24'>
              <span className='text-text-secondary'>Min 20% / Max 60%</span>
            </div>
          </ResizablePanel>
          <ResizableHandle />
          <ResizablePanel id='flexible' defaultSize={'60%'}>
            <div className='flex h-full items-center justify-center p-24'>
              <span className='text-text-secondary'>Flexible</span>
            </div>
          </ResizablePanel>
        </ResizablePanelGroup>
      </div>
    </div>
    {/* DS: WithConstraints (from components/Resizable/Resizable.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <div className='h-[320px] w-[600px] rounded-8 border border-border-primary'>
        <DS.ResizablePanelGroup orientation='horizontal'>
          <DS.ResizablePanel id='constrained' defaultSize='40%' minSize='20%' maxSize='60%'>
            <div className='flex h-full items-center justify-center p-24'>
              <span className='text-text-secondary'>Min 20% / Max 60%</span>
            </div>
          </DS.ResizablePanel>
          <DS.ResizableHandle />
          <DS.ResizablePanel id='flexible' defaultSize='60%'>
            <div className='flex h-full items-center justify-center p-24'>
              <span className='text-text-secondary'>Flexible</span>
            </div>
          </DS.ResizablePanel>
        </DS.ResizablePanelGroup>
      </div>
    </div>
  </DS.VStack>
);

/** A vertical group nested inside a panel of a horizontal one. */
export const Nested: StoryFn<typeof meta> = () => (
  <DS.VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <div className='h-[400px] w-[700px] rounded-8 border border-border-primary'>
        <ResizablePanelGroup orientation='horizontal'>
          <ResizablePanel id='left' defaultSize={'40%'}>
            <div className='flex h-full items-center justify-center p-24'>
              <span className='text-text-secondary'>Sidebar</span>
            </div>
          </ResizablePanel>
          <ResizableHandle />
          <ResizablePanel id='right' defaultSize={'60%'}>
            <ResizablePanelGroup orientation='vertical'>
              <ResizablePanel id='top' defaultSize={'60%'}>
                <div className='flex h-full items-center justify-center p-24'>
                  <span className='text-text-secondary'>Editor</span>
                </div>
              </ResizablePanel>
              <ResizableHandle />
              <ResizablePanel id='bottom' defaultSize={'40%'}>
                <div className='flex h-full items-center justify-center p-24'>
                  <span className='text-text-secondary'>Terminal</span>
                </div>
              </ResizablePanel>
            </ResizablePanelGroup>
          </ResizablePanel>
        </ResizablePanelGroup>
      </div>
    </div>
    {/* DS: Nested (from components/Resizable/Resizable.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <div className='h-[400px] w-[700px] rounded-8 border border-border-primary'>
        <DS.ResizablePanelGroup orientation='horizontal'>
          <DS.ResizablePanel id='left' defaultSize='40%'>
            <div className='flex h-full items-center justify-center p-24'>
              <span className='text-text-secondary'>Sidebar</span>
            </div>
          </DS.ResizablePanel>
          <DS.ResizableHandle />
          <DS.ResizablePanel id='right' defaultSize='60%'>
            <DS.ResizablePanelGroup orientation='vertical'>
              <DS.ResizablePanel id='top' defaultSize='60%'>
                <div className='flex h-full items-center justify-center p-24'>
                  <span className='text-text-secondary'>Editor</span>
                </div>
              </DS.ResizablePanel>
              <DS.ResizableHandle />
              <DS.ResizablePanel id='bottom' defaultSize='40%'>
                <div className='flex h-full items-center justify-center p-24'>
                  <span className='text-text-secondary'>Terminal</span>
                </div>
              </DS.ResizablePanel>
            </DS.ResizablePanelGroup>
          </DS.ResizablePanel>
        </DS.ResizablePanelGroup>
      </div>
    </div>
  </DS.VStack>
);

/** A "Drag to resize" tooltip on the handle, through the lab Tooltip's `asChild` trigger. */
export const WithTooltip: StoryFn<typeof meta> = () => (
  <DS.VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <div className='h-[320px] w-[600px] rounded-8 border border-border-primary'>
        <ResizablePanelGroup orientation='horizontal'>
          <ResizablePanel id='left' defaultSize={'50%'}>
            <div className='flex h-full items-center justify-center p-24'>
              <span className='text-text-secondary'>Panel A</span>
            </div>
          </ResizablePanel>
          <Tooltip positioning={{ placement: 'right' }}>
            <TooltipTrigger asChild>
              <ResizableHandle />
            </TooltipTrigger>
            <TooltipContent>Drag to resize</TooltipContent>
          </Tooltip>
          <ResizablePanel id='right' defaultSize={'50%'}>
            <div className='flex h-full items-center justify-center p-24'>
              <span className='text-text-secondary'>Panel B</span>
            </div>
          </ResizablePanel>
        </ResizablePanelGroup>
      </div>
    </div>
    {/* DS: WithTooltip (from components/Resizable/Resizable.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <div className='h-[320px] w-[600px] rounded-8 border border-border-primary'>
        <DS.ResizablePanelGroup orientation='horizontal'>
          <DS.ResizablePanel id='left' defaultSize='50%'>
            <div className='flex h-full items-center justify-center p-24'>
              <span className='text-text-secondary'>Panel A</span>
            </div>
          </DS.ResizablePanel>
          <DS.Tooltip positioning={{ placement: 'right' }}>
            <DS.TooltipTrigger asChild>
              <DS.ResizableHandle />
            </DS.TooltipTrigger>
            <DS.TooltipContent>Drag to resize</DS.TooltipContent>
          </DS.Tooltip>
          <DS.ResizablePanel id='right' defaultSize='50%'>
            <div className='flex h-full items-center justify-center p-24'>
              <span className='text-text-secondary'>Panel B</span>
            </div>
          </DS.ResizablePanel>
        </DS.ResizablePanelGroup>
      </div>
    </div>
  </DS.VStack>
);
