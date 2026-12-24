import { useState } from 'react';

import { type TreeItemData, visibleTreeRows } from '@wallarm-org/behaviors';
import {
  TreeCheckbox,
  TreeGroup,
  TreeItem,
  TreeRoot,
  TreeRow,
  TreeToggle,
} from '@wallarm-org/behaviors/react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';

import { Check, FileText, Folder, LoaderCircle, Minus, SquareMinus, SquarePlus } from './icons';

const meta = {
  title: 'Behaviors/Primitives/Tree',
  component: TreeRoot,
} satisfies Meta<typeof TreeRoot>;

export default meta;

/** Click src, or focus it and press Enter: it closes. Right Arrow opens it and Left Arrow closes it. Tab moves between the branches only; utils is disabled and skipped. */
export const ExpandCollapse: StoryFn<typeof meta> = () => (
  <TreeRoot data-testid='tree-view' aria-label='Files' defaultExpanded={['src']}>
    <TreeItem value='src' branch>
      <TreeRow>
        <TreeToggle aria-label='Toggle src'>
          <SquarePlus />
          <SquareMinus />
        </TreeToggle>
        <Folder />
        src
      </TreeRow>
      <TreeGroup>
        <TreeItem value='components' branch>
          <TreeRow>
            <TreeToggle aria-label='Toggle components'>
              <SquarePlus />
              <SquareMinus />
            </TreeToggle>
            <Folder />
            components
          </TreeRow>
          <TreeGroup>
            <TreeItem value='button'>
              <TreeRow>
                <span aria-hidden='true' />
                <FileText />
                Button.tsx
              </TreeRow>
            </TreeItem>
          </TreeGroup>
        </TreeItem>
        <TreeItem value='index'>
          <TreeRow>
            <span aria-hidden='true' />
            <FileText />
            index.ts
          </TreeRow>
        </TreeItem>
      </TreeGroup>
    </TreeItem>
    <TreeItem value='utils' branch disabled>
      <TreeRow>
        <TreeToggle aria-label='Toggle utils'>
          <SquarePlus />
          <SquareMinus />
        </TreeToggle>
        <Folder />
        utils (disabled)
      </TreeRow>
      <TreeGroup>
        <TreeItem value='cn'>
          <TreeRow>
            <span aria-hidden='true' />
            <FileText />
            cn.ts
          </TreeRow>
        </TreeItem>
      </TreeGroup>
    </TreeItem>
    <TreeItem value='readme'>
      <TreeRow>
        <span aria-hidden='true' />
        <FileText />
        README.md
      </TreeRow>
    </TreeItem>
  </TreeRoot>
);

const FRUIT = ['Apple', 'Apricot', 'Banana', 'Blueberry', 'Cherry'];

/** Click Input.tsx: it is selected and the line below reads `value: input`. Click it again to clear it. Every row is a tab stop, and Enter or Space selects the focused one. The toggle opens and closes src without selecting it. */
export const SingleSelect: StoryFn<typeof meta> = () => {
  const [value, setValue] = useState<string | null>('button');

  return (
    <>
      <TreeRoot
        data-testid='tree-view'
        aria-label='Files'
        selectable
        value={value}
        onValueChange={setValue}
        defaultExpanded={['src']}
      >
        <TreeItem value='src' branch>
          <TreeRow>
            <TreeToggle aria-label='Toggle src'>
              <SquarePlus />
              <SquareMinus />
            </TreeToggle>
            <Folder />
            src
          </TreeRow>
          <TreeGroup>
            <TreeItem value='button'>
              <TreeRow>
                <span aria-hidden='true' />
                <FileText />
                Button.tsx
              </TreeRow>
            </TreeItem>
            <TreeItem value='input'>
              <TreeRow>
                <span aria-hidden='true' />
                <FileText />
                Input.tsx
              </TreeRow>
            </TreeItem>
          </TreeGroup>
        </TreeItem>
        <TreeItem value='readme'>
          <TreeRow>
            <span aria-hidden='true' />
            <FileText />
            README.md
          </TreeRow>
        </TreeItem>
      </TreeRoot>
      <output data-testid='tree-view-value'>value: {String(value)}</output>
    </>
  );
};

