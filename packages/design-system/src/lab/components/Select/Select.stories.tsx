import { Fragment, type ReactNode, useState } from 'react';

import type { AsyncOptionsLoad, ListHighlightDetails, PathNode } from '@wallarm-org/behaviors';
import { useAsyncOptions, useVirtualizer } from '@wallarm-org/behaviors/react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';

import { AgentGlyph } from '../../../components/AgentGlyph';
import { Button } from '../../../components/Button';
import * as DSFilterCascade from '../../../components/FilterCascade';
import { HStack, VStack } from '../../../components/Stack';
import { Tag } from '../../../components/Tag';
import { LayoutGrid, LayoutTemplate, Pen, Search, SquareArrowOutUpRight } from '../../../icons';
import * as DS from '../../../index';
import { cn } from '../../../utils/cn';
import { Field, FieldContent, FieldLabel, FieldSet } from '../Field';
import { Input } from '../Input';
import {
  createListCollection,
  Select,
  SelectApply,
  SelectButton,
  SelectCancel,
  SelectCheckboxItem,
  SelectClearTrigger,
  SelectContent,
  SelectContentLevel,
  type SelectDataItem,
  SelectEmptyState,
  SelectFilterButton,
  SelectFilterClear,
  SelectFooter,
  SelectGroup,
  SelectGroupLabel,
  SelectHeader,
  SelectInput,
  SelectLevelGroupLabel,
  SelectLevelItems,
  SelectLevelParentItem,
  SelectLevels,
  SelectOption,
  SelectOptionDescription,
  SelectOptionIndicator,
  SelectOptionText,
  SelectPositioner,
  SelectSearchInput,
  SelectSection,
  SelectSeparator,
  useSelectSearch,
} from './index';

const DESCRIPTION = [
  'The lab Select (behaviors `select` primitive) above, the DS `Select` story below, with the same content. The nested stories (`Nested…`, `ScopeFilter`, `Picked`, `ParentPicked`, `LoadError`, `ApplyNested`) sit above the closest `FilterCascade` story, and `ApplyFlat` above `WithFooter`.',
  'Look and behavior are meant to be the same: the closed trigger’s arrows, Home, End and typeahead change a single value; open, arrows, Home, End and typeahead move the highlight with no wrap, Enter or a click picks, Escape and an outside press close, Tab stays in the popup, the exit animation plays in full. Nested levels open beside each other as FilterCascade’s: hover on a branch opens its level at once, ArrowRight and ArrowLeft go in and out, each next panel lines up with the option that opened it.',
  'Ark bugs not copied: a search that hides the highlighted option moves the highlight to the first match (Zag keeps the hidden one, and Enter and the arrows go dead); Space after a finished typeahead selects (Zag still reads it as typeahead); a selected value the search hides stays in the hidden `<select>`; Enter and Space on a footer button press that button (Zag picks the highlighted option instead); the open a chip’s remove button causes highlights the first selected option (Ark highlights the value it just removed); a press on "+N" opens only the overflow popover (Ark opens the select under it as well). In a Field (`WithFormField`, the lab `Field`): the trigger takes the control id, so a `FieldLabel` click opens the list, as UI SDK’s (Ark labels the hidden `<select>`: Chrome opens its native picker), the trigger is described by the mounted `FieldDescription` and `FieldError` (Ark’s trigger never is, R65), a Select with no `disabled` prop takes the Field’s (Ark’s `undefined` erases it, R56), the search input never takes the Field’s control id (Ark’s duplicates the hidden select’s, R64), and a read-only Select cannot be cleared (Zag clears it); the trigger leaves `aria-invalid` / `aria-required` out when false (Ark renders `"false"`).',
  'FilterCascade bugs not copied: the closed trigger takes the flat trigger’s keys (FilterCascade drops them, R8); Space acts as Enter in levels (Zag’s cascade never sees Space, R9); Enter on a search result picks its full path, as a click does (FilterCascade stores one un-split key, R10); `aria-level` counts from 1 and leaves get no `aria-expanded` (R26); Tab stays in the popup (FilterCascade’s Tab leaves its open popup for the page, and skips the list from the search to a section row); «Deployment level» stays above a loading or failed level’s skeleton and Retry (FilterCascade replaces it, while `aria-activedescendant` still names it, R44); `aria-busy` is on the level’s `role=group` (FilterCascade’s is on an inner div, R45); a click onto a fresh branch loads it once (FilterCascade loads twice); Retry keeps the focus in the popup and is `type=button` (FilterCascade’s drops the focus to the page and is a submit button); after ArrowRight on a failed branch, Enter picks the branch from its parent row on screen (FilterCascade’s Enter picks its unmounted parent row, E4). A lazy level’s values must be unique across the tree here (R27); the FilterCascade twin keys by path, so it allows `api` under every deployment as DS.',
  'For FilterCascade itself, 1:1 (its pill trigger and ✕, the path in the trigger, the search list as treeitems in one level, values repeated across levels), use the lab FilterCascade twin (`Behaviors/Components/FilterCascade`) built on this Select. The nested stories here use `SelectFilterButton` (the same pill on any Select: a path, a multiple or a single value) and the lower-level `SelectLevels`, whose search lists its matches as options. `NestedMultiple` and the Apply stories have no oracle: FilterCascade has no `multiple` and the DS footer buttons do nothing.',
  'Content level (`CustomRange`, no oracle: FilterCascade has none; kernel spec §6.5, R76-R81): a node with `isContent` opens a `role=dialog` form level instead of options. ArrowRight, Enter or Space on its row, or hover, opens it and moves the focus to its first field; inside, every key but Escape stays with the content (ArrowLeft and Home move the caret); Escape closes only the level, with its row highlighted, and a second Escape closes the select; Tab is native inside it. Submit (Enter in a field or a submit button) commits `toValue(formData)` as the custom value: `valueMode="path"` gives `[...keys, contentKey, custom]`, leaf mode the custom value itself; `formatCustom` names it on the trigger. The hidden select submits the content key only. A dialog inside a listbox is a named `checkPattern combobox` exemption (R80). Single select only (R77).',
  'Virtualized (`Virtualized`, `VirtualizedSearch`, `VirtualizedNested`, `VirtualizedComposition`; lab-only, no oracle: neither DS Select nor FilterCascade windows its list): `virtual` renders only the rows in view (each measured; estimate 33 px, a row and its gap, overscan 4), while the keys, typeahead and search run over all 10 000 items. Unlike a non-virtual Select: groups and separators are not windowed, the rows are flat (R91); nested levels are windowed by the `virtual` prop only (R92); `aria-activedescendant` names the highlighted row once it is mounted (R84). PageUp / PageDown go to the first / last row of the list, virtual or not (R85; DS Select ignores them).',
  'Infinite scroll (`InfiniteScroll`; lab-only, UI SDK’s `onLoadMore` and `status`, no DS oracle): pages of 50 load as the highlight reaches the last row or the list scrolls within 40 px of its end, once per page (again only after an error). While a page loads, three outline rows follow the last row and the empty state hides; a failed page shows `Couldn’t load` and a Retry, both in FilterCascade’s lazy-level look.',
  'Server search (`AsyncSearch`; lab-only, UI SDK’s `filter={false}` with `useAsyncOptions`, no DS oracle): the field asks a fake server 200 ms after the last key; only the latest answer lands and the old results stay while it loads. `useSelectSearch(collection, { filter: false })` keeps the server’s results unfiltered, on the top list even with nested items (R106), and the field shows whatever the threshold.',
  "API differences: `value: string | null` for single, `onValueChange(value, details)` with `details.cancel()`, `onOpenChange(open, details)`, `onHighlightChange(value, details)`, `valueMode: 'path'` for FilterCascade’s `string[]`, `positioning` is a DS type, `SelectApply` turns on a draft, and the value text has no `data-focus` (style on the trigger’s `:focus-visible`). A lab Select does not nest with Ark overlays.",
].join(' ');

const meta = {
  title: 'Behaviors/Components/Select',
  component: Select,
  subcomponents: {
    SelectApply,
    SelectButton,
    SelectCancel,
    SelectClearTrigger,
    SelectContent,
    SelectContentLevel,
    SelectFilterButton,
    SelectFilterClear,
    SelectFooter,
    SelectGroup,
    SelectGroupLabel,
    SelectHeader,
    SelectInput,
    SelectLevels,
    SelectOption,
    SelectOptionDescription,
    SelectOptionIndicator,
    SelectOptionText,
    SelectPositioner,
    SelectSearchInput,
    SelectSeparator,
  },
  parameters: {
    layout: 'centered',
    docs: { description: { component: DESCRIPTION } },
  },
} satisfies Meta<typeof Select>;

export default meta;

type Story = StoryFn<typeof meta>;
const label = 'text-xs text-text-secondary mb-8';

// The DS story data, verbatim.
const skills: SelectDataItem[] = [
  { label: 'React', value: 'react', icon: LayoutGrid, category: 'Frontend' },
  { label: 'Vue', value: 'vue', icon: LayoutTemplate, category: 'Frontend' },
  { label: 'Angular', value: 'angular', icon: Search, category: 'Frontend' },
  { label: 'Node.js', value: 'nodejs', icon: Pen, category: 'Backend' },
  { label: 'Python', value: 'python', icon: LayoutGrid, category: 'Backend' },
  { label: 'Java', value: 'java', icon: LayoutGrid, category: 'Backend' },
  {
    label: 'TypeScript',
    value: 'typescript',
    icon: LayoutGrid,
    category: 'Language',
    description: 'Language',
  },
  {
    label: 'JavaScript',
    value: 'javascript',
    icon: LayoutGrid,
    category: 'Language',
    description: 'Language',
  },
  { label: 'SQL', value: 'sql', icon: LayoutGrid, category: 'Database' },
  { label: 'MongoDB', value: 'mongodb', icon: LayoutGrid, category: 'Database' },
];

const skillsWithoutIcons: SelectDataItem[] = skills.map(({ icon: _icon, ...skill }) => skill);

const manySkills = ['react', 'vue', 'angular', 'nodejs', 'python', 'java', 'typescript'];

const dsSkills: DS.SelectDataItem[] = [
  { label: 'React', value: 'react', icon: LayoutGrid, category: 'Frontend' },
  { label: 'Vue', value: 'vue', icon: LayoutTemplate, category: 'Frontend' },
  { label: 'Angular', value: 'angular', icon: Search, category: 'Frontend' },
  { label: 'Node.js', value: 'nodejs', icon: Pen, category: 'Backend' },
  { label: 'Python', value: 'python', icon: LayoutGrid, category: 'Backend' },
  { label: 'Java', value: 'java', icon: LayoutGrid, category: 'Backend' },
  {
    label: 'TypeScript',
    value: 'typescript',
    icon: LayoutGrid,
    category: 'Language',
    description: 'Language',
  },
  {
    label: 'JavaScript',
    value: 'javascript',
    icon: LayoutGrid,
    category: 'Language',
    description: 'Language',
  },
  { label: 'SQL', value: 'sql', icon: LayoutGrid, category: 'Database' },
  {
    label: 'MongoDB',
    value: 'mongodb',
    icon: LayoutGrid,
    category: 'Database',
  },
];

const dsSkillsWithoutIcons: DS.SelectDataItem[] = dsSkills.map(
  ({ icon: _icon, ...skill }) => skill,
);

/**
 * The minimum composition: a trigger, a `SelectPositioner`, and `SelectContent` holding the
 * options.
 */
export const Basic: Story = () => {
  const collection = createListCollection({
    items: skillsWithoutIcons,
    isItemDisabled: item => item.value === 'angular',
  });
  // DS: Basic (from components/Select/Select.stories.tsx)
  const dsCollection = DS.createListCollection({
    items: dsSkillsWithoutIcons,
    isItemDisabled: item => item.value === 'angular',
  });

  return (
    <DS.VStack gap={32}>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
        <div className='w-300'>
          <Select collection={collection} data-testid='select'>
            <SelectButton />

            <SelectPositioner>
              <SelectContent>
                {collection.items.map(skill => (
                  <SelectOption key={skill.value} item={skill}>
                    <SelectOptionText>{skill.label}</SelectOptionText>
                    <SelectOptionIndicator />
                  </SelectOption>
                ))}
              </SelectContent>
            </SelectPositioner>
          </Select>
        </div>
      </div>
      <div data-testid='ds'>
        <p className={label}>DS</p>
        <div className='w-300'>
          <DS.Select collection={dsCollection} data-testid='select'>
            <DS.SelectButton />
            <DS.SelectPositioner>
              <DS.SelectContent>
                {dsCollection.items.map(skill => (
                  <DS.SelectOption key={skill.value} item={skill}>
                    <DS.SelectOptionText>{skill.label}</DS.SelectOptionText>
                    <DS.SelectOptionIndicator />
                  </DS.SelectOption>
                ))}
              </DS.SelectContent>
            </DS.SelectPositioner>
          </DS.Select>
        </div>
      </div>
    </DS.VStack>
  );
};

/**
 * The menu is at least as wide as its trigger, never under 240px; `className='min-w-240'` on the
 * positioner restores the fixed floor.
 */
export const MenuWidth: Story = () => {
  const collection = createListCollection({ items: skillsWithoutIcons });
  // DS: MenuWidth (from components/Select/Select.stories.tsx)
  const dsCollection = DS.createListCollection({ items: dsSkillsWithoutIcons });

  return (
    <DS.VStack gap={32}>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
        <div className='flex w-400 flex-col gap-16'>
          <Select collection={collection} data-testid='wide-select'>
            <SelectButton placeholder='Menu follows the trigger' />
            <SelectPositioner contentProps={{ 'data-testid': 'wide-panel' }}>
              <SelectContent>
                {collection.items.map(item => (
                  <SelectOption key={item.value} item={item}>
                    <SelectOptionText>{item.label}</SelectOptionText>
                  </SelectOption>
                ))}
              </SelectContent>
            </SelectPositioner>
          </Select>
          <Select collection={collection} data-testid='fixed-select'>
            <SelectButton placeholder='Menu keeps the 240px floor' />
            <SelectPositioner className='min-w-240' contentProps={{ 'data-testid': 'fixed-panel' }}>
              <SelectContent>
                {collection.items.map(item => (
                  <SelectOption key={item.value} item={item}>
                    <SelectOptionText>{item.label}</SelectOptionText>
                  </SelectOption>
                ))}
              </SelectContent>
            </SelectPositioner>
          </Select>
        </div>
      </div>
      <div data-testid='ds'>
        <p className={label}>DS</p>
        <div className='flex w-400 flex-col gap-16'>
          <DS.Select collection={dsCollection} data-testid='wide-select'>
            <DS.SelectButton placeholder='Menu follows the trigger' />
            <DS.SelectPositioner contentProps={{ 'data-testid': 'wide-panel' }}>
              <DS.SelectContent>
                {dsCollection.items.map(item => (
                  <DS.SelectOption key={item.value} item={item}>
                    <DS.SelectOptionText>{item.label}</DS.SelectOptionText>
                  </DS.SelectOption>
                ))}
              </DS.SelectContent>
            </DS.SelectPositioner>
          </DS.Select>
          <DS.Select collection={dsCollection} data-testid='fixed-select'>
            <DS.SelectButton placeholder='Menu keeps the 240px floor' />
            <DS.SelectPositioner
              className='min-w-240'
              contentProps={{ 'data-testid': 'fixed-panel' }}
            >
              <DS.SelectContent>
                {dsCollection.items.map(item => (
                  <DS.SelectOption key={item.value} item={item}>
                    <DS.SelectOptionText>{item.label}</DS.SelectOptionText>
                  </DS.SelectOption>
                ))}
              </DS.SelectContent>
            </DS.SelectPositioner>
          </DS.Select>
        </div>
      </div>
    </DS.VStack>
  );
};
MenuWidth.storyName = 'Menu Width';

