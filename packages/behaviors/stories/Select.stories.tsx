import { useState } from 'react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import type { PathNode, PositionOptions } from '@wallarm-org/behaviors';
import {
  Portal,
  SelectApplyTrigger,
  SelectCancelTrigger,
  SelectContent,
  SelectEmpty,
  SelectHiddenSelect,
  SelectItem,
  SelectItemIcon,
  SelectItemIndicator,
  SelectItemText,
  SelectLevel,
  SelectPositioner,
  SelectRoot,
  SelectSelectAll,
  SelectSeparator,
  SelectTrigger,
  SelectValueIcon,
  SelectValueText,
} from '@wallarm-org/behaviors/react';
import { Check, ChevronDown, ChevronRight, Globe, Minus, Server } from './icons';

const meta = {
  title: 'Behaviors/Primitives/Select',
  component: SelectRoot,
  parameters: { layout: 'centered' },
} satisfies Meta<typeof SelectRoot>;

export default meta;

// Under the trigger's start edge, 4px away.
const positioning: PositionOptions = { placement: 'bottom-start', gutter: 4 };

const FRAMEWORKS: PathNode[] = [
  { value: 'react', label: 'React' },
  { value: 'vue', label: 'Vue' },
  { value: 'angular', label: 'Angular', disabled: true },
  { value: 'svelte', label: 'Svelte' },
];
const frameworks = () => FRAMEWORKS;

/** Click Framework and choose Vue: the list closes and the trigger shows Vue. With the list closed, press Right Arrow on the trigger: the value moves to Svelte, skipping the disabled Angular. */
export const Basic: StoryFn<typeof meta> = () => (
  <SelectRoot items={frameworks} name='framework' positioning={positioning} data-testid='select'>
    <SelectTrigger aria-label='Framework'>
      <SelectValueText placeholder='Choose...' />
      <ChevronDown />
    </SelectTrigger>
    <SelectHiddenSelect />
    <Portal>
      <SelectPositioner>
        <SelectContent>
          {FRAMEWORKS.map(node => (
            <SelectItem key={node.value} value={node.value} disabled={node.disabled}>
              <SelectItemText>{node.label}</SelectItemText>
              <SelectItemIndicator>
                <Check />
              </SelectItemIndicator>
            </SelectItem>
          ))}
        </SelectContent>
      </SelectPositioner>
    </Portal>
  </SelectRoot>
);