/** Apple starts selected. Click Banana and Cherry: each joins the selection. Click a selected row again to drop it. */
export const MultiSelect: StoryFn<typeof meta> = () => (
  <TreeRoot
    data-testid='tree-view'
    aria-label='Food'
    selectable
    multiple
    defaultValue={['apple']}
    defaultExpanded={['fruit']}
  >
    <TreeItem value='fruit' branch>
      <TreeRow>
        <TreeToggle aria-label='Toggle Fruit'>
          <SquarePlus />
          <SquareMinus />
        </TreeToggle>
        Fruit
      </TreeRow>
      <TreeGroup>
        {FRUIT.map(name => (
          <TreeItem key={name} value={name.toLowerCase()}>
            <TreeRow>
              <span aria-hidden='true' />
              {name}
            </TreeRow>
          </TreeItem>
        ))}
      </TreeGroup>
    </TreeItem>
    <TreeItem value='vegetables'>
      <TreeRow>
        <span aria-hidden='true' />
        Vegetables
      </TreeRow>
    </TreeItem>
  </TreeRoot>
);

/** Check Banana: Fruit shows a dash, because only some of it is checked. Check Fruit: every enabled fruit checks, but Cherry is disabled and stays unchecked, so the dash stays. Check Fruit again to clear them. Tab moves from the Fruit row through the checkboxes, and Space checks the focused one. */
export const TriStateChecks: StoryFn<typeof meta> = () => {
  const [checked, setChecked] = useState<string[]>(['apple']);

  return (
    <>
      <TreeRoot
        data-testid='tree-view'
        aria-label='Food'
        checked={checked}
        onCheckedChange={setChecked}
        defaultExpanded={['fruit']}
      >
        <TreeItem value='fruit' branch>
          <TreeRow>
            <TreeToggle aria-label='Toggle Fruit'>
              <SquarePlus />
              <SquareMinus />
            </TreeToggle>
            <TreeCheckbox aria-label='Check Fruit'>
              <Check />
              <Minus />
            </TreeCheckbox>
            Fruit
          </TreeRow>
          <TreeGroup>
            {FRUIT.map(name => (
              <TreeItem key={name} value={name.toLowerCase()} disabled={name === 'Cherry'}>
                <TreeRow>
                  <span aria-hidden='true' />
                  <TreeCheckbox aria-label={`Check ${name}`}>
                    <Check />
                    <Minus />
                  </TreeCheckbox>
                  {name}
                </TreeRow>
              </TreeItem>
            ))}
          </TreeGroup>
        </TreeItem>
      </TreeRoot>
      <output data-testid='tree-view-checked'>checked: {checked.join(', ')}</output>
    </>
  );
};

const FILES = new Set(['button', 'index', 'deploy', 'ci']);
const waitFor = (ms: number, signal: AbortSignal) =>
  new Promise<void>((resolve, reject) => {
    const timer = setTimeout(resolve, ms);
    signal.addEventListener('abort', () => {
      clearTimeout(timer);
      reject(signal.reason);
    });
  });

/** A file browser with the APG keys (`navigation='apg'`): Tab reaches one row, and Up, Down, Home, End and letters move between the rows that show. Button.tsx is the `current` page, so src starts open. Press a file (a click or Enter): `onAction` makes it current. Open workflows: its children load for a moment (`loadChildren`), then it opens. */
export const FileBrowser: StoryFn<typeof meta> = () => {
  const [current, setCurrent] = useState<string | null>('button');
  const [workflows, setWorkflows] = useState<string[] | null>(null);
  const handleAction = (value: string) => {
    if (FILES.has(value)) setCurrent(value);
  };
  const loadChildren = async (_value: string, { signal }: { signal: AbortSignal }) => {
    await waitFor(800, signal);
    setWorkflows(['deploy', 'ci']);
  };

  return (
    <>
      <TreeRoot
        data-testid='tree-view'
        aria-label='Files'
        navigation='apg'
        current={current}
        onAction={handleAction}
        loadChildren={loadChildren}
      >
        <TreeItem value='src' branch>
          <TreeRow>
            <TreeToggle>
              <SquarePlus />
              <SquareMinus />
            </TreeToggle>
            <Folder />
            src
          </TreeRow>
          <TreeGroup>
            <TreeItem value='button'>
              <TreeRow>
                <span aria-hidden='true' />
                <FileText />
                Button.tsx
              </TreeRow>
            </TreeItem>
            <TreeItem value='index'>
              <TreeRow>
                <span aria-hidden='true' />
                <FileText />
                index.ts
              </TreeRow>
            </TreeItem>
          </TreeGroup>
        </TreeItem>
        <TreeItem value='workflows' branch>
          <TreeRow>
            <TreeToggle>
              <SquarePlus />
              <SquareMinus />
            </TreeToggle>
            <Folder />
            workflows
            <LoaderCircle />
          </TreeRow>
          <TreeGroup>
            {workflows?.map(name => (
              <TreeItem key={name} value={name}>
                <TreeRow>
                  <span aria-hidden='true' />
                  <FileText />
                  {name}.yml
                </TreeRow>
              </TreeItem>
            ))}
          </TreeGroup>
        </TreeItem>
      </TreeRoot>
      <output data-testid='tree-view-current'>current: {String(current)}</output>
    </>
  );
};

