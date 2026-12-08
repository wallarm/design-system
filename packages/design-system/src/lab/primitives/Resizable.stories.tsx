import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import { createResizableController, type ResizableController } from '@wallarm-org/behaviors';
import { ResizableHandle, ResizablePanel, ResizableRoot } from '@wallarm-org/behaviors/react';
import { buttonBaseRecipe, buttonRecipe, cn, resizableHandleRecipe } from '../../recipes';

const meta = {
  title: 'Behaviors/Primitives/Resizable',
  component: ResizableRoot,
} satisfies Meta<typeof ResizableRoot>;

export default meta;

const frame = 'h-240 w-560 rounded-8 border border-border-primary';
const pane = 'flex h-full items-center justify-center p-16 text-sm text-text-secondary';
const button = cn(
  buttonBaseRecipe({ size: 'medium', fullWidth: false }),
  buttonRecipe({ variant: 'outline', color: 'neutral' }),
);

/** Drag the line, or Tab to it and press Right Arrow: Logs grows by 1 % a press, 10 % with Shift, between 20 % and 80 %. */
export const Basic: StoryFn<typeof meta> = () => (
  <div className={frame}>
    <ResizableRoot data-testid='resizable-basic' className='h-full'>
      <ResizablePanel id='logs' defaultSize={40} minSize={20} maxSize={80}>
        <div className={pane}>Logs</div>
      </ResizablePanel>
      <ResizableHandle aria-label='Resize logs' className={resizableHandleRecipe()} />
      <ResizablePanel id='details'>
        <div className={pane}>Details</div>
      </ResizablePanel>
    </ResizableRoot>
  </div>
);

/** Focus the line and press Enter: Filters collapses to nothing and leaves the tab order; Enter again brings it back to its last size. Dragging it under 10 % collapses it too. */
export const Collapsible: StoryFn<typeof meta> = () => (
  <div className={frame}>
    <ResizableRoot data-testid='resizable-collapsible' className='h-full'>
      <ResizablePanel id='filters' defaultSize='200px' minSize='120px' collapsible>
        <div className={pane}>Filters</div>
      </ResizablePanel>
      <ResizableHandle aria-label='Resize filters' className={resizableHandleRecipe()} />
      <ResizablePanel id='results'>
        <div className={pane}>Results</div>
      </ResizablePanel>
    </ResizableRoot>
  </div>
);

/** A vertical group inside a horizontal one: Editor and Terminal stack, and Up and Down Arrow move the line between them. */
export const Nested: StoryFn<typeof meta> = () => (
  <div className={frame}>
    <ResizableRoot data-testid='resizable-nested' className='h-full'>
      <ResizablePanel id='files' defaultSize={30}>
        <div className={pane}>Files</div>
      </ResizablePanel>
      <ResizableHandle aria-label='Resize files' className={resizableHandleRecipe()} />
      <ResizablePanel id='work'>
        <ResizableRoot orientation='vertical' className='h-full'>
          <ResizablePanel id='editor' defaultSize={60}>
            <div className={pane}>Editor</div>
          </ResizablePanel>
          <ResizableHandle
            aria-label='Resize terminal'
            className={resizableHandleRecipe({ orientation: 'vertical' })}
          />
          <ResizablePanel id='terminal'>
            <div className={pane}>Terminal</div>
          </ResizablePanel>
        </ResizableRoot>
      </ResizablePanel>
    </ResizableRoot>
  </div>
);

const controller: ResizableController = createResizableController();
const collapseSidebar = () => controller.collapse('sidebar');
const expandSidebar = () => controller.expand('sidebar');
const resetLayout = () => controller.setLayout([25, 75]);

/** Press Collapse: the sidebar closes from outside the group; Expand brings back its size; Reset sets 25 / 75. */
export const Controller: StoryFn<typeof meta> = () => (
  <div className='flex flex-col gap-12'>
    <div className='flex gap-8'>
      <button type='button' className={button} onClick={collapseSidebar}>
        Collapse
      </button>
      <button type='button' className={button} onClick={expandSidebar}>
        Expand
      </button>
      <button type='button' className={button} onClick={resetLayout}>
        Reset
      </button>
    </div>
    <div className={frame}>
      <ResizableRoot data-testid='resizable-controller' controller={controller} className='h-full'>
        <ResizablePanel id='sidebar' defaultSize={25} minSize={15} collapsible>
          <div className={pane}>Sidebar</div>
        </ResizablePanel>
        <ResizableHandle aria-label='Resize sidebar' className={resizableHandleRecipe()} />
        <ResizablePanel id='main'>
          <div className={pane}>Main</div>
        </ResizablePanel>
      </ResizableRoot>
    </div>
  </div>
);

/** Move the line, then reload the page: the layout comes back from `localStorage`, saved under `autoSaveId`. */
export const Saved: StoryFn<typeof meta> = () => (
  <div className={frame}>
    <ResizableRoot
      data-testid='resizable-saved'
      autoSaveId='lab-resizable-story'
      className='h-full'
    >
      <ResizablePanel id='list' defaultSize={35}>
        <div className={pane}>List</div>
      </ResizablePanel>
      <ResizableHandle aria-label='Resize list' className={resizableHandleRecipe()} />
      <ResizablePanel id='preview'>
        <div className={pane}>Preview</div>
      </ResizablePanel>
    </ResizableRoot>
  </div>
);