/** The same height scale as the other fields. */
export const Sizes: Story = () => {
  const collection = createListCollection({ items: skillsWithoutIcons });
  // DS: Sizes (from components/Select/Select.stories.tsx)
  const dsCollection = DS.createListCollection({
    items: dsSkillsWithoutIcons,
  });

  return (
    <DS.VStack gap={32}>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
        <VStack gap={16} align='stretch'>
          <HStack gap={16} align='start'>
            <Select collection={collection}>
              <SelectButton size='default' />
              <SelectPositioner>
                <SelectContent>
                  {collection.items.map(skill => (
                    <SelectOption key={skill.value} item={skill}>
                      <SelectOptionText>{skill.label}</SelectOptionText>
                      <SelectOptionIndicator />
                    </SelectOption>
                  ))}
                </SelectContent>
              </SelectPositioner>
            </Select>

            <Select collection={collection}>
              <SelectButton size='medium' />
              <SelectPositioner>
                <SelectContent>
                  {collection.items.map(skill => (
                    <SelectOption key={skill.value} item={skill}>
                      <SelectOptionText>{skill.label}</SelectOptionText>
                      <SelectOptionIndicator />
                    </SelectOption>
                  ))}
                </SelectContent>
              </SelectPositioner>
            </Select>

            <Select collection={collection}>
              <SelectButton size='small' />
              <SelectPositioner>
                <SelectContent>
                  {collection.items.map(skill => (
                    <SelectOption key={skill.value} item={skill}>
                      <SelectOptionText>{skill.label}</SelectOptionText>
                      <SelectOptionIndicator />
                    </SelectOption>
                  ))}
                </SelectContent>
              </SelectPositioner>
            </Select>
          </HStack>

          <HStack gap={16} align='start'>
            <Select collection={collection}>
              <SelectInput size='default' />
              <SelectPositioner>
                <SelectContent>
                  {collection.items.map(skill => (
                    <SelectOption key={skill.value} item={skill}>
                      <SelectOptionText>{skill.label}</SelectOptionText>
                      <SelectOptionIndicator />
                    </SelectOption>
                  ))}
                </SelectContent>
              </SelectPositioner>
            </Select>

            <Select collection={collection}>
              <SelectInput size='medium' />
              <SelectPositioner>
                <SelectContent>
                  {collection.items.map(skill => (
                    <SelectOption key={skill.value} item={skill}>
                      <SelectOptionText>{skill.label}</SelectOptionText>
                      <SelectOptionIndicator />
                    </SelectOption>
                  ))}
                </SelectContent>
              </SelectPositioner>
            </Select>

            <Select collection={collection}>
              <SelectInput size='small' />
              <SelectPositioner>
                <SelectContent>
                  {collection.items.map(skill => (
                    <SelectOption key={skill.value} item={skill}>
                      <SelectOptionText>{skill.label}</SelectOptionText>
                      <SelectOptionIndicator />
                    </SelectOption>
                  ))}
                </SelectContent>
              </SelectPositioner>
            </Select>
          </HStack>
        </VStack>
      </div>
      <div data-testid='ds'>
        <p className={label}>DS</p>
        <DS.VStack gap={16} align='stretch'>
          <DS.HStack gap={16} align='start'>
            <DS.Select collection={dsCollection}>
              <DS.SelectButton size='default' />
              <DS.SelectPositioner>
                <DS.SelectContent>
                  {dsCollection.items.map(skill => (
                    <DS.SelectOption key={skill.value} item={skill}>
                      <DS.SelectOptionText>{skill.label}</DS.SelectOptionText>
                      <DS.SelectOptionIndicator />
                    </DS.SelectOption>
                  ))}
                </DS.SelectContent>
              </DS.SelectPositioner>
            </DS.Select>
            <DS.Select collection={dsCollection}>
              <DS.SelectButton size='medium' />
              <DS.SelectPositioner>
                <DS.SelectContent>
                  {dsCollection.items.map(skill => (
                    <DS.SelectOption key={skill.value} item={skill}>
                      <DS.SelectOptionText>{skill.label}</DS.SelectOptionText>
                      <DS.SelectOptionIndicator />
                    </DS.SelectOption>
                  ))}
                </DS.SelectContent>
              </DS.SelectPositioner>
            </DS.Select>
            <DS.Select collection={dsCollection}>
              <DS.SelectButton size='small' />
              <DS.SelectPositioner>
                <DS.SelectContent>
                  {dsCollection.items.map(skill => (
                    <DS.SelectOption key={skill.value} item={skill}>
                      <DS.SelectOptionText>{skill.label}</DS.SelectOptionText>
                      <DS.SelectOptionIndicator />
                    </DS.SelectOption>
                  ))}
                </DS.SelectContent>
              </DS.SelectPositioner>
            </DS.Select>
          </DS.HStack>
          <DS.HStack gap={16} align='start'>
            <DS.Select collection={dsCollection}>
              <DS.SelectInput size='default' />
              <DS.SelectPositioner>
                <DS.SelectContent>
                  {dsCollection.items.map(skill => (
                    <DS.SelectOption key={skill.value} item={skill}>
                      <DS.SelectOptionText>{skill.label}</DS.SelectOptionText>
                      <DS.SelectOptionIndicator />
                    </DS.SelectOption>
                  ))}
                </DS.SelectContent>
              </DS.SelectPositioner>
            </DS.Select>
            <DS.Select collection={dsCollection}>
              <DS.SelectInput size='medium' />
              <DS.SelectPositioner>
                <DS.SelectContent>
                  {dsCollection.items.map(skill => (
                    <DS.SelectOption key={skill.value} item={skill}>
                      <DS.SelectOptionText>{skill.label}</DS.SelectOptionText>
                      <DS.SelectOptionIndicator />
                    </DS.SelectOption>
                  ))}
                </DS.SelectContent>
              </DS.SelectPositioner>
            </DS.Select>
            <DS.Select collection={dsCollection}>
              <DS.SelectInput size='small' />
              <DS.SelectPositioner>
                <DS.SelectContent>
                  {dsCollection.items.map(skill => (
                    <DS.SelectOption key={skill.value} item={skill}>
                      <DS.SelectOptionText>{skill.label}</DS.SelectOptionText>
                      <DS.SelectOptionIndicator />
                    </DS.SelectOption>
                  ))}
                </DS.SelectContent>
              </DS.SelectPositioner>
            </DS.Select>
          </DS.HStack>
        </DS.VStack>
      </div>
    </DS.VStack>
  );
};