/** The open branches are the story's. Open src or close docs, with a click, a toggle or the arrows: the line lists them, with the reason of the last change. */
export const ControlledBranches: StoryFn<typeof meta> = () => {
  const [expanded, setExpanded] = useState<string[]>(['docs']);
  const [reason, setReason] = useState('none');

  const handleExpandedChange = (next: string[], details: { reason: string }) => {
    setExpanded(next);
    setReason(details.reason);
  };

  return (
    <>
      <TreeRoot
        data-testid='tree-view'
        aria-label='Folders'
        expanded={expanded}
        onExpandedChange={handleExpandedChange}
      >
        {['src', 'docs'].map(folder => (
          <TreeItem key={folder} value={folder} branch>
            <TreeRow>
              <TreeToggle aria-label={`Toggle ${folder}`}>
                <SquarePlus />
                <SquareMinus />
              </TreeToggle>
              <Folder />
              {folder}
            </TreeRow>
            <TreeGroup>
              <TreeItem value={`${folder}/index`}>
                <TreeRow>
                  <span aria-hidden='true' />
                  <FileText />
                  {folder}.md
                </TreeRow>
              </TreeItem>
            </TreeGroup>
          </TreeItem>
        ))}
      </TreeRoot>
      <output data-testid='tree-view-expanded'>
        expanded: {expanded.join(', ') || 'none'} ({reason})
      </output>
    </>
  );
};

const FOLDERS: TreeItemData[] = Array.from({ length: 8 }, (_, f) => ({
  value: `folder-${f + 1}`,
  label: `folder-${f + 1}`,
  children: Array.from({ length: 5 }, (_, i) => ({
    value: `folder-${f + 1}/file-${i + 1}`,
    label: `file-${i + 1}.log`,
  })),
}));

/** Flat mode: the whole tree is data in `items`, and the rows that show render as siblings, with no `TreeGroup`. Focus folder-1 and press Right Arrow: it opens, and its files are level 2 (`aria-level`), 1 to 5 of 5 (`aria-posinset`, `aria-setsize`). `*` opens every folder. The story owns `expanded`, and `visibleTreeRows` gives the rows that show, what a virtualized window renders. */
export const FlatMode: StoryFn<typeof meta> = () => {
  const [expanded, setExpanded] = useState<string[]>([]);
  return (
    <TreeRoot
      data-testid='tree-view'
      aria-label='Logs'
      items={FOLDERS}
      expanded={expanded}
      onExpandedChange={setExpanded}
    >
      {visibleTreeRows(FOLDERS, expanded).map(({ item }) => (
        <TreeItem key={item.value} value={item.value}>
          <TreeRow>
            {item.children ? (
              <TreeToggle>
                <SquarePlus />
                <SquareMinus />
              </TreeToggle>
            ) : (
              <span aria-hidden='true' />
            )}
            {item.children ? <Folder /> : <FileText />}
            {item.label}
          </TreeRow>
        </TreeItem>
      ))}
    </TreeRoot>
  );
};

/** `disabled` on the root disables every item: no tab stop, and a press, a toggle or a checkbox does nothing. */
export const Disabled: StoryFn<typeof meta> = () => (
  <TreeRoot
    data-testid='tree-view'
    aria-label='Files'
    disabled
    defaultExpanded={['src']}
    defaultChecked={['index']}
  >
    <TreeItem value='src' branch>
      <TreeRow>
        <TreeToggle aria-label='Toggle src'>
          <SquarePlus />
          <SquareMinus />
        </TreeToggle>
        <TreeCheckbox aria-label='Check src'>
          <Check />
          <Minus />
        </TreeCheckbox>
        src
      </TreeRow>
      <TreeGroup>
        <TreeItem value='index'>
          <TreeRow>
            <span aria-hidden='true' />
            <TreeCheckbox aria-label='Check index.ts'>
              <Check />
              <Minus />
            </TreeCheckbox>
            index.ts
          </TreeRow>
        </TreeItem>
      </TreeGroup>
    </TreeItem>
  </TreeRoot>
);
