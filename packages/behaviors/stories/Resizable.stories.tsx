import { useState } from 'react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import {
  type ChangeDetails,
  createResizableController,
  type ResizableController,
} from '@wallarm-org/behaviors';
import { ResizableHandle, ResizablePanel, ResizableRoot } from '@wallarm-org/behaviors/react';

const meta = {
  title: 'Behaviors/Primitives/Resizable',
  component: ResizableRoot,
} satisfies Meta<typeof ResizableRoot>;

export default meta;

/** Drag the line, or Tab to it and press Right Arrow: Logs grows by 1 % a press, 10 % with Shift, between 20 % and 80 %. */
export const Basic: StoryFn<typeof meta> = () => (
  <ResizableRoot data-testid='resizable-basic'>
    <ResizablePanel id='logs' defaultSize={40} minSize={20} maxSize={80}>
      <div>Logs</div>
    </ResizablePanel>
    <ResizableHandle aria-label='Resize logs' />
    <ResizablePanel id='details'>
      <div>Details</div>
    </ResizablePanel>
  </ResizableRoot>
);

/** Focus the line and press Enter: Filters collapses to nothing and leaves the tab order; Enter again brings it back to its last size. Dragging it under 60 px collapses it too, and so does a double-click on the line. */
export const Collapsible: StoryFn<typeof meta> = () => (
  <ResizableRoot data-testid='resizable-collapsible'>
    <ResizablePanel id='filters' defaultSize='200px' minSize='120px' collapsible>
      <div>Filters</div>
    </ResizablePanel>
    <ResizableHandle aria-label='Resize filters' />
    <ResizablePanel id='results'>
      <div>Results</div>
    </ResizablePanel>
  </ResizableRoot>
);

/** A vertical group inside a horizontal one: Editor and Terminal stack, and Up and Down Arrow move the line between them. */
export const Nested: StoryFn<typeof meta> = () => (
  <ResizableRoot data-testid='resizable-nested'>
    <ResizablePanel id='files' defaultSize={30}>
      <div>Files</div>
    </ResizablePanel>
    <ResizableHandle aria-label='Resize files' />
    <ResizablePanel id='work'>
      <ResizableRoot orientation='vertical'>
        <ResizablePanel id='editor' defaultSize={60}>
          <div>Editor</div>
        </ResizablePanel>
        <ResizableHandle aria-label='Resize editor' />
        <ResizablePanel id='terminal'>
          <div>Terminal</div>
        </ResizablePanel>
      </ResizableRoot>
    </ResizablePanel>
  </ResizableRoot>
);

const controller: ResizableController = createResizableController();
const collapseSidebar = () => controller.collapse('sidebar');
const expandSidebar = () => controller.expand('sidebar');
const resetLayout = () => controller.setLayout([25, 75]);

/** Press Collapse: the sidebar closes from outside the group; Expand brings back its size; Reset sets 25 / 75. */
export const Controller: StoryFn<typeof meta> = () => (
  <>
    <div>
      <button type='button' onClick={collapseSidebar}>
        Collapse
      </button>
      <button type='button' onClick={expandSidebar}>
        Expand
      </button>
      <button type='button' onClick={resetLayout}>
        Reset
      </button>
    </div>
    <ResizableRoot data-testid='resizable-controller' controller={controller}>
      <ResizablePanel id='sidebar' defaultSize={25} minSize={15} collapsible>
        <div>Sidebar</div>
      </ResizablePanel>
      <ResizableHandle aria-label='Resize sidebar' />
      <ResizablePanel id='main'>
        <div>Main</div>
      </ResizablePanel>
    </ResizableRoot>
  </>
);

const round = (layout: number[]) => layout.map(size => Math.round(size)).join(' / ');

/** The page owns `layout`. Drag the line: the first line under it follows every frame (`onLayoutChange`), the second only once you let go (`onLayoutCommit`). Check Locked: `details.cancel()` keeps the layout as it is. */
export const Controlled: StoryFn<typeof meta> = () => {
  const [layout, setLayout] = useState([50, 50]);
  const [committed, setCommitted] = useState([50, 50]);
  const [locked, setLocked] = useState(false);

  const handleLayoutChange = (next: number[], details: ChangeDetails) => {
    if (locked) details.cancel();
    else setLayout(next);
  };
  const handleLockedChange = () => setLocked(current => !current);

  return (
    <>
      <label>
        <input type='checkbox' checked={locked} onChange={handleLockedChange} />
        Locked (cancel every change)
      </label>
      <ResizableRoot
        data-testid='resizable-controlled'
        layout={layout}
        onLayoutChange={handleLayoutChange}
        onLayoutCommit={setCommitted}
      >
        <ResizablePanel id='list'>
          <div>List</div>
        </ResizablePanel>
        <ResizableHandle aria-label='Resize list' />
        <ResizablePanel id='preview'>
          <div>Preview</div>
        </ResizablePanel>
      </ResizableRoot>
      <p data-testid='resizable-layout'>Layout: {round(layout)}</p>
      <p data-testid='resizable-committed'>Committed: {round(committed)}</p>
    </>
  );
};

/** `disabled`: the line takes no drag and no keys, and leaves the tab order. */
export const Disabled: StoryFn<typeof meta> = () => (
  <ResizableRoot data-testid='resizable-disabled' disabled defaultLayout={[30, 70]}>
    <ResizablePanel id='list'>
      <div>List</div>
    </ResizablePanel>
    <ResizableHandle aria-label='Resize list' />
    <ResizablePanel id='preview'>
      <div>Preview</div>
    </ResizablePanel>
  </ResizableRoot>
);

/** `step={5}` and `largeStep={25}`: focus the line and press Right Arrow, and it moves 5 %; with Shift, 25 %. Drag it, then double-click it: `doubleClick='reset'` puts Logs back to its `defaultSize`, 40 %. */
export const Steps: StoryFn<typeof meta> = () => (
  <ResizableRoot data-testid='resizable-steps' step={5} largeStep={25} doubleClick='reset'>
    <ResizablePanel id='logs' defaultSize={40}>
      <div>Logs</div>
    </ResizablePanel>
    <ResizableHandle aria-label='Resize logs' />
    <ResizablePanel id='details'>
      <div>Details</div>
    </ResizablePanel>
  </ResizableRoot>
);

/** Move the line, then reload the page: the layout comes back from `localStorage`, saved under `autoSaveId`. */
export const Saved: StoryFn<typeof meta> = () => (
  <ResizableRoot data-testid='resizable-saved' autoSaveId='behaviors-resizable-story'>
    <ResizablePanel id='list' defaultSize={35}>
      <div>List</div>
    </ResizablePanel>
    <ResizableHandle aria-label='Resize list' />
    <ResizablePanel id='preview'>
      <div>Preview</div>
    </ResizablePanel>
  </ResizableRoot>
);

/** `storage={sessionStorage}`: move the line and reload, and the layout comes back; close the tab, and it's gone. Any `getItem` and `setItem` store works, like cookies a server reads. */
export const SessionStorage: StoryFn<typeof meta> = () => (
  <ResizableRoot
    data-testid='resizable-session'
    autoSaveId='behaviors-resizable-session'
    storage={sessionStorage}
  >
    <ResizablePanel id='list' defaultSize={35}>
      <div>List</div>
    </ResizablePanel>
    <ResizableHandle aria-label='Resize list' />
    <ResizablePanel id='preview'>
      <div>Preview</div>
    </ResizablePanel>
  </ResizableRoot>
);