/** The trigger is yours to shape: variants and colors, then disabled, then loading. */
export const DifferentButtons: Story = () => {
  const collection = createListCollection({ items: skillsWithoutIcons });
  // DS: DifferentButtons (from components/Select/Select.stories.tsx)
  const dsCollection = DS.createListCollection({
    items: dsSkillsWithoutIcons,
  });

  return (
    <DS.VStack gap={32}>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
        <div className='w-800'>
          <VStack gap={16}>
            <HStack gap={8}>
              <Select collection={collection}>
                <SelectButton placeholder='Default' />
                <SelectPositioner>
                  <SelectContent>
                    {collection.items.map(skill => (
                      <SelectOption key={skill.value} item={skill}>
                        <SelectOptionText>{skill.label}</SelectOptionText>
                        <SelectOptionIndicator />
                      </SelectOption>
                    ))}
                  </SelectContent>
                </SelectPositioner>
              </Select>

              <Select collection={collection}>
                <SelectButton variant='ghost' placeholder='Ghost + Neutral' />
                <SelectPositioner>
                  <SelectContent>
                    {collection.items.map(skill => (
                      <SelectOption key={skill.value} item={skill}>
                        <SelectOptionText>{skill.label}</SelectOptionText>
                        <SelectOptionIndicator />
                      </SelectOption>
                    ))}
                  </SelectContent>
                </SelectPositioner>
              </Select>

              <Select collection={collection}>
                <SelectButton variant='ghost' color='brand' placeholder='Ghost + Brand' />
                <SelectPositioner>
                  <SelectContent>
                    {collection.items.map(skill => (
                      <SelectOption key={skill.value} item={skill}>
                        <SelectOptionText>{skill.label}</SelectOptionText>
                        <SelectOptionIndicator />
                      </SelectOption>
                    ))}
                  </SelectContent>
                </SelectPositioner>
              </Select>

              <Select collection={collection}>
                <SelectButton variant='secondary' placeholder='Secondary + Neutral' />
                <SelectPositioner>
                  <SelectContent>
                    {collection.items.map(skill => (
                      <SelectOption key={skill.value} item={skill}>
                        <SelectOptionText>{skill.label}</SelectOptionText>
                        <SelectOptionIndicator />
                      </SelectOption>
                    ))}
                  </SelectContent>
                </SelectPositioner>
              </Select>

              <Select collection={collection}>
                <SelectButton variant='secondary' color='brand' placeholder='Ghost + Brand' />
                <SelectPositioner>
                  <SelectContent>
                    {collection.items.map(skill => (
                      <SelectOption key={skill.value} item={skill}>
                        <SelectOptionText>{skill.label}</SelectOptionText>
                        <SelectOptionIndicator />
                      </SelectOption>
                    ))}
                  </SelectContent>
                </SelectPositioner>
              </Select>
            </HStack>

            <HStack gap={8}>
              <Select collection={collection} disabled>
                <SelectButton placeholder='Default' />
                <SelectPositioner>
                  <SelectContent>
                    {collection.items.map(skill => (
                      <SelectOption key={skill.value} item={skill}>
                        <SelectOptionText>{skill.label}</SelectOptionText>
                        <SelectOptionIndicator />
                      </SelectOption>
                    ))}
                  </SelectContent>
                </SelectPositioner>
              </Select>

              <Select collection={collection} disabled>
                <SelectButton variant='ghost' placeholder='Ghost + Neutral' />
                <SelectPositioner>
                  <SelectContent>
                    {collection.items.map(skill => (
                      <SelectOption key={skill.value} item={skill}>
                        <SelectOptionText>{skill.label}</SelectOptionText>
                        <SelectOptionIndicator />
                      </SelectOption>
                    ))}
                  </SelectContent>
                </SelectPositioner>
              </Select>

              <Select collection={collection} disabled>
                <SelectButton variant='ghost' color='brand' placeholder='Ghost + Brand' />
                <SelectPositioner>
                  <SelectContent>
                    {collection.items.map(skill => (
                      <SelectOption key={skill.value} item={skill}>
                        <SelectOptionText>{skill.label}</SelectOptionText>
                        <SelectOptionIndicator />
                      </SelectOption>
                    ))}
                  </SelectContent>
                </SelectPositioner>
              </Select>

              <Select collection={collection} disabled>
                <SelectButton variant='secondary' placeholder='Secondary + Neutral' />
                <SelectPositioner>
                  <SelectContent>
                    {collection.items.map(skill => (
                      <SelectOption key={skill.value} item={skill}>
                        <SelectOptionText>{skill.label}</SelectOptionText>
                        <SelectOptionIndicator />
                      </SelectOption>
                    ))}
                  </SelectContent>
                </SelectPositioner>
              </Select>

              <Select collection={collection} disabled>
                <SelectButton variant='secondary' color='brand' placeholder='Ghost + Brand' />
                <SelectPositioner>
                  <SelectContent>
                    {collection.items.map(skill => (
                      <SelectOption key={skill.value} item={skill}>
                        <SelectOptionText>{skill.label}</SelectOptionText>
                        <SelectOptionIndicator />
                      </SelectOption>
                    ))}
                  </SelectContent>
                </SelectPositioner>
              </Select>
            </HStack>

            <HStack gap={8}>
              <Select collection={collection} loading>
                <SelectButton placeholder='Default' />
                <SelectPositioner>
                  <SelectContent>
                    {collection.items.map(skill => (
                      <SelectOption key={skill.value} item={skill}>
                        <SelectOptionText>{skill.label}</SelectOptionText>
                        <SelectOptionIndicator />
                      </SelectOption>
                    ))}
                  </SelectContent>
                </SelectPositioner>
              </Select>

              <Select collection={collection} loading>
                <SelectButton variant='ghost' placeholder='Ghost + Neutral' />
                <SelectPositioner>
                  <SelectContent>
                    {collection.items.map(skill => (
                      <SelectOption key={skill.value} item={skill}>
                        <SelectOptionText>{skill.label}</SelectOptionText>
                        <SelectOptionIndicator />
                      </SelectOption>
                    ))}
                  </SelectContent>
                </SelectPositioner>
              </Select>

              <Select collection={collection} loading>
                <SelectButton variant='ghost' color='brand' placeholder='Ghost + Brand' />
                <SelectPositioner>
                  <SelectContent>
                    {collection.items.map(skill => (
                      <SelectOption key={skill.value} item={skill}>
                        <SelectOptionText>{skill.label}</SelectOptionText>
                        <SelectOptionIndicator />
                      </SelectOption>
                    ))}
                  </SelectContent>
                </SelectPositioner>
              </Select>

              <Select collection={collection} loading>
                <SelectButton variant='secondary' placeholder='Secondary + Neutral' />
                <SelectPositioner>
                  <SelectContent>
                    {collection.items.map(skill => (
                      <SelectOption key={skill.value} item={skill}>
                        <SelectOptionText>{skill.label}</SelectOptionText>
                        <SelectOptionIndicator />
                      </SelectOption>
                    ))}
                  </SelectContent>
                </SelectPositioner>
              </Select>

              <Select collection={collection} loading>
                <SelectButton variant='secondary' color='brand' placeholder='Ghost + Brand' />
                <SelectPositioner>
                  <SelectContent>
                    {collection.items.map(skill => (
                      <SelectOption key={skill.value} item={skill}>
                        <SelectOptionText>{skill.label}</SelectOptionText>
                        <SelectOptionIndicator />
                      </SelectOption>
                    ))}
                  </SelectContent>
                </SelectPositioner>
              </Select>
            </HStack>
          </VStack>
        </div>
      </div>
      <div data-testid='ds'>
        <p className={label}>DS</p>
        <div className='w-800'>
          <DS.VStack gap={16}>
            <DS.HStack gap={8}>
              <DS.Select collection={dsCollection}>
                <DS.SelectButton placeholder='Default' />
                <DS.SelectPositioner>
                  <DS.SelectContent>
                    {dsCollection.items.map(skill => (
                      <DS.SelectOption key={skill.value} item={skill}>
                        <DS.SelectOptionText>{skill.label}</DS.SelectOptionText>
                        <DS.SelectOptionIndicator />
                      </DS.SelectOption>
                    ))}
                  </DS.SelectContent>
                </DS.SelectPositioner>
              </DS.Select>
              <DS.Select collection={dsCollection}>
                <DS.SelectButton variant='ghost' placeholder='Ghost + Neutral' />
                <DS.SelectPositioner>
                  <DS.SelectContent>
                    {dsCollection.items.map(skill => (
                      <DS.SelectOption key={skill.value} item={skill}>
                        <DS.SelectOptionText>{skill.label}</DS.SelectOptionText>
                        <DS.SelectOptionIndicator />
                      </DS.SelectOption>
                    ))}
                  </DS.SelectContent>
                </DS.SelectPositioner>
              </DS.Select>
              <DS.Select collection={dsCollection}>
                <DS.SelectButton variant='ghost' color='brand' placeholder='Ghost + Brand' />
                <DS.SelectPositioner>
                  <DS.SelectContent>
                    {dsCollection.items.map(skill => (
                      <DS.SelectOption key={skill.value} item={skill}>
                        <DS.SelectOptionText>{skill.label}</DS.SelectOptionText>
                        <DS.SelectOptionIndicator />
                      </DS.SelectOption>
                    ))}
                  </DS.SelectContent>
                </DS.SelectPositioner>
              </DS.Select>
              <DS.Select collection={dsCollection}>
                <DS.SelectButton variant='secondary' placeholder='Secondary + Neutral' />
                <DS.SelectPositioner>
                  <DS.SelectContent>
                    {dsCollection.items.map(skill => (
                      <DS.SelectOption key={skill.value} item={skill}>
                        <DS.SelectOptionText>{skill.label}</DS.SelectOptionText>
                        <DS.SelectOptionIndicator />
                      </DS.SelectOption>
                    ))}
                  </DS.SelectContent>
                </DS.SelectPositioner>
              </DS.Select>
              <DS.Select collection={dsCollection}>
                <DS.SelectButton variant='secondary' color='brand' placeholder='Ghost + Brand' />
                <DS.SelectPositioner>
                  <DS.SelectContent>
                    {dsCollection.items.map(skill => (
                      <DS.SelectOption key={skill.value} item={skill}>
                        <DS.SelectOptionText>{skill.label}</DS.SelectOptionText>
                        <DS.SelectOptionIndicator />
                      </DS.SelectOption>
                    ))}
                  </DS.SelectContent>
                </DS.SelectPositioner>
              </DS.Select>
            </DS.HStack>
            <DS.HStack gap={8}>
              <DS.Select collection={dsCollection} disabled>
                <DS.SelectButton placeholder='Default' />
                <DS.SelectPositioner>
                  <DS.SelectContent>
                    {dsCollection.items.map(skill => (
                      <DS.SelectOption key={skill.value} item={skill}>
                        <DS.SelectOptionText>{skill.label}</DS.SelectOptionText>
                        <DS.SelectOptionIndicator />
                      </DS.SelectOption>
                    ))}
                  </DS.SelectContent>
                </DS.SelectPositioner>
              </DS.Select>
              <DS.Select collection={dsCollection} disabled>
                <DS.SelectButton variant='ghost' placeholder='Ghost + Neutral' />
                <DS.SelectPositioner>
                  <DS.SelectContent>
                    {dsCollection.items.map(skill => (
                      <DS.SelectOption key={skill.value} item={skill}>
                        <DS.SelectOptionText>{skill.label}</DS.SelectOptionText>
                        <DS.SelectOptionIndicator />
                      </DS.SelectOption>
                    ))}
                  </DS.SelectContent>
                </DS.SelectPositioner>
              </DS.Select>
              <DS.Select collection={dsCollection} disabled>
                <DS.SelectButton variant='ghost' color='brand' placeholder='Ghost + Brand' />
                <DS.SelectPositioner>
                  <DS.SelectContent>
                    {dsCollection.items.map(skill => (
                      <DS.SelectOption key={skill.value} item={skill}>
                        <DS.SelectOptionText>{skill.label}</DS.SelectOptionText>
                        <DS.SelectOptionIndicator />
                      </DS.SelectOption>
                    ))}
                  </DS.SelectContent>
                </DS.SelectPositioner>
              </DS.Select>
              <DS.Select collection={dsCollection} disabled>
                <DS.SelectButton variant='secondary' placeholder='Secondary + Neutral' />
                <DS.SelectPositioner>
                  <DS.SelectContent>
                    {dsCollection.items.map(skill => (
                      <DS.SelectOption key={skill.value} item={skill}>
                        <DS.SelectOptionText>{skill.label}</DS.SelectOptionText>
                        <DS.SelectOptionIndicator />
                      </DS.SelectOption>
                    ))}
                  </DS.SelectContent>
                </DS.SelectPositioner>
              </DS.Select>
              <DS.Select collection={dsCollection} disabled>
                <DS.SelectButton variant='secondary' color='brand' placeholder='Ghost + Brand' />
                <DS.SelectPositioner>
                  <DS.SelectContent>
                    {dsCollection.items.map(skill => (
                      <DS.SelectOption key={skill.value} item={skill}>
                        <DS.SelectOptionText>{skill.label}</DS.SelectOptionText>
                        <DS.SelectOptionIndicator />
                      </DS.SelectOption>
                    ))}
                  </DS.SelectContent>
                </DS.SelectPositioner>
              </DS.Select>
            </DS.HStack>
            <DS.HStack gap={8}>
              <DS.Select collection={dsCollection} loading>
                <DS.SelectButton placeholder='Default' />
                <DS.SelectPositioner>
                  <DS.SelectContent>
                    {dsCollection.items.map(skill => (
                      <DS.SelectOption key={skill.value} item={skill}>
                        <DS.SelectOptionText>{skill.label}</DS.SelectOptionText>
                        <DS.SelectOptionIndicator />
                      </DS.SelectOption>
                    ))}
                  </DS.SelectContent>
                </DS.SelectPositioner>
              </DS.Select>
              <DS.Select collection={dsCollection} loading>
                <DS.SelectButton variant='ghost' placeholder='Ghost + Neutral' />
                <DS.SelectPositioner>
                  <DS.SelectContent>
                    {dsCollection.items.map(skill => (
                      <DS.SelectOption key={skill.value} item={skill}>
                        <DS.SelectOptionText>{skill.label}</DS.SelectOptionText>
                        <DS.SelectOptionIndicator />
                      </DS.SelectOption>
                    ))}
                  </DS.SelectContent>
                </DS.SelectPositioner>
              </DS.Select>
              <DS.Select collection={dsCollection} loading>
                <DS.SelectButton variant='ghost' color='brand' placeholder='Ghost + Brand' />
                <DS.SelectPositioner>
                  <DS.SelectContent>
                    {dsCollection.items.map(skill => (
                      <DS.SelectOption key={skill.value} item={skill}>
                        <DS.SelectOptionText>{skill.label}</DS.SelectOptionText>
                        <DS.SelectOptionIndicator />
                      </DS.SelectOption>
                    ))}
                  </DS.SelectContent>
                </DS.SelectPositioner>
              </DS.Select>
              <DS.Select collection={dsCollection} loading>
                <DS.SelectButton variant='secondary' placeholder='Secondary + Neutral' />
                <DS.SelectPositioner>
                  <DS.SelectContent>
                    {dsCollection.items.map(skill => (
                      <DS.SelectOption key={skill.value} item={skill}>
                        <DS.SelectOptionText>{skill.label}</DS.SelectOptionText>
                        <DS.SelectOptionIndicator />
                      </DS.SelectOption>
                    ))}
                  </DS.SelectContent>
                </DS.SelectPositioner>
              </DS.Select>
              <DS.Select collection={dsCollection} loading>
                <DS.SelectButton variant='secondary' color='brand' placeholder='Ghost + Brand' />
                <DS.SelectPositioner>
                  <DS.SelectContent>
                    {dsCollection.items.map(skill => (
                      <DS.SelectOption key={skill.value} item={skill}>
                        <DS.SelectOptionText>{skill.label}</DS.SelectOptionText>
                        <DS.SelectOptionIndicator />
                      </DS.SelectOption>
                    ))}
                  </DS.SelectContent>
                </DS.SelectPositioner>
              </DS.Select>
            </DS.HStack>
          </DS.VStack>
        </div>
      </div>
    </DS.VStack>
  );
};

/**
 * `multiple` collects several answers; `SelectInput` shows them as chips that fold into "+N" when
 * they no longer fit.
 */
export const Multiple: Story = () => {
  const collection = createListCollection({ items: skillsWithoutIcons });
  // DS: Multiple (from components/Select/Select.stories.tsx)
  const dsCollection = DS.createListCollection({
    items: dsSkillsWithoutIcons,
  });

  return (
    <DS.VStack gap={32}>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
        <VStack>
          <div className='w-400'>
            <Select collection={collection} multiple defaultValue={manySkills}>
              <SelectInput />
              <SelectPositioner>
                <SelectContent>
                  {collection.items.map(skill => (
                    <SelectOption key={skill.value} item={skill}>
                      <SelectOptionText>{skill.label}</SelectOptionText>
                      <SelectOptionIndicator />
                    </SelectOption>
                  ))}
                </SelectContent>
              </SelectPositioner>
            </Select>
          </div>

          <div className='w-400'>
            <Select collection={collection} multiple invalid defaultValue={manySkills}>
              <SelectInput />
              <SelectPositioner>
                <SelectContent>
                  {collection.items.map(skill => (
                    <SelectOption key={skill.value} item={skill}>
                      <SelectOptionText>{skill.label}</SelectOptionText>
                      <SelectOptionIndicator />
                    </SelectOption>
                  ))}
                </SelectContent>
              </SelectPositioner>
            </Select>
          </div>

          <div className='w-400'>
            <Select collection={collection} multiple disabled defaultValue={manySkills}>
              <SelectInput />
              <SelectPositioner>
                <SelectContent>
                  {collection.items.map(skill => (
                    <SelectOption key={skill.value} item={skill}>
                      <SelectOptionText>{skill.label}</SelectOptionText>
                      <SelectOptionIndicator />
                    </SelectOption>
                  ))}
                </SelectContent>
              </SelectPositioner>
            </Select>
          </div>
        </VStack>
      </div>
      <div data-testid='ds'>
        <p className={label}>DS</p>
        <DS.VStack>
          <div className='w-400'>
            <DS.Select
              collection={dsCollection}
              multiple
              defaultValue={['react', 'vue', 'angular', 'nodejs', 'python', 'java', 'typescript']}
            >
              <DS.SelectInput />
              <DS.SelectPositioner>
                <DS.SelectContent>
                  {dsCollection.items.map(skill => (
                    <DS.SelectOption key={skill.value} item={skill}>
                      <DS.SelectOptionText>{skill.label}</DS.SelectOptionText>
                      <DS.SelectOptionIndicator />
                    </DS.SelectOption>
                  ))}
                </DS.SelectContent>
              </DS.SelectPositioner>
            </DS.Select>
          </div>
          <div className='w-400'>
            <DS.Select
              collection={dsCollection}
              multiple
              invalid
              defaultValue={['react', 'vue', 'angular', 'nodejs', 'python', 'java', 'typescript']}
            >
              <DS.SelectInput />
              <DS.SelectPositioner>
                <DS.SelectContent>
                  {dsCollection.items.map(skill => (
                    <DS.SelectOption key={skill.value} item={skill}>
                      <DS.SelectOptionText>{skill.label}</DS.SelectOptionText>
                      <DS.SelectOptionIndicator />
                    </DS.SelectOption>
                  ))}
                </DS.SelectContent>
              </DS.SelectPositioner>
            </DS.Select>
          </div>
          <div className='w-400'>
            <DS.Select
              collection={dsCollection}
              multiple
              disabled
              defaultValue={['react', 'vue', 'angular', 'nodejs', 'python', 'java', 'typescript']}
            >
              <DS.SelectInput />
              <DS.SelectPositioner>
                <DS.SelectContent>
                  {dsCollection.items.map(skill => (
                    <DS.SelectOption key={skill.value} item={skill}>
                      <DS.SelectOptionText>{skill.label}</DS.SelectOptionText>
                      <DS.SelectOptionIndicator />
                    </DS.SelectOption>
                  ))}
                </DS.SelectContent>
              </DS.SelectPositioner>
            </DS.Select>
          </div>
        </DS.VStack>
      </div>
    </DS.VStack>
  );
};

