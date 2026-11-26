import { useState } from 'react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import type { PathNode } from '@wallarm-org/behaviors';
import {
  Portal,
  SelectApplyTrigger,
  SelectCancelTrigger,
  SelectContent,
  SelectHiddenSelect,
  SelectItem,
  SelectItemIndicator,
  SelectItemText,
  SelectLevel,
  SelectPositioner,
  SelectRoot,
  SelectTrigger,
  SelectValueText,
} from '@wallarm-org/behaviors/react';

const meta = {
  title: 'Behaviors Lab/Primitives/Select',
  component: SelectRoot,
  parameters: {
    layout: 'centered',
    docs: {
      description: {
        component:
          'Unstyled Select primitive on the behaviors kernel: a select-only combobox (`role="combobox"` trigger, `role="listbox"` content). DOM focus moves into the content and the highlighted option is `aria-activedescendant` + `data-highlighted`. The value is a list of paths (`string[][]`; a flat item is `[value]`). Arrows, Home, End and typeahead move the highlight, Enter or a click picks; on the closed trigger they change a single value. Items with `children` open `Level`s, one per branch on the highlighted path. Rendering an `ApplyTrigger` turns on a draft that Apply commits. `Root` renders no element; `Positioner` goes in a `Portal`. Utility classes are only for readability.',
      },
    },
  },
} satisfies Meta<typeof SelectRoot>;

export default meta;

const triggerClass =
  'min-w-160 rounded-8 border border-border-primary px-12 py-6 text-left focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-focus-primary';
const contentClass =
  'flex min-w-200 flex-col rounded-8 border border-border-primary bg-bg-surface-2 p-4 shadow-md focus-visible:outline-none';
const itemClass =
  'flex items-center justify-between gap-8 rounded-4 px-8 py-4 cursor-pointer data-[highlighted]:bg-states-primary-active data-[disabled]:opacity-50';
const levelsContentClass =
  'flex flex-row rounded-8 border border-border-primary bg-bg-surface-2 p-4 shadow-md focus-visible:outline-none';
const levelClass = 'flex min-w-160 flex-col border-l border-border-primary first:border-0';

const FRAMEWORKS: PathNode[] = [
  { value: 'react', label: 'React' },
  { value: 'vue', label: 'Vue' },
  { value: 'angular', label: 'Angular', disabled: true },
  { value: 'svelte', label: 'Svelte' },
];
const frameworks = () => FRAMEWORKS;

export const Basic: StoryFn<typeof meta> = () => (
  <SelectRoot items={frameworks} name='framework' data-testid='select'>
    <SelectTrigger aria-label='Framework' className={triggerClass}>
      <SelectValueText placeholder='Choose...' />
    </SelectTrigger>
    <SelectHiddenSelect />
    <Portal>
      <SelectPositioner>
        <SelectContent className={contentClass}>
          {FRAMEWORKS.map(node => (
            <SelectItem
              key={node.value}
              value={node.value}
              disabled={node.disabled}
              className={itemClass}
            >
              <SelectItemText>{node.label}</SelectItemText>
              <SelectItemIndicator>✓</SelectItemIndicator>
            </SelectItem>
          ))}
        </SelectContent>
      </SelectPositioner>
    </Portal>
  </SelectRoot>
);

export const Apply: StoryFn<typeof meta> = () => (
  <SelectRoot items={frameworks} multiple data-testid='select-apply'>
    <SelectTrigger aria-label='Frameworks' className={triggerClass}>
      <SelectValueText placeholder='Choose...' />
    </SelectTrigger>
    <Portal>
      <SelectPositioner>
        <SelectContent className={contentClass}>
          {FRAMEWORKS.map(node => (
            <SelectItem
              key={node.value}
              value={node.value}
              disabled={node.disabled}
              className={itemClass}
            >
              <SelectItemText>{node.label}</SelectItemText>
              <SelectItemIndicator>✓</SelectItemIndicator>
            </SelectItem>
          ))}
          <div className='flex justify-end gap-4 pt-4'>
            <SelectCancelTrigger className={triggerClass}>Cancel</SelectCancelTrigger>
            <SelectApplyTrigger className={triggerClass}>Apply</SelectApplyTrigger>
          </div>
        </SelectContent>
      </SelectPositioner>
    </Portal>
  </SelectRoot>
);

const REGIONS: PathNode[] = [
  {
    value: 'eu',
    label: 'Europe',
    children: [
      { value: 'fra', label: 'Frankfurt' },
      { value: 'ams', label: 'Amsterdam' },
    ],
  },
  {
    value: 'us',
    label: 'United States',
    children: [
      { value: 'iad', label: 'North Virginia' },
      { value: 'sfo', label: 'San Francisco' },
    ],
  },
  { value: 'sg', label: 'Singapore' },
];
const regions = () => REGIONS;

/** The branch a value sits in (or the value, when it is a branch): the level to show beside. */
const openBranch = (value: string | null) =>
  REGIONS.find(node => node.value === value || node.children?.some(child => child.value === value));

/**
 * Nested: `Level`s side by side. The story tracks the highlight to know which branch's level to
 * render (`useSelectLevels` gives the same list from inside the Root).
 */
export const Nested: StoryFn<typeof meta> = () => {
  const [highlighted, setHighlighted] = useState<string | null>(null);
  const branch = openBranch(highlighted);

  const handleHighlightChange = (value: string | null) => setHighlighted(value);

  return (
    <SelectRoot items={regions} onHighlightChange={handleHighlightChange} data-testid='region'>
      <SelectTrigger aria-label='Region' className={triggerClass}>
        <SelectValueText placeholder='Region' />
      </SelectTrigger>
      <Portal>
        <SelectPositioner>
          <SelectContent className={levelsContentClass}>
            <SelectLevel parent={null} className={levelClass}>
              {REGIONS.map(node => (
                <SelectItem key={node.value} value={node.value} className={itemClass}>
                  <SelectItemText>{node.label}</SelectItemText>
                  {node.children ? '›' : <SelectItemIndicator>✓</SelectItemIndicator>}
                </SelectItem>
              ))}
            </SelectLevel>
            {branch?.children && (
              <SelectLevel parent={branch.value} className={levelClass}>
                {branch.children.map(node => (
                  <SelectItem key={node.value} value={node.value} className={itemClass}>
                    <SelectItemText>{node.label}</SelectItemText>
                    <SelectItemIndicator>✓</SelectItemIndicator>
                  </SelectItem>
                ))}
              </SelectLevel>
            )}
          </SelectContent>
        </SelectPositioner>
      </Portal>
    </SelectRoot>
  );
};
