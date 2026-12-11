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
import { Check, ChevronDown, ChevronRight, Globe, Minus, Server } from '../../icons';
import {
  buttonBaseRecipe,
  buttonRecipe,
  cascadeItemClasses,
  cascadePositionerClasses,
  checkboxClasses,
  cn,
  menuItemIndicatorClasses,
  menuItemRecipe,
  menuPanelClasses,
  selectFooterRecipe,
} from '../../recipes';

const meta = {
  title: 'Behaviors/Primitives/Select',
  component: SelectRoot,
  parameters: { layout: 'centered' },
} satisfies Meta<typeof SelectRoot>;

export default meta;

// The DS Select's placement: under the trigger's start edge, 4px away.
const positioning: PositionOptions = { placement: 'bottom-start', gutter: 4 };
// The DS `SelectButton`: an outline Button with the value text and a chevron that turns over.
const trigger = cn(
  'group/trigger w-300',
  buttonBaseRecipe({ size: 'large', fullWidth: false, hasNonTextEnd: true }),
  buttonRecipe({ variant: 'outline', color: 'neutral' }),
);
const valueText = 'truncate';
const arrow = 'ms-auto transition-transform group-data-[state=open]/trigger:rotate-180';
// The DS Select panel: the dropdown surface, rows 1px apart. At least as wide as the trigger
// (`--reference-width`, from SelectPositioner) and never under the DS's 240px.
const content = cn(
  menuPanelClasses,
  'min-w-[max(240px,var(--reference-width))] max-w-320 max-h-(--available-height)',
);
// `SelectOption`: a menu row that stays tinted while selected.
const item = cn(
  'group/item',
  menuItemRecipe({ variant: 'default', inset: false }),
  'data-[state=checked]:bg-states-primary-active',
);
const indicator = menuItemIndicatorClasses;
// Apply mode: the list scrolls, the footer stays (`SelectFooter`'s default variant).
const applyContent = cn(content, 'p-0');
const applyList = 'flex flex-col gap-1 overflow-y-auto p-8';
const footer = cn(selectFooterRecipe({ variant: 'default' }), 'flex justify-end gap-8');
const cancel = cn(
  buttonBaseRecipe({ size: 'small', fullWidth: false }),
  buttonRecipe({ variant: 'ghost', color: 'neutral' }),
);
const apply = cn(
  buttonBaseRecipe({ size: 'small', fullWidth: false }),
  buttonRecipe({ variant: 'primary', color: 'brand' }),
);
// A multiple select's DS checkbox; the indicator inside shows only while the row is checked.
const checkbox = cn(
  checkboxClasses,
  'my-0 ms-auto self-center group-data-[state=checked]/item:border-none group-data-[state=checked]/item:bg-bg-fill-brand',
);
// The DS FilterCascade look: the content is a bare row, each level a panel. The panel copies
// `cascadePanelClasses` with a logical `-ms-4`, since the DS overlap uses `-ml-4`.
const levelsContent = cn(menuPanelClasses, cascadePositionerClasses, 'flex-row items-start');
const level =
  'flex w-320 shrink-0 flex-col gap-1 overflow-y-auto rounded-12 border border-border-primary-light bg-bg-surface-2 p-8 shadow-md max-h-[min(400px,var(--available-height))] not-first:-ms-4';
const levelItem = cn(item, cascadeItemClasses);
const levelIndicator = cn(menuItemIndicatorClasses, 'h-20');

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
    <SelectTrigger aria-label='Framework' className={trigger}>
      <SelectValueText placeholder='Choose...' className={valueText} />
      <ChevronDown className={arrow} />
    </SelectTrigger>
    <SelectHiddenSelect />
    <Portal>
      <SelectPositioner>
        <SelectContent className={content}>
          {FRAMEWORKS.map(node => (
            <SelectItem
              key={node.value}
              value={node.value}
              disabled={node.disabled}
              className={item}
            >
              <SelectItemText>{node.label}</SelectItemText>
              <SelectItemIndicator className={indicator}>
                <Check />
              </SelectItemIndicator>
            </SelectItem>
          ))}
        </SelectContent>
      </SelectPositioner>
    </Portal>
  </SelectRoot>
);