/** Icons carry the option's identity into the chips. */
export const MultipleWithIcons: Story = () => {
  const collection = createListCollection({ items: skills });
  // DS: MultipleWithIcons (from components/Select/Select.stories.tsx)
  const dsCollection = DS.createListCollection({
    items: dsSkills,
  });

  return (
    <DS.VStack gap={32}>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
        <VStack>
          <div className='w-400'>
            <Select collection={collection} multiple defaultValue={manySkills}>
              <SelectInput />
              <SelectPositioner>
                <SelectContent>
                  {collection.items.map(({ icon: Icon, ...skill }) => (
                    <SelectOption key={skill.value} item={skill}>
                      {Icon && <Icon />}
                      <SelectOptionText>{skill.label}</SelectOptionText>
                      <SelectOptionIndicator />
                    </SelectOption>
                  ))}
                </SelectContent>
              </SelectPositioner>
            </Select>
          </div>

          <div className='w-400'>
            <Select collection={collection} multiple invalid defaultValue={manySkills}>
              <SelectInput />
              <SelectPositioner>
                <SelectContent>
                  {collection.items.map(({ icon: Icon, ...skill }) => (
                    <SelectOption key={skill.value} item={skill}>
                      {Icon && <Icon />}
                      <SelectOptionText>{skill.label}</SelectOptionText>
                      <SelectOptionIndicator />
                    </SelectOption>
                  ))}
                </SelectContent>
              </SelectPositioner>
            </Select>
          </div>

          <div className='w-400'>
            <Select collection={collection} multiple disabled defaultValue={manySkills}>
              <SelectInput />
              <SelectPositioner>
                <SelectContent>
                  {collection.items.map(({ icon: Icon, ...skill }) => (
                    <SelectOption key={skill.value} item={skill}>
                      {Icon && <Icon />}
                      <SelectOptionText>{skill.label}</SelectOptionText>
                      <SelectOptionIndicator />
                    </SelectOption>
                  ))}
                </SelectContent>
              </SelectPositioner>
            </Select>
          </div>
        </VStack>
      </div>
      <div data-testid='ds'>
        <p className={label}>DS</p>
        <DS.VStack>
          <div className='w-400'>
            <DS.Select
              collection={dsCollection}
              multiple
              defaultValue={['react', 'vue', 'angular', 'nodejs', 'python', 'java', 'typescript']}
            >
              <DS.SelectInput />
              <DS.SelectPositioner>
                <DS.SelectContent>
                  {dsCollection.items.map(skill => {
                    const { icon: Icon } = skill;
                    return (
                      <DS.SelectOption key={skill.value} item={skill}>
                        {Icon && <Icon />}
                        <DS.SelectOptionText>{skill.label}</DS.SelectOptionText>
                        <DS.SelectOptionIndicator />
                      </DS.SelectOption>
                    );
                  })}
                </DS.SelectContent>
              </DS.SelectPositioner>
            </DS.Select>
          </div>
          <div className='w-400'>
            <DS.Select
              collection={dsCollection}
              multiple
              invalid
              defaultValue={['react', 'vue', 'angular', 'nodejs', 'python', 'java', 'typescript']}
            >
              <DS.SelectInput />
              <DS.SelectPositioner>
                <DS.SelectContent>
                  {dsCollection.items.map(skill => {
                    const { icon: Icon } = skill;
                    return (
                      <DS.SelectOption key={skill.value} item={skill}>
                        {Icon && <Icon />}
                        <DS.SelectOptionText>{skill.label}</DS.SelectOptionText>
                        <DS.SelectOptionIndicator />
                      </DS.SelectOption>
                    );
                  })}
                </DS.SelectContent>
              </DS.SelectPositioner>
            </DS.Select>
          </div>
          <div className='w-400'>
            <DS.Select
              collection={dsCollection}
              multiple
              disabled
              defaultValue={['react', 'vue', 'angular', 'nodejs', 'python', 'java', 'typescript']}
            >
              <DS.SelectInput />
              <DS.SelectPositioner>
                <DS.SelectContent>
                  {dsCollection.items.map(skill => {
                    const { icon: Icon } = skill;
                    return (
                      <DS.SelectOption key={skill.value} item={skill}>
                        {Icon && <Icon />}
                        <DS.SelectOptionText>{skill.label}</DS.SelectOptionText>
                        <DS.SelectOptionIndicator />
                      </DS.SelectOption>
                    );
                  })}
                </DS.SelectContent>
              </DS.SelectPositioner>
            </DS.Select>
          </div>
        </DS.VStack>
      </div>
    </DS.VStack>
  );
};

/** `SelectGroup` with `SelectGroupLabel` splits the list into named sections. */
export const Grouped: Story = () => {
  const collection = createListCollection({
    items: skillsWithoutIcons,
    groupBy: item => item.category ?? '',
  });
  // DS: Grouped (from components/Select/Select.stories.tsx)
  const dsCollection = DS.createListCollection({
    items: dsSkillsWithoutIcons,
    groupBy: item => item.category ?? '',
  });

  return (
    <DS.VStack gap={32}>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
        <Select collection={collection}>
          <SelectButton />
          <SelectPositioner>
            <SelectContent>
              {collection.group().map(([category, group], index) => (
                <SelectGroup key={category}>
                  <SelectGroupLabel>
                    {category}
                    {index === 0 && <SelectClearTrigger>Clear all</SelectClearTrigger>}
                  </SelectGroupLabel>
                  {group.map(skill => (
                    <SelectOption key={skill.value} item={skill}>
                      <SelectOptionText>{skill.label}</SelectOptionText>
                      <SelectOptionIndicator />
                    </SelectOption>
                  ))}
                </SelectGroup>
              ))}
            </SelectContent>
          </SelectPositioner>
        </Select>
      </div>
      <div data-testid='ds'>
        <p className={label}>DS</p>
        <DS.Select collection={dsCollection}>
          <DS.SelectButton />
          <DS.SelectPositioner>
            <DS.SelectContent>
              {dsCollection.group().map(([category, group], index) => (
                <DS.SelectGroup key={category}>
                  <DS.SelectGroupLabel>
                    {category}
                    {index === 0 && <DS.SelectClearTrigger>Clear all</DS.SelectClearTrigger>}
                  </DS.SelectGroupLabel>
                  {group.map(skill => (
                    <DS.SelectOption key={skill.value} item={skill}>
                      <DS.SelectOptionText>{skill.label}</DS.SelectOptionText>
                      <DS.SelectOptionIndicator />
                    </DS.SelectOption>
                  ))}
                </DS.SelectGroup>
              ))}
            </DS.SelectContent>
          </DS.SelectPositioner>
        </DS.Select>
      </div>
    </DS.VStack>
  );
};

/** The whole control is out, trigger included. */
export const Disabled: Story = () => {
  const collection = createListCollection({ items: skills });
  // DS: Disabled (from components/Select/Select.stories.tsx)
  const dsCollection = DS.createListCollection({
    items: dsSkills,
  });

  return (
    <DS.VStack gap={32}>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
        <Select collection={collection} disabled>
          <SelectButton />
          <SelectPositioner>
            <SelectContent>
              {collection.items.map(skill => (
                <SelectOption key={skill.value} item={skill}>
                  <SelectOptionText>{skill.label}</SelectOptionText>
                  <SelectOptionIndicator />
                </SelectOption>
              ))}
            </SelectContent>
          </SelectPositioner>
        </Select>
      </div>
      <div data-testid='ds'>
        <p className={label}>DS</p>
        <DS.Select collection={dsCollection} disabled>
          <DS.SelectButton />
          <DS.SelectPositioner>
            <DS.SelectContent>
              {dsCollection.items.map(skill => (
                <DS.SelectOption key={skill.value} item={skill}>
                  <DS.SelectOptionText>{skill.label}</DS.SelectOptionText>
                  <DS.SelectOptionIndicator />
                </DS.SelectOption>
              ))}
            </DS.SelectContent>
          </DS.SelectPositioner>
        </DS.Select>
      </div>
    </DS.VStack>
  );
};

/** `loading` on the root: a spinner in the trigger, which still opens. */
export const Loading: Story = () => {
  const collection = createListCollection({ items: skills });
  // DS: Loading (from components/Select/Select.stories.tsx)
  const dsCollection = DS.createListCollection({
    items: dsSkills,
  });

  return (
    <DS.VStack gap={32}>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
        <Select collection={collection} loading>
          <SelectButton />
          <SelectPositioner>
            <SelectContent>
              {collection.items.map(skill => (
                <SelectOption key={skill.value} item={skill}>
                  <SelectOptionText>{skill.label}</SelectOptionText>
                  <SelectOptionIndicator />
                </SelectOption>
              ))}
            </SelectContent>
          </SelectPositioner>
        </Select>
      </div>
      <div data-testid='ds'>
        <p className={label}>DS</p>
        <DS.Select collection={dsCollection} loading>
          <DS.SelectButton />
          <DS.SelectPositioner>
            <DS.SelectContent>
              {dsCollection.items.map(skill => (
                <DS.SelectOption key={skill.value} item={skill}>
                  <DS.SelectOptionText>{skill.label}</DS.SelectOptionText>
                  <DS.SelectOptionIndicator />
                </DS.SelectOption>
              ))}
            </DS.SelectContent>
          </DS.SelectPositioner>
        </DS.Select>
      </div>
    </DS.VStack>
  );
};

/** `SelectInput`: a field-shaped trigger, plain, invalid and disabled. */
export const WithSelectInput: Story = () => {
  const collection = createListCollection({ items: skills });
  // DS: WithSelectInput (from components/Select/Select.stories.tsx)
  const dsCollection = DS.createListCollection({
    items: dsSkills,
  });

  return (
    <DS.VStack gap={32}>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
        <div className='w-300'>
          <VStack align='stretch'>
            <Select collection={collection}>
              <SelectInput />
              <SelectPositioner>
                <SelectContent>
                  {collection.items.map(skill => (
                    <SelectOption key={skill.value} item={skill}>
                      <SelectOptionText>{skill.label}</SelectOptionText>
                      <SelectOptionIndicator />
                    </SelectOption>
                  ))}
                </SelectContent>
              </SelectPositioner>
            </Select>

            <Select collection={collection} invalid>
              <SelectInput />
              <SelectPositioner>
                <SelectContent>
                  {collection.items.map(skill => (
                    <SelectOption key={skill.value} item={skill}>
                      <SelectOptionText>{skill.label}</SelectOptionText>
                      <SelectOptionIndicator />
                    </SelectOption>
                  ))}
                </SelectContent>
              </SelectPositioner>
            </Select>

            <Select collection={collection} disabled>
              <SelectInput />
              <SelectPositioner>
                <SelectContent>
                  {collection.items.map(skill => (
                    <SelectOption key={skill.value} item={skill}>
                      <SelectOptionText>{skill.label}</SelectOptionText>
                      <SelectOptionIndicator />
                    </SelectOption>
                  ))}
                </SelectContent>
              </SelectPositioner>
            </Select>
          </VStack>
        </div>
      </div>
      <div data-testid='ds'>
        <p className={label}>DS</p>
        <div className='w-300'>
          <DS.VStack align='stretch'>
            <DS.Select collection={dsCollection}>
              <DS.SelectInput />
              <DS.SelectPositioner>
                <DS.SelectContent>
                  {dsCollection.items.map(skill => (
                    <DS.SelectOption key={skill.value} item={skill}>
                      <DS.SelectOptionText>{skill.label}</DS.SelectOptionText>
                      <DS.SelectOptionIndicator />
                    </DS.SelectOption>
                  ))}
                </DS.SelectContent>
              </DS.SelectPositioner>
            </DS.Select>
            <DS.Select collection={dsCollection} invalid>
              <DS.SelectInput />
              <DS.SelectPositioner>
                <DS.SelectContent>
                  {dsCollection.items.map(skill => (
                    <DS.SelectOption key={skill.value} item={skill}>
                      <DS.SelectOptionText>{skill.label}</DS.SelectOptionText>
                      <DS.SelectOptionIndicator />
                    </DS.SelectOption>
                  ))}
                </DS.SelectContent>
              </DS.SelectPositioner>
            </DS.Select>
            <DS.Select collection={dsCollection} disabled>
              <DS.SelectInput />
              <DS.SelectPositioner>
                <DS.SelectContent>
                  {dsCollection.items.map(skill => (
                    <DS.SelectOption key={skill.value} item={skill}>
                      <DS.SelectOptionText>{skill.label}</DS.SelectOptionText>
                      <DS.SelectOptionIndicator />
                    </DS.SelectOption>
                  ))}
                </DS.SelectContent>
              </DS.SelectPositioner>
            </DS.Select>
          </DS.VStack>
        </div>
      </div>
    </DS.VStack>
  );
};

/** `SelectSeparator` after the fourth option. */
export const WithSeparator: Story = () => {
  const collection = createListCollection({ items: skills });
  // DS: WithSeparator (from components/Select/Select.stories.tsx)
  const dsCollection = DS.createListCollection({
    items: dsSkills,
  });

  return (
    <DS.VStack gap={32}>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
        <div className='w-300'>
          <Select collection={collection}>
            <SelectButton />
            <SelectPositioner>
              <SelectContent>
                {collection.items.map((skill, index) => (
                  <Fragment key={skill.value}>
                    <SelectOption item={skill}>
                      <SelectOptionText>{skill.label}</SelectOptionText>
                      <SelectOptionIndicator />
                    </SelectOption>

                    {index === 3 && <SelectSeparator />}
                  </Fragment>
                ))}
              </SelectContent>
            </SelectPositioner>
          </Select>
        </div>
      </div>
      <div data-testid='ds'>
        <p className={label}>DS</p>
        <div className='w-300'>
          <DS.Select collection={dsCollection}>
            <DS.SelectButton />
            <DS.SelectPositioner>
              <DS.SelectContent>
                {dsCollection.items.map((skill, index) => (
                  <Fragment key={skill.value}>
                    <DS.SelectOption item={skill}>
                      <DS.SelectOptionText>{skill.label}</DS.SelectOptionText>
                      <DS.SelectOptionIndicator />
                    </DS.SelectOption>
                    {index === 3 && <DS.SelectSeparator />}
                  </Fragment>
                ))}
              </DS.SelectContent>
            </DS.SelectPositioner>
          </DS.Select>
        </div>
      </div>
    </DS.VStack>
  );
};

/** An icon in each option. */
export const WithIcons: Story = () => {
  const collection = createListCollection({ items: skills });
  // DS: WithIcons (from components/Select/Select.stories.tsx)
  const dsCollection = DS.createListCollection({
    items: dsSkills,
  });

  return (
    <DS.VStack gap={32}>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
        <div className='w-300'>
          <Select collection={collection}>
            <SelectButton />
            <SelectPositioner>
              <SelectContent>
                {collection.items.map(({ icon: Icon, ...skill }) => (
                  <SelectOption key={skill.value} item={skill}>
                    {Icon && <Icon />}
                    <SelectOptionText>{skill.label}</SelectOptionText>
                    <SelectOptionIndicator />
                  </SelectOption>
                ))}
              </SelectContent>
            </SelectPositioner>
          </Select>
        </div>
      </div>
      <div data-testid='ds'>
        <p className={label}>DS</p>
        <div className='w-300'>
          <DS.Select collection={dsCollection}>
            <DS.SelectButton />
            <DS.SelectPositioner>
              <DS.SelectContent>
                {dsCollection.items.map(({ icon: Icon, ...skill }) => (
                  <DS.SelectOption key={skill.value} item={skill}>
                    {Icon && <Icon />}
                    <DS.SelectOptionText>{skill.label}</DS.SelectOptionText>
                    <DS.SelectOptionIndicator />
                  </DS.SelectOption>
                ))}
              </DS.SelectContent>
            </DS.SelectPositioner>
          </DS.Select>
        </div>
      </div>
    </DS.VStack>
  );
};

const agents: SelectDataItem[] = [
  { label: 'Radar', value: 'radar', leading: <AgentGlyph agent='radar' size={20} /> },
  { label: 'Sift', value: 'sift', leading: <AgentGlyph agent='sift' size={20} /> },
  { label: 'Tune', value: 'tune', leading: <AgentGlyph agent='tune' size={20} /> },
  { label: 'Trim', value: 'trim', leading: <AgentGlyph agent='trim' size={20} /> },
  { label: 'Lens', value: 'lens', leading: <AgentGlyph agent='lens' size={20} /> },
  { label: 'Bard', value: 'bard', leading: <AgentGlyph agent='bard' size={20} /> },
];

