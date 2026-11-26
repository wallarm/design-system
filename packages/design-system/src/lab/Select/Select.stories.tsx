import { type FC, Fragment, useState } from 'react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import { AgentGlyph } from '../../components/AgentGlyph';
import { Button } from '../../components/Button';
import { Field, FieldContent, FieldLabel, FieldSet } from '../../components/Field';
import * as FilterCascadeStories from '../../components/FilterCascade/FilterCascade.stories';
import * as ArkStories from '../../components/Select/Select.stories';
import { HStack, VStack } from '../../components/Stack';
import { Tag } from '../../components/Tag';
import { LayoutGrid, LayoutTemplate, Pen, Search, SquareArrowOutUpRight } from '../../icons';
import { cn } from '../../utils/cn';
import {
  createListCollection,
  Select,
  SelectApply,
  SelectButton,
  SelectCancel,
  SelectClearTrigger,
  SelectContent,
  type SelectDataItem,
  SelectEmptyState,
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
  useSelectSearch,
} from './index';

const DESCRIPTION = [
  'The lab Select (behaviors `select` primitive) above, today’s Ark `Select` story below, with the same content. The nested stories (`Nested…`, `ApplyNested`) sit above the closest `FilterCascade` story, and `ApplyFlat` above `WithFooter`.',
  'Look and behavior are meant to be the same: the closed trigger’s arrows, Home, End and typeahead change a single value; open, arrows, Home, End and typeahead move the highlight with no wrap, Enter or a click picks, Escape and an outside press close, Tab stays in the popup, the exit animation plays in full. Nested levels open beside each other as FilterCascade’s: hover on a branch opens its level at once, ArrowRight and ArrowLeft go in and out, each next panel lines up with the option that opened it.',
  'Ark bugs not copied: the highlight scrolls into view on open and on every keyboard move (DS never scrolls: Zag scrolls the content, not the scroll area inside it); a search that hides the highlighted option moves the highlight to the first match (Zag keeps the hidden one, and Enter and the arrows go dead); Space after a finished typeahead selects (Zag still reads it as typeahead); a selected value the search hides stays in the hidden `<select>`; Enter and Space on a footer button press that button (Zag picks the highlighted option instead); the open a chip’s remove button causes highlights the first selected option (Ark highlights the value it just removed); a press on "+N" opens only the overflow popover (Ark opens the select under it as well).',
  'FilterCascade bugs not copied: the closed trigger takes the flat trigger’s keys (FilterCascade drops them, R8); Space acts as Enter in levels (Zag’s cascade never sees Space, R9); Enter on a search result picks its full path, as a click does (FilterCascade stores one un-split key, R10); `aria-level` counts from 1 and leaves get no `aria-expanded` (R26); the exit animation plays (FilterCascade stays mounted and Zag hides it at once, so its `animate-out` never runs); Tab stays in the popup (FilterCascade’s Tab leaves its open popup for the page).',
  "Gaps: a nested search lists its matches as plain options outside a level (FilterCascade keeps them as treeitems in one); there is no lab `Field`, so `id`, `invalid` and `required` are wired by hand (see `WithFormField`); no lazy levels (`loadChildren`), content levels, `search: 'top'`, parent option row («Deployment level»), sections or group labels inside levels, virtualization, nor the FilterCascade pill trigger (the nested stories use `SelectButton`); the `SelectLevels` rows take no consumer attributes. `NestedMultiple` and the Apply stories have no oracle: FilterCascade has no `multiple` and the DS footer buttons do nothing.",
  "API differences: `value: string | null` for single, `onValueChange(value, details)` with `details.cancel()`, `onOpenChange(open, details)`, `onHighlightChange(value, details)`, `valueMode: 'path'` for FilterCascade’s `string[]`, `positioning` is a DS type, `SelectApply` turns on a draft, and the value text has no `data-focus` (style on the trigger’s `:focus-visible`). A lab Select does not nest with Ark overlays.",
].join(' ');