/** Open Frameworks and check React and Vue: the checks change, but the trigger still says Choose... Click Apply to commit both. Cancel, Escape or a click outside drops the picks. */
export const Apply: StoryFn<typeof meta> = () => (
  <SelectRoot items={frameworks} multiple positioning={positioning} data-testid='select-apply'>
    <SelectTrigger aria-label='Frameworks'>
      <SelectValueText placeholder='Choose...' />
      <ChevronDown />
    </SelectTrigger>
    <Portal>
      <SelectPositioner>
        <SelectContent>
          {FRAMEWORKS.map(node => (
            <SelectItem key={node.value} value={node.value} disabled={node.disabled}>
              <SelectItemText>{node.label}</SelectItemText>
              <SelectItemIndicator>
                <Check />
              </SelectItemIndicator>
            </SelectItem>
          ))}
          <div>
            <SelectCancelTrigger>Cancel</SelectCancelTrigger>
            <SelectApplyTrigger>Apply</SelectApplyTrigger>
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
 * Open Region with Down Arrow: Europe is highlighted and its level opens beside it. Press Right
 * Arrow to enter it, then Down Arrow and Enter: the trigger shows Amsterdam. Hover United States to
 * open its level instead.
 */
export const Nested: StoryFn<typeof meta> = () => {
  const [highlighted, setHighlighted] = useState<string | null>(null);
  const branch = openBranch(highlighted);

  const handleHighlightChange = (value: string | null) => setHighlighted(value);

  return (
    <SelectRoot
      items={regions}
      onHighlightChange={handleHighlightChange}
      positioning={positioning}
      data-testid='region'
    >
      <SelectTrigger aria-label='Region'>
        <SelectValueText placeholder='Region' />
        <ChevronDown />
      </SelectTrigger>
      <Portal>
        <SelectPositioner>
          <SelectContent>
            <SelectLevel parent={null}>
              {REGIONS.map(node => (
                <SelectItem key={node.value} value={node.value}>
                  <SelectItemText>{node.label}</SelectItemText>
                  {node.children ? (
                    <ChevronRight />
                  ) : (
                    <SelectItemIndicator>
                      <Check />
                    </SelectItemIndicator>
                  )}
                </SelectItem>
              ))}
            </SelectLevel>
            {branch?.children && (
              <SelectLevel parent={branch.value}>
                {branch.children.map(node => (
                  <SelectItem key={node.value} value={node.value}>
                    <SelectItemText>{node.label}</SelectItemText>
                    <SelectItemIndicator>
                      <Check />
                    </SelectItemIndicator>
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

// A filter list's rows: «All» clears the value (`clears`), and a "Selected" row stands for its
// item (`alias`): neither is ever a value, so the form never sees them.
const SERVICES: PathNode[] = [
  { value: 'all', label: 'All services', clears: true },
  { value: 'selected:api', label: 'API gateway', alias: 'api' },
  { value: 'api', label: 'API gateway' },
  { value: 'auth', label: 'Auth' },
  { value: 'billing', label: 'Billing' },
];
const services = () => SERVICES;
const SERVICE_ICONS: Record<string, typeof Globe> = { api: Globe, auth: Server, billing: Server };

/** Open Frameworks: Select all is mixed, since React is picked. Click it: every enabled framework is picked (not the disabled Angular) and it reads checked; click again to unpick them all. */
export const SelectAll: StoryFn<typeof meta> = () => (
  <SelectRoot
    items={frameworks}
    multiple
    defaultValue={[['react']]}
    positioning={positioning}
    data-testid='select-all'
  >
    <SelectTrigger aria-label='Frameworks'>
      <SelectValueText placeholder='Choose...' />
      <ChevronDown />
    </SelectTrigger>
    <Portal>
      <SelectPositioner>
        <SelectContent>
          <SelectSelectAll>
            Select all
            <Check />
            <Minus />
          </SelectSelectAll>
          <SelectSeparator />
          {FRAMEWORKS.map(node => (
            <SelectItem key={node.value} value={node.value} disabled={node.disabled}>
              <SelectItemText>{node.label}</SelectItemText>
              <SelectItemIndicator>
                <Check />
              </SelectItemIndicator>
            </SelectItem>
          ))}
        </SelectContent>
      </SelectPositioner>
    </Portal>
  </SelectRoot>
);

/** Open Service: «All services» is checked while nothing is picked. Pick Billing, open again and pick «All services»: the value is empty again. Pick the "Selected" API gateway row: the one below it reads picked too, and the trigger shows its globe icon. */
export const FilterRows: StoryFn<typeof meta> = () => (
  <SelectRoot items={services} name='service' positioning={positioning} data-testid='select-filter'>
    <SelectTrigger aria-label='Service'>
      <SelectValueIcon />
      <SelectValueText placeholder='All services' />
      <ChevronDown />
    </SelectTrigger>
    <SelectHiddenSelect />
    <Portal>
      <SelectPositioner>
        <SelectContent>
          {SERVICES.map(node => {
            const Icon = SERVICE_ICONS[node.alias ?? node.value];
            return (
              <SelectItem key={node.value} value={node.value}>
                {Icon && (
                  <SelectItemIcon>
                    <Icon />
                  </SelectItemIcon>
                )}
                <SelectItemText>{node.label}</SelectItemText>
                <SelectItemIndicator>
                  <Check />
                </SelectItemIndicator>
              </SelectItem>
            );
          })}
          <SelectEmpty>Nothing matches</SelectEmpty>
        </SelectContent>
      </SelectPositioner>
    </Portal>
  </SelectRoot>
);