const dsAgents: DS.SelectDataItem[] = [
  { label: 'Radar', value: 'radar', leading: <DS.AgentGlyph agent='radar' size={20} /> },
  { label: 'Sift', value: 'sift', leading: <DS.AgentGlyph agent='sift' size={20} /> },
  { label: 'Tune', value: 'tune', leading: <DS.AgentGlyph agent='tune' size={20} /> },
  { label: 'Trim', value: 'trim', leading: <DS.AgentGlyph agent='trim' size={20} /> },
  { label: 'Lens', value: 'lens', leading: <DS.AgentGlyph agent='lens' size={20} /> },
  { label: 'Bard', value: 'bard', leading: <DS.AgentGlyph agent='bard' size={20} /> },
];

/** An agent's `AgentGlyph` as the item's `leading`, in the option and the trigger. */
export const WithAgents: Story = () => {
  const collection = createListCollection({ items: agents });
  // DS: WithAgents (from components/Select/Select.stories.tsx)
  const dsCollection = DS.createListCollection({
    items: dsAgents,
  });

  return (
    <DS.VStack gap={32}>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
        <div className='w-300'>
          <Select collection={collection} defaultValue='radar' data-testid='agent-select'>
            <SelectButton />
            <SelectPositioner>
              <SelectContent>
                {collection.items.map(agent => (
                  <SelectOption key={agent.value} item={agent}>
                    {agent.leading}
                    <SelectOptionText>{agent.label}</SelectOptionText>
                    <SelectOptionIndicator />
                  </SelectOption>
                ))}
              </SelectContent>
            </SelectPositioner>
          </Select>
        </div>
      </div>
      <div data-testid='ds'>
        <p className={label}>DS</p>
        <div className='w-300'>
          <DS.Select collection={dsCollection} defaultValue={['radar']} data-testid='agent-select'>
            <DS.SelectButton />
            <DS.SelectPositioner>
              <DS.SelectContent>
                {dsCollection.items.map(agent => (
                  <DS.SelectOption key={agent.value} item={agent}>
                    {agent.leading}
                    <DS.SelectOptionText>{agent.label}</DS.SelectOptionText>
                    <DS.SelectOptionIndicator />
                  </DS.SelectOption>
                ))}
              </DS.SelectContent>
            </DS.SelectPositioner>
          </DS.Select>
        </div>
      </div>
    </DS.VStack>
  );
};

/**
 * `SelectFooter` below the scrolling list. Its buttons do nothing, as the DS story's; `ApplyFlat`
 * wires Apply and Cancel.
 */
export const WithFooter: Story = () => {
  const collection = createListCollection({
    items: skillsWithoutIcons,
    groupBy: item => item.category ?? '',
  });
  // DS: WithFooter (from components/Select/Select.stories.tsx)
  const dsCollection = DS.createListCollection({
    items: dsSkillsWithoutIcons,
    groupBy: item => item.category ?? '',
  });

  return (
    <DS.VStack gap={32}>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
        <div className='w-300'>
          <Select collection={collection}>
            <SelectButton />
            <SelectPositioner>
              <SelectContent>
                {collection.group().map(([category, group], index) => (
                  <SelectGroup key={category}>
                    <SelectGroupLabel>
                      {category}
                      {index === 0 && <SelectClearTrigger>Clear all</SelectClearTrigger>}
                    </SelectGroupLabel>
                    {group.map(skill => (
                      <SelectOption key={skill.value} item={skill}>
                        <SelectOptionText>{skill.label}</SelectOptionText>
                        {skill.description && (
                          <SelectOptionDescription>{skill.description}</SelectOptionDescription>
                        )}
                        <SelectOptionIndicator />
                      </SelectOption>
                    ))}
                  </SelectGroup>
                ))}
              </SelectContent>

              <SelectFooter>
                <HStack justify='between'>
                  <Button variant='ghost' color='neutral' size='small'>
                    <SquareArrowOutUpRight />
                    See all
                  </Button>

                  <HStack justify='end'>
                    <Button variant='ghost' color='neutral' size='small'>
                      Cancel
                    </Button>

                    <Button variant='primary' color='brand' size='small'>
                      Apply
                    </Button>
                  </HStack>
                </HStack>
              </SelectFooter>
            </SelectPositioner>
          </Select>
        </div>
      </div>
      <div data-testid='ds'>
        <p className={label}>DS</p>
        <div className='w-300'>
          <DS.Select collection={dsCollection}>
            <DS.SelectButton />
            <DS.SelectPositioner>
              <DS.SelectContent>
                {dsCollection.group().map(([category, group], index) => (
                  <DS.SelectGroup key={category}>
                    <DS.SelectGroupLabel>
                      {category}
                      {index === 0 && <DS.SelectClearTrigger>Clear all</DS.SelectClearTrigger>}
                    </DS.SelectGroupLabel>
                    {group.map(skill => (
                      <DS.SelectOption key={skill.value} item={skill}>
                        <DS.SelectOptionText>{skill.label}</DS.SelectOptionText>
                        {skill.description && (
                          <DS.SelectOptionDescription>
                            {skill.description}
                          </DS.SelectOptionDescription>
                        )}
                        <DS.SelectOptionIndicator />
                      </DS.SelectOption>
                    ))}
                  </DS.SelectGroup>
                ))}
              </DS.SelectContent>
              <DS.SelectFooter>
                <DS.HStack justify='between'>
                  <DS.Button variant='ghost' color='neutral' size='small'>
                    <SquareArrowOutUpRight />
                    See all
                  </DS.Button>
                  <DS.HStack justify='end'>
                    <DS.Button variant='ghost' color='neutral' size='small'>
                      Cancel
                    </DS.Button>
                    <DS.Button variant='primary' color='brand' size='small'>
                      Apply
                    </DS.Button>
                  </DS.HStack>
                </DS.HStack>
              </DS.SelectFooter>
            </DS.SelectPositioner>
          </DS.Select>
        </div>
      </div>
    </DS.VStack>
  );
};

/** `SelectSearchInput` with `useSelectSearch`, plus `SelectEmptyState` when nothing matches. */
export const WithSearch: Story = () => {
  const collection = createListCollection({
    items: skillsWithoutIcons,
    groupBy: item => item.category ?? '',
    itemToString: item => item.label,
  });

  const { searchValue, onSearchChange, filteredCollection } = useSelectSearch(collection);
  // DS: WithSearch (from components/Select/Select.stories.tsx)
  const dsCollection = DS.createListCollection({
    items: dsSkillsWithoutIcons,
    groupBy: item => item.category ?? '',
    itemToString: item => item.label,
  });
  const {
    searchValue: dsSearchValue,
    onSearchChange: dsOnSearchChange,
    filteredCollection: dsFilteredCollection,
  } = DS.useSelectSearch(dsCollection);

  return (
    <DS.VStack gap={32}>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
        <div className='w-300'>
          <Select collection={filteredCollection} data-testid='select-with-search'>
            <SelectButton />
            <SelectPositioner>
              <SelectHeader>
                <SelectSearchInput value={searchValue} onValueChange={onSearchChange} />
              </SelectHeader>

              <SelectContent>
                {filteredCollection.size === 0 ? (
                  <SelectEmptyState description={`No results for "${searchValue}"`} />
                ) : (
                  filteredCollection.group().map(([category, group], index) => (
                    <SelectGroup key={category}>
                      <SelectGroupLabel>
                        {category}
                        {index === 0 && <SelectClearTrigger>Clear all</SelectClearTrigger>}
                      </SelectGroupLabel>
                      {group.map(skill => (
                        <SelectOption key={skill.value} item={skill}>
                          <SelectOptionText>{skill.label}</SelectOptionText>
                          {skill.description && (
                            <SelectOptionDescription>{skill.description}</SelectOptionDescription>
                          )}
                          <SelectOptionIndicator />
                        </SelectOption>
                      ))}
                    </SelectGroup>
                  ))
                )}
              </SelectContent>

              <SelectFooter>
                <HStack justify='between'>
                  <Button variant='ghost' color='neutral' size='small'>
                    <SquareArrowOutUpRight />
                    See all
                  </Button>

                  <HStack justify='end'>
                    <Button variant='ghost' color='neutral' size='small'>
                      Cancel
                    </Button>

                    <Button variant='primary' color='brand' size='small'>
                      Apply
                    </Button>
                  </HStack>
                </HStack>
              </SelectFooter>
            </SelectPositioner>
          </Select>
        </div>
      </div>
      <div data-testid='ds'>
        <p className={label}>DS</p>
        <div className='w-300'>
          <DS.Select collection={dsFilteredCollection} data-testid='select-with-search'>
            <DS.SelectButton />
            <DS.SelectPositioner>
              <DS.SelectHeader>
                <DS.SelectSearchInput value={dsSearchValue} onChange={dsOnSearchChange} />
              </DS.SelectHeader>
              <DS.SelectContent>
                {dsFilteredCollection.size === 0 ? (
                  <DS.SelectEmptyState description={`No results for "${dsSearchValue}"`} />
                ) : (
                  dsFilteredCollection.group().map(([category, group], index) => (
                    <DS.SelectGroup key={category}>
                      <DS.SelectGroupLabel>
                        {category}
                        {index === 0 && <DS.SelectClearTrigger>Clear all</DS.SelectClearTrigger>}
                      </DS.SelectGroupLabel>
                      {group.map(skill => (
                        <DS.SelectOption key={skill.value} item={skill}>
                          <DS.SelectOptionText>{skill.label}</DS.SelectOptionText>
                          {skill.description && (
                            <DS.SelectOptionDescription>
                              {skill.description}
                            </DS.SelectOptionDescription>
                          )}
                          <DS.SelectOptionIndicator />
                        </DS.SelectOption>
                      ))}
                    </DS.SelectGroup>
                  ))
                )}
              </DS.SelectContent>
              <DS.SelectFooter>
                <DS.HStack justify='between'>
                  <DS.Button variant='ghost' color='neutral' size='small'>
                    <SquareArrowOutUpRight />
                    See all
                  </DS.Button>
                  <DS.HStack justify='end'>
                    <DS.Button variant='ghost' color='neutral' size='small'>
                      Cancel
                    </DS.Button>
                    <DS.Button variant='primary' color='brand' size='small'>
                      Apply
                    </DS.Button>
                  </DS.HStack>
                </DS.HStack>
              </DS.SelectFooter>
            </DS.SelectPositioner>
          </DS.Select>
        </div>
      </div>
    </DS.VStack>
  );
};

/**
 * Inside the lab `Field`, as the DS story in the DS `Field`. The trigger is labelled by the
 * `FieldLabel` and takes the control id, so a label click opens the list, as UI SDK's. It is also
 * described by a mounted `FieldDescription` / `FieldError`, which Ark's is not (R65), and leaves
 * `aria-invalid` / `aria-required` out when false.
 */
export const WithFormField: Story = () => {
  const collection = createListCollection({ items: skillsWithoutIcons });
  // DS: WithFormField (from components/Select/Select.stories.tsx)
  const dsCollection = DS.createListCollection({
    items: dsSkillsWithoutIcons,
  });

  return (
    <DS.VStack gap={32}>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
        <div className='w-300'>
          <FieldSet>
            <Field data-testid='single-input'>
              <FieldLabel>Single with SelectInput</FieldLabel>
              <FieldContent>
                <Select collection={collection}>
                  <SelectInput />
                  <SelectPositioner>
                    <SelectContent>
                      {collection.items.map(skill => (
                        <SelectOption key={skill.value} item={skill}>
                          <SelectOptionText>{skill.label}</SelectOptionText>
                          <SelectOptionIndicator />
                        </SelectOption>
                      ))}
                    </SelectContent>
                  </SelectPositioner>
                </Select>
              </FieldContent>
            </Field>

            <Field data-testid='single-button'>
              <FieldLabel>Single with SelectButton</FieldLabel>
              <FieldContent>
                <Select collection={collection} defaultValue='react'>
                  <SelectButton />
                  <SelectPositioner>
                    <SelectContent>
                      {collection.items.map(skill => (
                        <SelectOption key={skill.value} item={skill}>
                          <SelectOptionText>{skill.label}</SelectOptionText>
                          <SelectOptionIndicator />
                        </SelectOption>
                      ))}
                    </SelectContent>
                  </SelectPositioner>
                </Select>
              </FieldContent>
            </Field>

            <Field data-testid='multiple-input'>
              <FieldLabel>Multiple with SelectInput</FieldLabel>
              <FieldContent>
                <Select collection={collection} multiple defaultValue={['react', 'vue']}>
                  <SelectInput />
                  <SelectPositioner>
                    <SelectContent>
                      {collection.items.map(skill => (
                        <SelectOption key={skill.value} item={skill}>
                          <SelectOptionText>{skill.label}</SelectOptionText>
                          <SelectOptionIndicator />
                        </SelectOption>
                      ))}
                    </SelectContent>
                  </SelectPositioner>
                </Select>
              </FieldContent>
            </Field>

            <Field data-testid='multiple-button'>
              <FieldLabel>Multiple with SelectButton</FieldLabel>
              <FieldContent>
                <Select collection={collection} multiple defaultValue={['react', 'vue', 'angular']}>
                  <SelectButton />
                  <SelectPositioner>
                    <SelectContent>
                      {collection.items.map(skill => (
                        <SelectOption key={skill.value} item={skill}>
                          <SelectOptionText>{skill.label}</SelectOptionText>
                          <SelectOptionIndicator />
                        </SelectOption>
                      ))}
                    </SelectContent>
                  </SelectPositioner>
                </Select>
              </FieldContent>
            </Field>
          </FieldSet>
        </div>
      </div>
      <div data-testid='ds'>
        <p className={label}>DS</p>
        <div className='w-300'>
          <DS.FieldSet>
            <DS.Field>
              <DS.FieldLabel>Single with SelectInput</DS.FieldLabel>
              <DS.FieldContent>
                <DS.Select collection={dsCollection}>
                  <DS.SelectInput />
                  <DS.SelectPositioner>
                    <DS.SelectContent>
                      {dsCollection.items.map(skill => (
                        <DS.SelectOption key={skill.value} item={skill}>
                          <DS.SelectOptionText>{skill.label}</DS.SelectOptionText>
                          <DS.SelectOptionIndicator />
                        </DS.SelectOption>
                      ))}
                    </DS.SelectContent>
                  </DS.SelectPositioner>
                </DS.Select>
              </DS.FieldContent>
            </DS.Field>
            <DS.Field>
              <DS.FieldLabel>Single with SelectButton</DS.FieldLabel>
              <DS.FieldContent>
                <DS.Select collection={dsCollection} defaultValue={['react']}>
                  <DS.SelectButton />
                  <DS.SelectPositioner>
                    <DS.SelectContent>
                      {dsCollection.items.map(skill => (
                        <DS.SelectOption key={skill.value} item={skill}>
                          <DS.SelectOptionText>{skill.label}</DS.SelectOptionText>
                          <DS.SelectOptionIndicator />
                        </DS.SelectOption>
                      ))}
                    </DS.SelectContent>
                  </DS.SelectPositioner>
                </DS.Select>
              </DS.FieldContent>
            </DS.Field>
            <DS.Field>
              <DS.FieldLabel>Multiple with SelectInput</DS.FieldLabel>
              <DS.FieldContent>
                <DS.Select collection={dsCollection} multiple defaultValue={['react', 'vue']}>
                  <DS.SelectInput />
                  <DS.SelectPositioner>
                    <DS.SelectContent>
                      {dsCollection.items.map(skill => (
                        <DS.SelectOption key={skill.value} item={skill}>
                          <DS.SelectOptionText>{skill.label}</DS.SelectOptionText>
                          <DS.SelectOptionIndicator />
                        </DS.SelectOption>
                      ))}
                    </DS.SelectContent>
                  </DS.SelectPositioner>
                </DS.Select>
              </DS.FieldContent>
            </DS.Field>
            <DS.Field>
              <DS.FieldLabel>Multiple with SelectButton</DS.FieldLabel>
              <DS.FieldContent>
                <DS.Select
                  collection={dsCollection}
                  multiple
                  defaultValue={['react', 'vue', 'angular']}
                >
                  <DS.SelectButton />
                  <DS.SelectPositioner>
                    <DS.SelectContent>
                      {dsCollection.items.map(skill => (
                        <DS.SelectOption key={skill.value} item={skill}>
                          <DS.SelectOptionText>{skill.label}</DS.SelectOptionText>
                          <DS.SelectOptionIndicator />
                        </DS.SelectOption>
                      ))}
                    </DS.SelectContent>
                  </DS.SelectPositioner>
                </DS.Select>
              </DS.FieldContent>
            </DS.Field>
          </DS.FieldSet>
        </div>
      </div>
    </DS.VStack>
  );
};

