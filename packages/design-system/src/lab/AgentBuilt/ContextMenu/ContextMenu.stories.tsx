import { useState } from 'react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import {
  ContextMenu,
  ContextMenuArea,
  ContextMenuCheckboxItem,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuSeparator,
  ContextMenuSub,
  ContextMenuSubTrigger,
} from './index';

const meta = {
  title: 'Behaviors/Lab/Agent-built/ContextMenu',
  component: ContextMenu,
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component:
          'A menu opened at the pointer by a right click or long press, or from the keyboard with Shift+F10 or the menu key. An agent with no prior context built it from the shipped `@wallarm-org/behaviors` docs and the DS recipes, on the shipped menu primitive. `ContextMenu` holds the state and renders no element; `ContextMenuArea` is the focusable region it opens on, and closing gives focus back to it.',
      },
    },
  },
} satisfies Meta<typeof ContextMenu>;

export default meta;

/** Use for actions on the thing under the pointer, such as a row in a log. */
export const Basic: StoryFn<typeof meta> = () => {
  const [last, setLast] = useState('none');
  const [wrap, setWrap] = useState(false);
  const handleCopy = () => setLast('Copy');
  const handleBlock = () => setLast('Block IP');
  const handleCsv = () => setLast('Export as CSV');
  const handleJson = () => setLast('Export as JSON');
  const handleWrap = (checked: boolean) => setWrap(checked);
  return (
    <div className='flex flex-col gap-12'>
      <ContextMenu data-testid='context-menu'>
        <ContextMenuArea
          aria-label='Request log'
          className='flex h-160 w-360 items-center justify-center border border-dashed border-border-primary text-sm text-text-secondary'
        >
          Right click a request, or focus here and press Shift+F10
        </ContextMenuArea>
        <ContextMenuContent>
          <ContextMenuItem value='copy' onSelect={handleCopy}>
            Copy
          </ContextMenuItem>
          <ContextMenuItem value='block' onSelect={handleBlock}>
            Block IP
          </ContextMenuItem>
          <ContextMenuCheckboxItem value='wrap' checked={wrap} onCheckedChange={handleWrap}>
            Wrap lines
          </ContextMenuCheckboxItem>
          <ContextMenuSeparator />
          <ContextMenuSub value='export'>
            <ContextMenuSubTrigger>Export</ContextMenuSubTrigger>
            <ContextMenuContent>
              <ContextMenuItem value='csv' onSelect={handleCsv}>
                As CSV
              </ContextMenuItem>
              <ContextMenuItem value='json' onSelect={handleJson}>
                As JSON
              </ContextMenuItem>
            </ContextMenuContent>
          </ContextMenuSub>
        </ContextMenuContent>
      </ContextMenu>
      <p className='text-sm text-text-secondary' data-testid='context-menu--last'>
        Last action: {last} · Wrap lines: {String(wrap)}
      </p>
    </div>
  );
};

/** A disabled item stays in the menu, but the highlight skips it and it can't be picked. */
export const DisabledItem: StoryFn<typeof meta> = () => (
  <ContextMenu data-testid='context-menu'>
    <ContextMenuArea
      aria-label='Rule'
      className='flex h-120 w-320 items-center justify-center border border-dashed border-border-primary text-sm text-text-secondary'
    >
      Right click the rule
    </ContextMenuArea>
    <ContextMenuContent>
      <ContextMenuItem value='edit'>Edit</ContextMenuItem>
      <ContextMenuItem value='delete' disabled>
        Delete
      </ContextMenuItem>
    </ContextMenuContent>
  </ContextMenu>
);