/** Open Frameworks and check React and Vue: the boxes change, but the trigger still says Choose... Click Apply to commit both. Cancel, Escape or a click outside drops the picks. */
export const Apply: StoryFn<typeof meta> = () => (
  <SelectRoot items={frameworks} multiple positioning={positioning} data-testid='select-apply'>
    <SelectTrigger aria-label='Frameworks' className={trigger}>
      <SelectValueText placeholder='Choose...' className={valueText} />
      <ChevronDown className={arrow} />
    </SelectTrigger>
    <Portal>
      <SelectPositioner>
        <SelectContent className={applyContent}>
          <div className={applyList}>
            {FRAMEWORKS.map(node => (
              <SelectItem
                key={node.value}
                value={node.value}
                disabled={node.disabled}
                className={item}
              >
                <SelectItemText>{node.label}</SelectItemText>
                <span aria-hidden='true' className={checkbox}>
                  <SelectItemIndicator className='flex'>
                    <Check />
                  </SelectItemIndicator>
                </span>
              </SelectItem>
            ))}
          </div>
          <div className={footer}>
            <SelectCancelTrigger className={cancel}>Cancel</SelectCancelTrigger>
            <SelectApplyTrigger className={apply}>Apply</SelectApplyTrigger>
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
      <SelectTrigger aria-label='Region' className={trigger}>
        <SelectValueText placeholder='Region' className={valueText} />
        <ChevronDown className={arrow} />
      </SelectTrigger>
      <Portal>
        <SelectPositioner>
          <SelectContent className={levelsContent}>
            <SelectLevel parent={null} className={level}>
              {REGIONS.map(node => (
                <SelectItem key={node.value} value={node.value} className={levelItem}>
                  <SelectItemText className='flex-1 truncate'>{node.label}</SelectItemText>
                  <span className={levelIndicator}>
                    {node.children ? (
                      <ChevronRight />
                    ) : (
                      <SelectItemIndicator className='flex'>
                        <Check />
                      </SelectItemIndicator>
                    )}
                  </span>
                </SelectItem>
              ))}
            </SelectLevel>
            {branch?.children && (
              <SelectLevel parent={branch.value} className={level}>
                {branch.children.map(node => (
                  <SelectItem key={node.value} value={node.value} className={levelItem}>
                    <SelectItemText className='flex-1 truncate'>{node.label}</SelectItemText>
                    <span className={levelIndicator}>
                      <SelectItemIndicator className='flex'>
                        <Check />
                      </SelectItemIndicator>
                    </span>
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
// The separator: DS SelectSeparator's classes (it has no recipe of its own).
const rule = 'mx-8 my-4 h-px shrink-0 bg-border-primary';
// The select-all row's DS checkbox, by its own `data-checked` / `data-indeterminate`.
const allBox = cn(
  checkboxClasses,
  'my-0 ms-auto self-center group-data-checked/item:border-none group-data-checked/item:bg-bg-fill-brand',
  'group-data-indeterminate/item:border-none group-data-indeterminate/item:bg-bg-fill-brand',
);
const iconClass = 'size-16 shrink-0 text-icon-secondary';
const empty = 'px-8 py-6 text-sm text-text-secondary not-data-empty:hidden';

/** Open Frameworks: Select all is mixed, since React is picked. Click it: every enabled framework is picked (not the disabled Angular) and it reads checked; click again to unpick them all. */
export const SelectAll: StoryFn<typeof meta> = () => (
  <SelectRoot
    items={frameworks}
    multiple
    defaultValue={[['react']]}
    positioning={positioning}
    data-testid='select-all'
  >
    <SelectTrigger aria-label='Frameworks' className={trigger}>
      <SelectValueText placeholder='Choose...' className={valueText} />
      <ChevronDown className={arrow} />
    </SelectTrigger>
    <Portal>
      <SelectPositioner>
        <SelectContent className={content}>
          <SelectSelectAll className={item}>
            Select all
            <span aria-hidden='true' className={allBox}>
              <Check className='group-not-data-checked/item:hidden' />
              <Minus className='group-not-data-indeterminate/item:hidden' />
            </span>
          </SelectSelectAll>
          <SelectSeparator className={rule} />
          {FRAMEWORKS.map(node => (
            <SelectItem
              key={node.value}
              value={node.value}
              disabled={node.disabled}
              className={item}
            >
              <SelectItemText>{node.label}</SelectItemText>
              <span aria-hidden='true' className={checkbox}>
                <SelectItemIndicator className='flex'>
                  <Check />
                </SelectItemIndicator>
              </span>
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
    <SelectTrigger aria-label='Service' className={trigger}>
      <SelectValueIcon className={iconClass} />
      <SelectValueText placeholder='All services' className={valueText} />
      <ChevronDown className={arrow} />
    </SelectTrigger>
    <SelectHiddenSelect />
    <Portal>
      <SelectPositioner>
        <SelectContent className={content}>
          {SERVICES.map(node => {
            const Icon = SERVICE_ICONS[node.alias ?? node.value];
            return (
              <SelectItem key={node.value} value={node.value} className={item}>
                {Icon && (
                  <SelectItemIcon className={iconClass}>
                    <Icon />
                  </SelectItemIcon>
                )}
                <SelectItemText>{node.label}</SelectItemText>
                <SelectItemIndicator className={indicator}>
                  <Check />
                </SelectItemIndicator>
              </SelectItem>
            );
          })}
          <SelectEmpty className={empty}>Nothing matches</SelectEmpty>
        </SelectContent>
      </SelectPositioner>
    </Portal>
  </SelectRoot>
);