/** Options drawn as tags; the trigger folds the chips into "+N". */
export const WithTags: Story = () => {
  const collection = createListCollection({ items: skillsWithoutIcons });
  // DS: WithTags (from components/Select/Select.stories.tsx)
  const dsCollection = DS.createListCollection({
    items: dsSkillsWithoutIcons,
  });

  return (
    <DS.VStack gap={32}>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
        <div className='w-300'>
          <Select collection={collection} multiple defaultValue={manySkills}>
            <SelectInput />
            <SelectPositioner>
              <SelectContent>
                {collection.items.map(skill => (
                  <SelectOption key={skill.value} item={skill}>
                    <Tag>{skill.label}</Tag>
                  </SelectOption>
                ))}
              </SelectContent>
            </SelectPositioner>
          </Select>
        </div>
      </div>
      <div data-testid='ds'>
        <p className={label}>DS</p>
        <div className='w-300'>
          <DS.Select
            collection={dsCollection}
            multiple
            defaultValue={['react', 'vue', 'angular', 'nodejs', 'python', 'java', 'typescript']}
          >
            <DS.SelectInput />
            <DS.SelectPositioner>
              <DS.SelectContent>
                {dsCollection.items.map(skill => (
                  <DS.SelectOption key={skill.value} item={skill}>
                    <DS.Tag>{skill.label}</DS.Tag>
                  </DS.SelectOption>
                ))}
              </DS.SelectContent>
            </DS.SelectPositioner>
          </DS.Select>
        </div>
      </div>
    </DS.VStack>
  );
};