const meta = {
  title: 'Behaviors Lab/Components/Select',
  component: Select,
  subcomponents: {
    SelectApply,
    SelectButton,
    SelectCancel,
    SelectClearTrigger,
    SelectContent,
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

// The Ark stories, rendered as components next to the lab version.
const Ark = ArkStories as unknown as Record<Exclude<keyof typeof ArkStories, 'default'>, FC>;
const Cascade = FilterCascadeStories as unknown as Record<
  Exclude<keyof typeof FilterCascadeStories, 'default'>,
  FC
>;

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

const skillsWithoutIcons: SelectDataItem[] = skills.map(({ icon, ...skill }) => skill);

const manySkills = ['react', 'vue', 'angular', 'nodejs', 'python', 'java', 'typescript'];

/**
 * The minimum composition: a trigger, a `SelectPositioner`, and `SelectContent` holding the
 * options.
 */
export const Basic: Story = () => {
  const collection = createListCollection({
    items: skillsWithoutIcons,
    isItemDisabled: item => item.value === 'angular',
  });

  return (
    <VStack gap={32}>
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
      <div data-testid='ark'>
        <p className={label}>Ark</p>
        <Ark.Basic />
      </div>
    </VStack>
  );
};

/** The same height scale as the other fields. */
export const Sizes: Story = () => {
  const collection = createListCollection({ items: skillsWithoutIcons });

  return (
    <VStack gap={32}>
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
      <div data-testid='ark'>
        <p className={label}>Ark</p>
        <Ark.Sizes />
      </div>
    </VStack>
  );
};

/** The trigger is yours to shape: variants and colors, then disabled, then loading. */
export const DifferentButtons: Story = () => {
  const collection = createListCollection({ items: skillsWithoutIcons });

  return (
    <VStack gap={32}>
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
      <div data-testid='ark'>
        <p className={label}>Ark</p>
        <Ark.DifferentButtons />
      </div>
    </VStack>
  );
};

/**
 * `multiple` collects several answers; `SelectInput` shows them as chips that fold into "+N" when
 * they no longer fit.
 */
export const Multiple: Story = () => {
  const collection = createListCollection({ items: skillsWithoutIcons });

  return (
    <VStack gap={32}>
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
      <div data-testid='ark'>
        <p className={label}>Ark</p>
        <Ark.Multiple />
      </div>
    </VStack>
  );
};

/** Icons carry the option's identity into the chips. */
export const MultipleWithIcons: Story = () => {
  const collection = createListCollection({ items: skills });

  return (
    <VStack gap={32}>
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
      <div data-testid='ark'>
        <p className={label}>Ark</p>
        <Ark.MultipleWithIcons />
      </div>
    </VStack>
  );
};

/** `SelectGroup` with `SelectGroupLabel` splits the list into named sections. */
export const Grouped: Story = () => {
  const collection = createListCollection({
    items: skillsWithoutIcons,
    groupBy: item => item.category ?? '',
  });

  return (
    <VStack gap={32}>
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
      <div data-testid='ark'>
        <p className={label}>Ark</p>
        <Ark.Grouped />
      </div>
    </VStack>
  );
};

/** The whole control is out, trigger included. */
export const Disabled: Story = () => {
  const collection = createListCollection({ items: skills });

  return (
    <VStack gap={32}>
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
      <div data-testid='ark'>
        <p className={label}>Ark</p>
        <Ark.Disabled />
      </div>
    </VStack>
  );
};

/** `loading` on the root: a spinner in the trigger, which still opens. */
export const Loading: Story = () => {
  const collection = createListCollection({ items: skills });

  return (
    <VStack gap={32}>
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
      <div data-testid='ark'>
        <p className={label}>Ark</p>
        <Ark.Loading />
      </div>
    </VStack>
  );
};

/** `SelectInput`: a field-shaped trigger, plain, invalid and disabled. */
export const WithSelectInput: Story = () => {
  const collection = createListCollection({ items: skills });

  return (
    <VStack gap={32}>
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
      <div data-testid='ark'>
        <p className={label}>Ark</p>
        <Ark.WithSelectInput />
      </div>
    </VStack>
  );
};

/** `SelectSeparator` after the fourth option. */
export const WithSeparator: Story = () => {
  const collection = createListCollection({ items: skills });

  return (
    <VStack gap={32}>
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
      <div data-testid='ark'>
        <p className={label}>Ark</p>
        <Ark.WithSeparator />
      </div>
    </VStack>
  );
};

/** An icon in each option. */
export const WithIcons: Story = () => {
  const collection = createListCollection({ items: skills });

  return (
    <VStack gap={32}>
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
      <div data-testid='ark'>
        <p className={label}>Ark</p>
        <Ark.WithIcons />
      </div>
    </VStack>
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

/** An agent's `AgentGlyph` as the item's `leading`, in the option and the trigger. */
export const WithAgents: Story = () => {
  const collection = createListCollection({ items: agents });

  return (
    <VStack gap={32}>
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
      <div data-testid='ark'>
        <p className={label}>Ark</p>
        <Ark.WithAgents />
      </div>
    </VStack>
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

  return (
    <VStack gap={32}>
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
      <div data-testid='ark'>
        <p className={label}>Ark</p>
        <Ark.WithFooter />
      </div>
    </VStack>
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

  return (
    <VStack gap={32}>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
        <div className='w-300'>
          <Select collection={filteredCollection} data-testid='select-with-search'>
            <SelectButton />
            <SelectPositioner>
              <SelectHeader>
                <SelectSearchInput value={searchValue} onChange={onSearchChange} />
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
      <div data-testid='ark'>
        <p className={label}>Ark</p>
        <Ark.WithSearch />
      </div>
    </VStack>
  );
};

// There is no lab Field yet: its state does not reach a lab Select, so pass it to both by hand.
const fieldState = { invalid: false, required: false };

/**
 * Inside the DS `Field`. There is no lab `Field` yet, so the lab Select reads nothing from it:
 * `id` names the trigger for `FieldLabel htmlFor` (a `SelectInput` div takes `aria-labelledby`
 * instead), and `invalid` and `required` go to the Select as well as the Field.
 */
export const WithFormField: Story = () => {
  const collection = createListCollection({ items: skillsWithoutIcons });

  return (
    <VStack gap={32}>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
        <div className='w-300'>
          <FieldSet>
            <Field {...fieldState}>
              <FieldLabel id='lab-single-input-label'>Single with SelectInput</FieldLabel>
              <FieldContent>
                <Select collection={collection} id='lab-single-input' {...fieldState}>
                  <SelectInput aria-labelledby='lab-single-input-label' />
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

            <Field {...fieldState}>
              <FieldLabel htmlFor='lab-single-button'>Single with SelectButton</FieldLabel>
              <FieldContent>
                <Select
                  collection={collection}
                  id='lab-single-button'
                  defaultValue='react'
                  {...fieldState}
                >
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

            <Field {...fieldState}>
              <FieldLabel id='lab-multiple-input-label'>Multiple with SelectInput</FieldLabel>
              <FieldContent>
                <Select
                  collection={collection}
                  id='lab-multiple-input'
                  multiple
                  defaultValue={['react', 'vue']}
                  {...fieldState}
                >
                  <SelectInput aria-labelledby='lab-multiple-input-label' />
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

            <Field {...fieldState}>
              <FieldLabel htmlFor='lab-multiple-button'>Multiple with SelectButton</FieldLabel>
              <FieldContent>
                <Select
                  collection={collection}
                  id='lab-multiple-button'
                  multiple
                  defaultValue={['react', 'vue', 'angular']}
                  {...fieldState}
                >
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
      <div data-testid='ark'>
        <p className={label}>Ark</p>
        <Ark.WithFormField />
      </div>
    </VStack>
  );
};

/** Options drawn as tags; the trigger folds the chips into "+N". */
export const WithTags: Story = () => {
  const collection = createListCollection({ items: skillsWithoutIcons });

  return (
    <VStack gap={32}>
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
      <div data-testid='ark'>
        <p className={label}>Ark</p>
        <Ark.WithTags />
      </div>
    </VStack>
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

/**
 * Items with `children` and `SelectLevels`: one panel per open level. FilterCascade's Default
 * lets a branch be picked (it has no `parentLabel`); here a branch only opens its level, and
 * `NestedParentSelection` is the same state as FilterCascade's.
 */
export const Nested: Story = () => {
  const collection = createListCollection({ items: regions });

  return (
    <VStack gap={32}>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
        <Select collection={collection} data-testid='region'>
          <SelectButton placeholder='Region' />
          <SelectPositioner>
            <SelectLevels />
          </SelectPositioner>
        </Select>
      </div>
      <div data-testid='ark'>
        <p className={label}>Ark (FilterCascade)</p>
        <Cascade.Default />
      </div>
    </VStack>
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
    <VStack gap={32}>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
        <Select collection={collection} multiple data-testid='region'>
          <SelectButton placeholder='Region' />
          <SelectPositioner>
            <SelectLevels />
          </SelectPositioner>
        </Select>
      </div>
      <div data-testid='ark'>
        <p className={label}>Ark (FilterCascade)</p>
        <Cascade.Default />
      </div>
    </VStack>
  );
};

const dot = (color: string) => (
  <span aria-hidden className={cn('inline-block size-6 shrink-0 rounded-full', color)} />
);
const policies = (count: number) =>
  count === 0 ? 'No policies' : `${count} ${count === 1 ? 'policy' : 'policies'}`;

// FilterCascade's ScopeFilter tree, with every level loaded (the lab has no lazy levels).
const scopes: SelectDataItem[] = [
  { value: 'org', label: 'Organization only', leading: dot('bg-badge-violet-strong') },
  ...[
    'Production US',
    'Production EU',
    'Staging US',
    'Staging EU',
    'Sandbox',
    'QA',
    'Load test',
    'Canary',
  ].map((name, index): SelectDataItem => {
    const uid = name.toLowerCase().replace(/ /g, '-');
    return {
      value: uid,
      label: name,
      leading: dot('bg-badge-sky-strong'),
      description: policies(index % 3 === 0 ? index + 2 : 0),
      children: ['api', 'checkout', 'mobile-gateway'].map((app, appIndex) => ({
        value: `${uid}-${app}`,
        label: app,
        leading: dot('bg-badge-teal-strong'),
        description: policies(appIndex === 0 ? 2 : 0),
      })),
    };
  }),
];

/**
 * `useSelectSearch` on nested items: with a query the top panel lists the matches at every depth,
 * each with where it sits («Production US»). FilterCascade's ScopeFilter loads its applications
 * lazily, so before a deployment is opened its search finds only the deployments.
 */
export const NestedSearch: Story = () => {
  const collection = createListCollection({ items: scopes });
  const { searchValue, onSearchChange, filteredCollection } = useSelectSearch(collection);
  const [value, setValue] = useState<string[]>([]);

  const handleValueChange = (next: string[]) => setValue(next);

  return (
    <VStack gap={32}>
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
            <SelectButton placeholder='Scope' />
            <SelectPositioner>
              <SelectLevels
                header={
                  <SelectHeader>
                    <SelectSearchInput value={searchValue} onChange={onSearchChange} />
                  </SelectHeader>
                }
              />
            </SelectPositioner>
          </Select>
          <code className='text-xs text-text-secondary'>value: {JSON.stringify(value)}</code>
        </div>
      </div>
      <div data-testid='ark'>
        <p className={label}>Ark (FilterCascade)</p>
        <Cascade.ScopeFilter />
      </div>
    </VStack>
  );
};

/**
 * `allowParentSelection`: a branch is a value of its own (Enter or a click picks it and the popup
 * stays open), as FilterCascade's Default. `valueMode='path'` gives FilterCascade's value.
 */
export const NestedParentSelection: Story = () => {
  const collection = createListCollection({ items: regions });
  const [value, setValue] = useState<string[]>([]);

  const handleValueChange = (next: string[]) => setValue(next);

  return (
    <VStack gap={32}>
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
            <SelectButton placeholder='Region' />
            <SelectPositioner>
              <SelectLevels />
            </SelectPositioner>
          </Select>
          <code className='text-xs text-text-secondary'>value: {JSON.stringify(value)}</code>
        </div>
      </div>
      <div data-testid='ark'>
        <p className={label}>Ark (FilterCascade)</p>
        <Cascade.Default />
      </div>
    </VStack>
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

  return (
    <VStack gap={32}>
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
      <div data-testid='ark'>
        <p className={label}>Ark (WithFooter)</p>
        <Ark.WithFooter />
      </div>
    </VStack>
  );
};

/** Apply over nested levels: the rows show the draft, the trigger the committed value. */
export const ApplyNested: Story = () => {
  const collection = createListCollection({ items: regions });

  return (
    <VStack gap={32}>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
        <Select collection={collection} data-testid='region'>
          <SelectButton placeholder='Region' />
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
      <div data-testid='ark'>
        <p className={label}>Ark (FilterCascade)</p>
        <Cascade.Default />
      </div>
    </VStack>
  );
};