// FilterCascade's Default story tree, as plain items with `children`.
const regions: SelectDataItem[] = [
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

const dsRegions = DS.createFilterCascadeCollection([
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
]);

/**
 * Items with `children` and `SelectLevels`: one panel per open level. FilterCascade's Default
 * lets a branch be picked (it has no `parentLabel`); here a branch only opens its level, and
 * `NestedParentSelection` is the same state as FilterCascade's.
 */
export const Nested: Story = () => {
  const collection = createListCollection({ items: regions });

  return (
    <DS.VStack gap={32}>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
        <Select collection={collection} valueMode='path' data-testid='region'>
          <SelectFilterButton label='Region' />
          <SelectPositioner>
            <SelectLevels />
          </SelectPositioner>
        </Select>
      </div>
      {/* DS: Default (from components/FilterCascade/FilterCascade.stories.tsx) */}
      <div data-testid='ds'>
        <p className={label}>Ark (FilterCascade)</p>
        <DS.FilterCascade label='Region' collection={dsRegions} data-testid='filter-cascade'>
          <DSFilterCascade.FilterCascadeTrigger />
          <DSFilterCascade.FilterCascadeContent />
        </DS.FilterCascade>
      </div>
    </DS.VStack>
  );
};

/**
 * `multiple` with levels: each row starts with a checkbox, and a branch is indeterminate while
 * only some of its leaves are selected. FilterCascade has no `multiple`; it is here for the
 * levels' keys, pointer and layout.
 */
export const NestedMultiple: Story = () => {
  const collection = createListCollection({ items: regions });

  return (
    <DS.VStack gap={32}>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
        <Select collection={collection} multiple data-testid='region'>
          <SelectFilterButton label='Region' />
          <SelectPositioner>
            <SelectLevels />
          </SelectPositioner>
        </Select>
      </div>
      {/* DS: Default (from components/FilterCascade/FilterCascade.stories.tsx) */}
      <div data-testid='ds'>
        <p className={label}>Ark (FilterCascade)</p>
        <DS.FilterCascade label='Region' collection={dsRegions} data-testid='filter-cascade'>
          <DSFilterCascade.FilterCascadeTrigger />
          <DSFilterCascade.FilterCascadeContent />
        </DS.FilterCascade>
      </div>
    </DS.VStack>
  );
};
const policies = (count: number) =>
  count === 0 ? 'No policies' : `${count} ${count === 1 ? 'policy' : 'policies'}`;

// FilterCascade's ScopeFilter fixtures, as lab items: the Flow management Scope marker dots,
// violet · sky · teal by level.
type ScopeKind = 'organization' | 'deployment' | 'application';
interface Scope extends SelectDataItem {
  kind: ScopeKind;
  children?: Scope[];
}
const SCOPE_DOT: Record<ScopeKind, string> = {
  organization: 'bg-badge-violet-strong',
  deployment: 'bg-badge-sky-strong',
  application: 'bg-badge-teal-strong',
};
// The marker dot each scope leads with: item data, so a record, not a helper.
const SCOPE_LEADING: Record<ScopeKind, ReactNode> = {
  organization: (
    <span
      aria-hidden
      className={cn('inline-block size-6 shrink-0 rounded-full', SCOPE_DOT.organization)}
    />
  ),
  deployment: (
    <span
      aria-hidden
      className={cn('inline-block size-6 shrink-0 rounded-full', SCOPE_DOT.deployment)}
    />
  ),
  application: (
    <span
      aria-hidden
      className={cn('inline-block size-6 shrink-0 rounded-full', SCOPE_DOT.application)}
    />
  ),
};
const scopeItem = (kind: ScopeKind, value: string, label: string, count?: number): Scope => ({
  kind,
  value,
  label,
  leading: SCOPE_LEADING[kind],
  ...(count === undefined ? {} : { description: policies(count) }),
});

const organizationOnly = scopeItem('organization', 'org', 'Organization only');
const deployments: Scope[] = [
  'Production US',
  'Production EU',
  'Staging US',
  'Staging EU',
  'Sandbox',
  'QA',
  'Load test',
  'Canary',
].map((name, index) =>
  scopeItem(
    'deployment',
    name.toLowerCase().replace(/ /g, '-'),
    name,
    index % 3 === 0 ? index + 2 : 0,
  ),
);
const applicationsOf = (deployment: Scope): Scope[] =>
  ['api', 'checkout', 'mobile-gateway'].map((name, index) =>
    scopeItem('application', `${deployment.value}-${name}`, name, index === 0 ? 2 : 0),
  );
const isDeployment = (scope: Scope) => scope.kind === 'deployment';

// The ScopeFilter tree with every level loaded, for the search over all depths.
const scopes: Scope[] = [
  organizationOnly,
  ...deployments.map(deployment => ({ ...deployment, children: applicationsOf(deployment) })),
];

// The same tree as FilterCascade has it: the applications arrive a moment after a deployment is
// first highlighted.
const lazyScopes = createListCollection<Scope>({
  items: [organizationOnly, ...deployments],
  hasChildren: isDeployment,
});
const loadApplications = (deployment: Scope) =>
  new Promise<Scope[]>(resolve => setTimeout(() => resolve(applicationsOf(deployment)), 400));
const failApplications = () => Promise.reject<Scope[]>(new Error('Unavailable'));

type Kind = 'organization' | 'deployment' | 'application';

interface DsScope {
  kind: Kind;
  uid: string;
  name: string;
  policies?: number;
}

const dsOrganizationOnly: DsScope = { kind: 'organization', uid: 'org', name: 'Organization only' };

const deploymentNames = [
  'Production US',
  'Production EU',
  'Staging US',
  'Staging EU',
  'Sandbox',
  'QA',
  'Load test',
  'Canary',
];

const dsDeployments: DsScope[] = deploymentNames.map((name, index) => ({
  kind: 'deployment',
  uid: name.toLowerCase().replace(/ /g, '-'),
  name,
  policies: index % 3 === 0 ? index + 2 : 0,
}));

const DOT: Record<Kind, string> = {
  organization: 'bg-badge-violet-strong',
  deployment: 'bg-badge-sky-strong',
  application: 'bg-badge-teal-strong',
};

const dsPolicies = (count?: number) =>
  count === undefined
    ? undefined
    : count === 0
      ? 'No policies'
      : `${count} ${count === 1 ? 'policy' : 'policies'}`;

const scopeAccessors = {
  getValue: (scope: DsScope) => scope.uid,
  getLabel: (scope: DsScope) => scope.name,
  hasChildren: (scope: DsScope) => scope.kind === 'deployment',
  getIcon: (scope: DsScope) => (
    <span
      aria-hidden
      className={DS.cn('inline-block size-6 shrink-0 rounded-full', DOT[scope.kind])}
    />
  ),
  getDescription: (scope: DsScope) => dsPolicies(scope.policies),
};

const dsScopes = DS.createFilterCascadeCollection<DsScope>(
  [dsOrganizationOnly, ...dsDeployments],
  scopeAccessors,
);

const dsApplicationsOf = (deployment: DsScope): DsScope[] =>
  ['api', 'checkout', 'mobile-gateway'].map((name, index) => ({
    kind: 'application',
    uid: `${deployment.uid}-${name}`,
    name,
    policies: index === 0 ? 2 : 0,
  }));

const dsLoadApplications = (deployment: DsScope) =>
  new Promise<DsScope[]>(resolve => setTimeout(() => resolve(dsApplicationsOf(deployment)), 400));

/**
 * `useSelectSearch` on nested items: with a query the top panel lists the matches at every depth,
 * each with where it sits («Production US»). FilterCascade's ScopeFilter loads its applications
 * lazily, so before a deployment is opened its search finds only the deployments.
 */
export const NestedSearch: Story = () => {
  const collection = createListCollection({ items: scopes });
  const { searchValue, onSearchChange, filteredCollection } = useSelectSearch(collection);
  const [value, setValue] = useState<Array<string | object>>([]);

  const handleValueChange = (next: Array<string | object>) => setValue(next);
  // DS: ScopeFilter (from components/FilterCascade/FilterCascade.stories.tsx)
  const [dsValue, setDsValue] = useState<string[]>([]);
  const [showOrganization, setShowOrganization] = useState(true);
  const handleDsValueChange = (details: DS.FilterCascadeValueChangeDetails<DsScope>) =>
    setDsValue(details.value);
  const isOrganization = (item: DS.FilterCascadeEntry) =>
    item.node.value === dsOrganizationOnly.uid;
  const dsIsDeployment = (item: DS.FilterCascadeEntry) =>
    item.node.value !== dsOrganizationOnly.uid;

  return (
    <DS.VStack gap={32}>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
        <div className='flex flex-col gap-12'>
          <Select
            collection={filteredCollection}
            valueMode='path'
            value={value}
            onValueChange={handleValueChange}
            data-testid='scope'
          >
            <SelectFilterButton label='Scope'>
              <SelectFilterClear data-analytics-id='SCOPE_CLEAR' />
            </SelectFilterButton>
            <SelectPositioner>
              <SelectLevels
                header={<SelectSearchInput value={searchValue} onValueChange={onSearchChange} />}
              />
            </SelectPositioner>
          </Select>
          <code className='text-xs text-text-secondary'>value: {JSON.stringify(value)}</code>
        </div>
      </div>
      <div data-testid='ds'>
        <p className={label}>Ark (FilterCascade)</p>
        <div className='flex flex-col gap-12'>
          <DS.FilterCascade
            label='Scope'
            collection={dsScopes}
            loadChildren={dsLoadApplications}
            parentLabel='Deployment level'
            value={dsValue}
            onValueChange={handleDsValueChange}
            data-testid='filter-cascade-scope'
          >
            <DSFilterCascade.FilterCascadeTrigger>
              <DSFilterCascade.FilterCascadeClear data-analytics-id='SCOPE_CLEAR' />
            </DSFilterCascade.FilterCascadeTrigger>
            <DSFilterCascade.FilterCascadeContent>
              <DSFilterCascade.FilterCascadeSearch placeholder='Search' />
              <DS.FilterCascadeLevels>
                {level =>
                  level.depth === 0 ? (
                    <>
                      <DS.FilterCascadeItems filter={isOrganization} />
                      <DS.FilterCascadeGroupLabel>Deployments</DS.FilterCascadeGroupLabel>
                      <DS.FilterCascadeItems filter={dsIsDeployment} />
                    </>
                  ) : (
                    <>
                      <DS.FilterCascadeParentItem />
                      <DS.FilterCascadeGroupLabel>Applications</DS.FilterCascadeGroupLabel>
                      <DS.FilterCascadeItems />
                    </>
                  )
                }
              </DS.FilterCascadeLevels>
              <DS.FilterCascadeSection>
                <DS.FilterCascadeCheckboxItem
                  icon={
                    <span
                      aria-hidden
                      className='inline-block size-6 shrink-0 rounded-full bg-badge-violet-strong'
                    />
                  }
                  checked={showOrganization}
                  onCheckedChange={setShowOrganization}
                >
                  Show organization policies
                </DS.FilterCascadeCheckboxItem>
              </DS.FilterCascadeSection>
            </DSFilterCascade.FilterCascadeContent>
          </DS.FilterCascade>
          <code className='text-xs text-text-secondary'>value: {JSON.stringify(dsValue)}</code>
        </div>
      </div>
    </DS.VStack>
  );
};

/**
 * `allowParentSelection`: a branch is a value of its own (Enter or a click picks it and the popup
 * stays open), as FilterCascade's Default. `valueMode='path'` gives FilterCascade's value.
 */
export const NestedParentSelection: Story = () => {
  const collection = createListCollection({ items: regions });
  const [value, setValue] = useState<Array<string | object>>([]);

  const handleValueChange = (next: Array<string | object>) => setValue(next);

  return (
    <DS.VStack gap={32}>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
        <div className='flex flex-col gap-12'>
          <Select
            collection={collection}
            allowParentSelection
            valueMode='path'
            value={value}
            onValueChange={handleValueChange}
            data-testid='region'
          >
            <SelectFilterButton label='Region' />
            <SelectPositioner>
              <SelectLevels />
            </SelectPositioner>
          </Select>
          <code className='text-xs text-text-secondary'>value: {JSON.stringify(value)}</code>
        </div>
      </div>
      {/* DS: Default (from components/FilterCascade/FilterCascade.stories.tsx) */}
      <div data-testid='ds'>
        <p className={label}>Ark (FilterCascade)</p>
        <DS.FilterCascade label='Region' collection={dsRegions} data-testid='filter-cascade'>
          <DSFilterCascade.FilterCascadeTrigger />
          <DSFilterCascade.FilterCascadeContent />
        </DS.FilterCascade>
      </div>
    </DS.VStack>
  );
};

/**
 * FilterCascade's ScopeFilter on the engine: `loadChildren` loads a deployment's applications when
 * it is first highlighted (a skeleton meanwhile), `parentLabel` starts each next level with
 * «Deployment level», the search finds items at every loaded depth, the level render function adds
 * the group labels, and a `SelectSection` under the levels holds a toggle that never picks.
 */
export const ScopeFilter: Story = () => {
  const { searchValue, onSearchChange, filteredCollection } = useSelectSearch(lazyScopes);
  const [value, setValue] = useState<Array<string | object>>([]);
  const [showOrganization, setShowOrganization] = useState(true);
  const isOrganization = (node: PathNode) => node.value === organizationOnly.value;
  const isNotOrganization = (node: PathNode) => !isOrganization(node);

  const handleValueChange = (next: Array<string | object>) => setValue(next);
  // DS: ScopeFilter (from components/FilterCascade/FilterCascade.stories.tsx)
  const [dsValue, setDsValue] = useState<string[]>([]);
  const [dsShowOrganization, setDsShowOrganization] = useState(true);
  const handleDsValueChange = (details: DS.FilterCascadeValueChangeDetails<DsScope>) =>
    setDsValue(details.value);
  const dsIsOrganization = (item: DS.FilterCascadeEntry) =>
    item.node.value === dsOrganizationOnly.uid;
  const dsIsDeployment = (item: DS.FilterCascadeEntry) =>
    item.node.value !== dsOrganizationOnly.uid;

  return (
    <DS.VStack gap={32}>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
        <div className='flex flex-col gap-12'>
          <Select
            collection={filteredCollection}
            loadChildren={loadApplications}
            parentLabel='Deployment level'
            valueMode='path'
            value={value}
            onValueChange={handleValueChange}
            data-testid='scope'
          >
            <SelectFilterButton label='Scope'>
              <SelectFilterClear data-analytics-id='SCOPE_CLEAR' />
            </SelectFilterButton>
            <SelectPositioner>
              <SelectLevels
                header={
                  <SelectSearchInput
                    aria-label='Search Scope'
                    value={searchValue}
                    onValueChange={onSearchChange}
                  />
                }
                footer={
                  <SelectSection>
                    <SelectCheckboxItem
                      icon={
                        <span
                          aria-hidden
                          className={cn(
                            'inline-block size-6 shrink-0 rounded-full',
                            SCOPE_DOT.organization,
                          )}
                        />
                      }
                      checked={showOrganization}
                      onCheckedChange={setShowOrganization}
                    >
                      Show organization policies
                    </SelectCheckboxItem>
                  </SelectSection>
                }
              >
                {level =>
                  level.depth === 0 ? (
                    <>
                      <SelectLevelItems filter={isOrganization} />
                      <SelectLevelGroupLabel>Deployments</SelectLevelGroupLabel>
                      <SelectLevelItems filter={isNotOrganization} />
                    </>
                  ) : (
                    <>
                      <SelectLevelParentItem />
                      <SelectLevelGroupLabel>Applications</SelectLevelGroupLabel>
                      <SelectLevelItems />
                    </>
                  )
                }
              </SelectLevels>
            </SelectPositioner>
          </Select>
          <code className='text-xs text-text-secondary'>value: {JSON.stringify(value)}</code>
        </div>
      </div>
      <div data-testid='ds'>
        <p className={label}>Ark (FilterCascade)</p>
        <div className='flex flex-col gap-12'>
          <DS.FilterCascade
            label='Scope'
            collection={dsScopes}
            loadChildren={dsLoadApplications}
            parentLabel='Deployment level'
            value={dsValue}
            onValueChange={handleDsValueChange}
            data-testid='filter-cascade-scope'
          >
            <DSFilterCascade.FilterCascadeTrigger>
              <DSFilterCascade.FilterCascadeClear data-analytics-id='SCOPE_CLEAR' />
            </DSFilterCascade.FilterCascadeTrigger>
            <DSFilterCascade.FilterCascadeContent>
              <DSFilterCascade.FilterCascadeSearch placeholder='Search' />
              <DS.FilterCascadeLevels>
                {level =>
                  level.depth === 0 ? (
                    <>
                      <DS.FilterCascadeItems filter={dsIsOrganization} />
                      <DS.FilterCascadeGroupLabel>Deployments</DS.FilterCascadeGroupLabel>
                      <DS.FilterCascadeItems filter={dsIsDeployment} />
                    </>
                  ) : (
                    <>
                      <DS.FilterCascadeParentItem />
                      <DS.FilterCascadeGroupLabel>Applications</DS.FilterCascadeGroupLabel>
                      <DS.FilterCascadeItems />
                    </>
                  )
                }
              </DS.FilterCascadeLevels>
              <DS.FilterCascadeSection>
                <DS.FilterCascadeCheckboxItem
                  icon={
                    <span
                      aria-hidden
                      className='inline-block size-6 shrink-0 rounded-full bg-badge-violet-strong'
                    />
                  }
                  checked={dsShowOrganization}
                  onCheckedChange={setDsShowOrganization}
                >
                  Show organization policies
                </DS.FilterCascadeCheckboxItem>
              </DS.FilterCascadeSection>
            </DSFilterCascade.FilterCascadeContent>
          </DS.FilterCascade>
          <code className='text-xs text-text-secondary'>value: {JSON.stringify(dsValue)}</code>
        </div>
      </div>
    </DS.VStack>
  );
};

const longScopes = createListCollection<Scope>({
  items: [scopeItem('deployment', 'eu1', 'production-eu-central-1-cluster')],
  hasChildren: isDeployment,
});
const loadPickedApplication = async (): Promise<Scope[]> => [
  scopeItem('application', 'checkout', 'checkout-api'),
];

const longCollection = DS.createFilterCascadeCollection<DsScope>(
  [{ kind: 'deployment', uid: 'eu1', name: 'production-eu-central-1-cluster' }],
  scopeAccessors,
);

/**
 * A picked application under a lazy deployment: the engine loads the picked path on mount, so the
 * value text names it. `valueMode='path'`: a deep lazy value needs its path to load.
 */
export const Picked: Story = () => {
  // DS: Picked (from components/FilterCascade/FilterCascade.stories.tsx)
  const loadChildren = async (): Promise<DsScope[]> => [
    { kind: 'application', uid: 'checkout', name: 'checkout-api' },
  ];

  return (
    <DS.VStack gap={32}>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
        <Select
          collection={longScopes}
          loadChildren={loadPickedApplication}
          valueMode='path'
          defaultValue={['eu1', 'checkout']}
          data-testid='scope-picked'
        >
          <SelectFilterButton label='Scope' />
          <SelectPositioner>
            <SelectLevels />
          </SelectPositioner>
        </Select>
      </div>
      <div data-testid='ds'>
        <p className={label}>Ark (FilterCascade)</p>
        <DS.FilterCascade
          label='Scope'
          collection={longCollection}
          loadChildren={loadChildren}
          defaultValue={['eu1', 'checkout']}
          data-testid='filter-cascade-picked'
        >
          <DSFilterCascade.FilterCascadeTrigger />
          <DSFilterCascade.FilterCascadeContent />
        </DS.FilterCascade>
      </div>
    </DS.VStack>
  );
};

/** The deployment itself, picked through «Deployment level»: reopening highlights that row. */
export const ParentPicked: Story = () => {
  const { searchValue, onSearchChange, filteredCollection } = useSelectSearch(lazyScopes);
  const isOrganization = (node: PathNode) => node.value === organizationOnly.value;
  const isNotOrganization = (node: PathNode) => !isOrganization(node);
  // DS: ParentPicked (from components/FilterCascade/FilterCascade.stories.tsx)
  const dsIsOrganization = (item: DS.FilterCascadeEntry) =>
    item.node.value === dsOrganizationOnly.uid;
  const dsIsDeployment = (item: DS.FilterCascadeEntry) =>
    item.node.value !== dsOrganizationOnly.uid;

  return (
    <DS.VStack gap={32}>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
        <Select
          collection={filteredCollection}
          loadChildren={loadApplications}
          parentLabel='Deployment level'
          valueMode='path'
          defaultValue={['staging-us']}
          data-testid='scope-parent'
        >
          <SelectFilterButton label='Scope' />
          <SelectPositioner>
            <SelectLevels
              header={
                <SelectSearchInput
                  aria-label='Search Scope'
                  value={searchValue}
                  onValueChange={onSearchChange}
                />
              }
            >
              {level =>
                level.depth === 0 ? (
                  <>
                    <SelectLevelItems filter={isOrganization} />
                    <SelectLevelGroupLabel>Deployments</SelectLevelGroupLabel>
                    <SelectLevelItems filter={isNotOrganization} />
                  </>
                ) : (
                  <>
                    <SelectLevelParentItem />
                    <SelectLevelGroupLabel>Applications</SelectLevelGroupLabel>
                    <SelectLevelItems />
                  </>
                )
              }
            </SelectLevels>
          </SelectPositioner>
        </Select>
      </div>
      <div data-testid='ds'>
        <p className={label}>Ark (FilterCascade)</p>
        <DS.FilterCascade
          label='Scope'
          collection={dsScopes}
          loadChildren={dsLoadApplications}
          parentLabel='Deployment level'
          defaultValue={['staging-us']}
          data-testid='filter-cascade-parent'
        >
          <DSFilterCascade.FilterCascadeTrigger />
          <DSFilterCascade.FilterCascadeContent>
            <DSFilterCascade.FilterCascadeSearch placeholder='Search' />
            <DS.FilterCascadeLevels>
              {level =>
                level.depth === 0 ? (
                  <>
                    <DS.FilterCascadeItems filter={dsIsOrganization} />
                    <DS.FilterCascadeGroupLabel>Deployments</DS.FilterCascadeGroupLabel>
                    <DS.FilterCascadeItems filter={dsIsDeployment} />
                  </>
                ) : (
                  <>
                    <DS.FilterCascadeParentItem />
                    <DS.FilterCascadeGroupLabel>Applications</DS.FilterCascadeGroupLabel>
                    <DS.FilterCascadeItems />
                  </>
                )
              }
            </DS.FilterCascadeLevels>
          </DSFilterCascade.FilterCascadeContent>
        </DS.FilterCascade>
      </div>
    </DS.VStack>
  );
};

/**
 * A level that fails to load offers a Retry; «Deployment level» stays above it (R44), and Retry
 * keeps the focus in the popup.
 */
export const LoadError: Story = () => {
  const { searchValue, onSearchChange, filteredCollection } = useSelectSearch(lazyScopes);
  const isOrganization = (node: PathNode) => node.value === organizationOnly.value;
  const isNotOrganization = (node: PathNode) => !isOrganization(node);
  // DS: LoadError (from components/FilterCascade/FilterCascade.stories.tsx)
  const loadChildren = () => Promise.reject(new Error('Unavailable'));
  const dsIsOrganization = (item: DS.FilterCascadeEntry) =>
    item.node.value === dsOrganizationOnly.uid;
  const dsIsDeployment = (item: DS.FilterCascadeEntry) =>
    item.node.value !== dsOrganizationOnly.uid;

  return (
    <DS.VStack gap={32}>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
        <Select
          collection={filteredCollection}
          loadChildren={failApplications}
          parentLabel='Deployment level'
          valueMode='path'
          data-testid='scope-error'
        >
          <SelectFilterButton label='Scope' />
          <SelectPositioner>
            <SelectLevels
              header={
                <SelectSearchInput
                  aria-label='Search Scope'
                  value={searchValue}
                  onValueChange={onSearchChange}
                />
              }
            >
              {level =>
                level.depth === 0 ? (
                  <>
                    <SelectLevelItems filter={isOrganization} />
                    <SelectLevelGroupLabel>Deployments</SelectLevelGroupLabel>
                    <SelectLevelItems filter={isNotOrganization} />
                  </>
                ) : (
                  <>
                    <SelectLevelParentItem />
                    <SelectLevelGroupLabel>Applications</SelectLevelGroupLabel>
                    <SelectLevelItems />
                  </>
                )
              }
            </SelectLevels>
          </SelectPositioner>
        </Select>
      </div>
      <div data-testid='ds'>
        <p className={label}>Ark (FilterCascade)</p>
        <DS.FilterCascade
          label='Scope'
          collection={dsScopes}
          loadChildren={loadChildren}
          parentLabel='Deployment level'
          data-testid='filter-cascade-error'
        >
          <DSFilterCascade.FilterCascadeTrigger />
          <DSFilterCascade.FilterCascadeContent>
            <DSFilterCascade.FilterCascadeSearch placeholder='Search' />
            <DS.FilterCascadeLevels>
              {level =>
                level.depth === 0 ? (
                  <>
                    <DS.FilterCascadeItems filter={dsIsOrganization} />
                    <DS.FilterCascadeGroupLabel>Deployments</DS.FilterCascadeGroupLabel>
                    <DS.FilterCascadeItems filter={dsIsDeployment} />
                  </>
                ) : (
                  <>
                    <DS.FilterCascadeParentItem />
                    <DS.FilterCascadeGroupLabel>Applications</DS.FilterCascadeGroupLabel>
                    <DS.FilterCascadeItems />
                  </>
                )
              }
            </DS.FilterCascadeLevels>
          </DSFilterCascade.FilterCascadeContent>
        </DS.FilterCascade>
      </div>
    </DS.VStack>
  );
};

/** A disabled nested Select with a picked path: the trigger names it and nothing opens. */
export const NestedDisabled: Story = () => {
  const collection = createListCollection({ items: regions });

  return (
    <DS.VStack gap={32}>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
        <Select
          collection={collection}
          valueMode='path'
          defaultValue={['eu', 'fra']}
          disabled
          data-testid='region-disabled'
        >
          <SelectFilterButton label='Region' />
          <SelectPositioner>
            <SelectLevels />
          </SelectPositioner>
        </Select>
      </div>
      {/* DS: Disabled (from components/FilterCascade/FilterCascade.stories.tsx) */}
      <div data-testid='ds'>
        <p className={label}>Ark (FilterCascade)</p>
        <DS.FilterCascade
          label='Region'
          collection={dsRegions}
          defaultValue={['eu', 'fra']}
          disabled
          data-testid='filter-cascade-disabled'
        >
          <DSFilterCascade.FilterCascadeTrigger />
          <DSFilterCascade.FilterCascadeContent />
        </DS.FilterCascade>
      </div>
    </DS.VStack>
  );
};

// The CustomRange data: a period with a content node that opens a range form (R76-R79).
const periods = createListCollection({
  items: [
    { value: 'week', label: 'Week' },
    { value: 'month', label: 'Month' },
    { value: 'custom', label: 'Custom range' },
  ],
  isContent: item => item.value === 'custom',
});
type Range = { from: string; to: string };
const textField = (data: FormData, name: string) => {
  const value = data.get(name);
  return typeof value === 'string' ? value : '';
};
const toRange = (data: FormData): Range => ({
  from: textField(data, 'from'),
  to: textField(data, 'to'),
});
const formatRange = (custom: unknown) =>
  typeof custom === 'object' && custom !== null && 'from' in custom && 'to' in custom
    ? `${String(custom.from)} – ${String(custom.to)}`
    : '';

/**
 * A content level (no oracle): «Custom range» opens a form of two lab Inputs. ArrowRight, Enter,
 * Space or hover opens it and focuses «From»; Enter in a field or Apply commits the range, which
 * the trigger shows through `formatCustom`; Escape closes only the level. `valueMode='path'`
 * gives `['custom', { from, to }]`.
 */
export const CustomRange: Story = () => {
  const renderPeriodContent = () => (
    <SelectContentLevel toValue={toRange}>
      <Input name='from' aria-label='From' placeholder='From' />
      <Input name='to' aria-label='To' placeholder='To' />
      <Button type='submit'>Apply</Button>
    </SelectContentLevel>
  );

  return (
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <div className='w-300'>
        <Select
          collection={periods}
          valueMode='path'
          formatCustom={formatRange}
          data-testid='period'
        >
          <SelectButton placeholder='Period' />
          <SelectPositioner>
            <SelectLevels renderContent={renderPeriodContent} />
          </SelectPositioner>
        </Select>
      </div>
    </div>
  );
};

/**
 * `SelectApply` and `SelectCancel` in the footer: picks edit a draft the options show, Apply
 * commits it and closes, Cancel or Escape drops it. Next to the DS `WithFooter`, whose buttons do
 * nothing.
 */
export const ApplyFlat: Story = () => {
  const collection = createListCollection({
    items: skillsWithoutIcons,
    groupBy: item => item.category ?? '',
  });
  // DS: WithFooter (from components/Select/Select.stories.tsx)
  const dsCollection = DS.createListCollection({
    items: dsSkillsWithoutIcons,
    groupBy: item => item.category ?? '',
  });

  return (
    <DS.VStack gap={32}>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
        <div className='w-300'>
          <Select collection={collection} multiple data-testid='select-apply'>
            <SelectButton />
            <SelectPositioner>
              <SelectContent>
                {collection.group().map(([category, group]) => (
                  <SelectGroup key={category}>
                    <SelectGroupLabel>{category}</SelectGroupLabel>
                    {group.map(skill => (
                      <SelectOption key={skill.value} item={skill}>
                        <SelectOptionText>{skill.label}</SelectOptionText>
                        <SelectOptionIndicator />
                      </SelectOption>
                    ))}
                  </SelectGroup>
                ))}
              </SelectContent>

              <SelectFooter>
                <HStack justify='end'>
                  <SelectCancel />
                  <SelectApply />
                </HStack>
              </SelectFooter>
            </SelectPositioner>
          </Select>
        </div>
      </div>
      <div data-testid='ds'>
        <p className={label}>Ark (WithFooter)</p>
        <div className='w-300'>
          <DS.Select collection={dsCollection}>
            <DS.SelectButton />
            <DS.SelectPositioner>
              <DS.SelectContent>
                {dsCollection.group().map(([category, group], index) => (
                  <DS.SelectGroup key={category}>
                    <DS.SelectGroupLabel>
                      {category}
                      {index === 0 && <DS.SelectClearTrigger>Clear all</DS.SelectClearTrigger>}
                    </DS.SelectGroupLabel>
                    {group.map(skill => (
                      <DS.SelectOption key={skill.value} item={skill}>
                        <DS.SelectOptionText>{skill.label}</DS.SelectOptionText>
                        {skill.description && (
                          <DS.SelectOptionDescription>
                            {skill.description}
                          </DS.SelectOptionDescription>
                        )}
                        <DS.SelectOptionIndicator />
                      </DS.SelectOption>
                    ))}
                  </DS.SelectGroup>
                ))}
              </DS.SelectContent>
              <DS.SelectFooter>
                <DS.HStack justify='between'>
                  <DS.Button variant='ghost' color='neutral' size='small'>
                    <SquareArrowOutUpRight />
                    See all
                  </DS.Button>
                  <DS.HStack justify='end'>
                    <DS.Button variant='ghost' color='neutral' size='small'>
                      Cancel
                    </DS.Button>
                    <DS.Button variant='primary' color='brand' size='small'>
                      Apply
                    </DS.Button>
                  </DS.HStack>
                </DS.HStack>
              </DS.SelectFooter>
            </DS.SelectPositioner>
          </DS.Select>
        </div>
      </div>
    </DS.VStack>
  );
};

/** Apply over nested levels: the rows show the draft, the trigger the committed value. */
export const ApplyNested: Story = () => {
  const collection = createListCollection({ items: regions });

  return (
    <DS.VStack gap={32}>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
        <Select collection={collection} valueMode='path' data-testid='region'>
          <SelectFilterButton label='Region' />
          <SelectPositioner>
            <SelectLevels
              footer={
                <SelectFooter>
                  <HStack justify='end'>
                    <SelectCancel />
                    <SelectApply />
                  </HStack>
                </SelectFooter>
              }
            />
          </SelectPositioner>
        </Select>
      </div>
      {/* DS: Default (from components/FilterCascade/FilterCascade.stories.tsx) */}
      <div data-testid='ds'>
        <p className={label}>Ark (FilterCascade)</p>
        <DS.FilterCascade label='Region' collection={dsRegions} data-testid='filter-cascade'>
          <DSFilterCascade.FilterCascadeTrigger />
          <DSFilterCascade.FilterCascadeContent />
        </DS.FilterCascade>
      </div>
    </DS.VStack>
  );
};

// UI SDK's virtual list data: 10 000 options, Item 1..10000.
const tenThousand: SelectDataItem[] = Array.from({ length: 10000 }, (_, i) => ({
  value: `item-${i + 1}`,
  label: `Item ${i + 1}`,
}));
const tenThousandCollection = createListCollection({ items: tenThousand });
// The same 10 000 options in 100 groups of 100.
const tenThousandGroups = createListCollection<SelectDataItem>({
  items: Array.from({ length: 100 }, (_, g) => ({
    value: `group-${g + 1}`,
    label: `Group ${g + 1}`,
    children: tenThousand.slice(g * 100, g * 100 + 100),
  })),
});

/**
 * `virtual` with no `SelectContent` children: only the rows in view render, as default rows. The
 * keys, typeahead and PageUp / PageDown (first / last row, R85) run over all 10 000.
 */
export const Virtualized: Story = () => (
  <div className='w-300'>
    <Select collection={tenThousandCollection} virtual data-testid='select'>
      <SelectButton placeholder='Item' />
      <SelectPositioner>
        <SelectContent />
      </SelectPositioner>
    </Select>
  </div>
);

/** `virtual` with `useSelectSearch`: the window follows the matches (`9999` leaves one row). */
export const VirtualizedSearch: Story = () => {
  const { searchValue, onSearchChange, filteredCollection } =
    useSelectSearch(tenThousandCollection);

  return (
    <div className='w-300'>
      <Select collection={filteredCollection} virtual data-testid='select'>
        <SelectButton placeholder='Item' />
        <SelectPositioner>
          <SelectHeader>
            <SelectSearchInput value={searchValue} onValueChange={onSearchChange} />
          </SelectHeader>
          <SelectContent />
        </SelectPositioner>
      </Select>
    </div>
  );
};

/**
 * `virtual` on `SelectLevels`: each level panel and the search list is its own window (R92: by the
 * prop only, no per-panel ref). The opener of the next level stays rendered while its panel
 * scrolls (R89), so the panels stay aligned and ArrowLeft finds it.
 */
export const VirtualizedNested: Story = () => {
  const { searchValue, onSearchChange, filteredCollection } = useSelectSearch(tenThousandGroups);

  return (
    <Select collection={filteredCollection} virtual data-testid='select'>
      <SelectButton placeholder='Item' />
      <SelectPositioner>
        <SelectLevels
          header={<SelectSearchInput value={searchValue} onValueChange={onSearchChange} />}
        />
      </SelectPositioner>
    </Select>
  );
};

/**
 * UI SDK's composition API, written by hand: `useVirtualizer` here, its `connect` on
 * `SelectContent viewportRef`, `onHighlight` scrolling to the highlighted index, and the render
 * function placing each `SelectOption` with its `index`.
 */
export const VirtualizedComposition: Story = () => {
  const { items, size, virtualizer } = useVirtualizer({
    count: () => tenThousand.length,
    estimate: () => 33,
  });

  const handleHighlight = (_value: string | null, details: ListHighlightDetails) =>
    virtualizer.scrollToIndex(details.index);
  const renderWindow = ({ items: visible }: { items: SelectDataItem[] }) => (
    <div className='relative shrink-0' style={{ height: size }}>
      {items.map(row => {
        const item = visible[row.index];
        return (
          item && (
            <SelectOption
              key={row.key}
              item={item}
              index={row.index}
              style={{ position: 'absolute', insetInline: 0, top: row.start }}
            >
              <SelectOptionText>{item.label}</SelectOptionText>
              <SelectOptionIndicator />
            </SelectOption>
          )
        );
      })}
    </div>
  );

  return (
    <div className='w-300'>
      <Select collection={tenThousandCollection} onHighlight={handleHighlight} data-testid='select'>
        <SelectButton placeholder='Item' />
        <SelectPositioner>
          <SelectContent viewportRef={virtualizer.connect} contentClassName='h-auto min-h-full'>
            {renderWindow}
          </SelectContent>
        </SelectPositioner>
      </Select>
    </div>
  );
};

const PAGE_SIZE = 50;
// A fake server: the 10 000 items, 50 a page, 400 ms each; an aborted request never answers.
const fetchPage: AsyncOptionsLoad<SelectDataItem> = (_query, { signal, page }) =>
  new Promise(resolve => {
    const timer = setTimeout(() => {
      const start = page * PAGE_SIZE;
      resolve({
        items: tenThousand.slice(start, start + PAGE_SIZE),
        hasMore: start + PAGE_SIZE < tenThousand.length,
      });
    }, 400);
    signal.addEventListener('abort', () => clearTimeout(timer));
  });

/**
 * Paged loading (UI SDK's `onLoadMore` and `status`, with `useAsyncOptions`): the 10 000 items
 * arrive 50 at a time. Reaching the last row (the keys, the pointer) or scrolling within 40 px of
 * the end asks for the next page once; while it loads, three outline rows follow the last row.
 */
export const InfiniteScroll: Story = () => {
  const pages = useAsyncOptions(fetchPage, { immediate: true });
  const collection = createListCollection({ items: pages.items });

  return (
    <div className='w-300'>
      <Select
        collection={collection}
        virtual
        status={pages.status}
        onLoadMore={pages.loadMore}
        data-testid='select'
      >
        <SelectButton placeholder='Item' />
        <SelectPositioner>
          <SelectContent />
        </SelectPositioner>
      </Select>
    </div>
  );
};

// A fake server search: the 10 000 items matching the query, 50 a page, 300 ms each; an aborted
// request never answers.
const searchServer: AsyncOptionsLoad<SelectDataItem> = (query, { signal, page }) =>
  new Promise(resolve => {
    const timer = setTimeout(() => {
      const needle = query.trim().toLowerCase();
      const matches = needle
        ? tenThousand.filter(item => item.label.toLowerCase().includes(needle))
        : tenThousand;
      const start = page * PAGE_SIZE;
      resolve({
        items: matches.slice(start, start + PAGE_SIZE),
        hasMore: start + PAGE_SIZE < matches.length,
      });
    }, 300);
    signal.addEventListener('abort', () => clearTimeout(timer));
  });

/**
 * Server search (UI SDK's `filter={false}` with `useAsyncOptions`): the field asks the server, which
 * answers after 200 ms of quiet and 300 ms of latency; only the latest answer lands, and the old
 * results stay while the next ones load. `useSelectSearch(collection, { filter: false })` keeps the
 * server's results as they are, and its pages load as the list reaches its end.
 */
export const AsyncSearch: Story = () => {
  const results = useAsyncOptions(searchServer, { immediate: true });
  const collection = createListCollection({ items: results.items });
  const { searchValue, onSearchChange, filteredCollection } = useSelectSearch(collection, {
    filter: false,
  });

  const handleSearchChange = (query: string) => {
    onSearchChange(query);
    results.setQuery(query);
  };

  return (
    <div className='w-300'>
      <Select
        collection={filteredCollection}
        virtual
        status={results.status}
        onLoadMore={results.loadMore}
        data-testid='select'
      >
        <SelectButton placeholder='Item' />
        <SelectPositioner>
          <SelectHeader>
            <SelectSearchInput value={searchValue} onValueChange={handleSearchChange} />
          </SelectHeader>
          <SelectContent />
        </SelectPositioner>
      </Select>
    </div>
  );
};
