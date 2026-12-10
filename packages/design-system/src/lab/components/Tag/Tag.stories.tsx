import { useState } from 'react';
import { createListCollection as dsCreateListCollection } from '@ark-ui/react/collection';
import { fn } from 'storybook/test';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import * as DSSelect from '../../../components/Select';
import { HStack, VStack } from '../../../components/Stack';
import { Earth, Info } from '../../../icons';
import * as DS from '../../../index';
import { AgentGlyph } from '../AgentGlyph';
import {
  createListCollection,
  Select,
  SelectButtonTag,
  SelectButtonTagValue,
  SelectContent,
  type SelectDataItem,
  SelectOption,
  SelectOptionIndicator,
  SelectOptionText,
  SelectPositioner,
} from '../Select';
import { Tag, TagClose } from './index';

const DESCRIPTION = [
  'The lab Tag above, the DS `Tag` story below.',
  'The twin is the DS file re-exported (a focusable chip and a native remove button: no Ark, no state for a behaviors primitive to own), so markup, classes and props are the same by construction.',
  'Only the Selectable story moves: its `SelectButtonTag` triggers are the lab Select, on the lab `createListCollection`.',
].join(' ');

const onTagClick = fn().mockName('onTagClick');

const meta = {
  title: 'Behaviors/Components/Tag',
  component: Tag,
  subcomponents: { TagClose },
  parameters: {
    layout: 'centered',
    docs: { description: { component: DESCRIPTION } },
  },
} satisfies Meta<typeof Tag>;

export default meta;

const label = 'text-xs text-text-secondary mb-8';

/** The default: focusable and clickable. */
export const Basic: StoryFn<typeof meta> = () => (
  <DS.VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <Tag>Tag</Tag>
    </div>
    {/* DS: Basic (from components/Tag/Tag.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.Tag>Tag</DS.Tag>
    </div>
  </DS.VStack>
);

/** `medium` and `large`, the Badge heights. */
export const Sizes: StoryFn<typeof meta> = () => (
  <DS.VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <HStack align='center' gap={8}>
        <Tag size='medium'>Medium Tag</Tag>
        <Tag size='large'>Large Tag</Tag>
      </HStack>
    </div>
    {/* DS: Sizes (from components/Tag/Tag.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.HStack align='center' gap={8}>
        <DS.Tag size='medium'>Medium Tag</DS.Tag>
        <DS.Tag size='large'>Large Tag</DS.Tag>
      </DS.HStack>
    </div>
  </DS.VStack>
);

/** Out of the tab order and unclickable, still readable. */
export const Disabled: StoryFn<typeof meta> = () => (
  <DS.VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <HStack gap={8}>
        <Tag size='medium' disabled>
          Disabled Medium
        </Tag>
        <Tag size='large' disabled>
          Disabled Large
        </Tag>
      </HStack>
    </div>
    {/* DS: Disabled (from components/Tag/Tag.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.HStack gap={8}>
        <DS.Tag size='medium' disabled>
          Disabled Medium
        </DS.Tag>
        <DS.Tag size='large' disabled>
          Disabled Large
        </DS.Tag>
      </DS.HStack>
    </div>
  </DS.VStack>
);

/** A remove button; the tag leaves when it is pressed. */
export const Closable: StoryFn<typeof meta> = () => {
  const [isVisible, setIsVisible] = useState(true);
  const handleClose = () => setIsVisible(false);
  // DS: Closable (from components/Tag/Tag.stories.tsx)
  const [dsIsVisible, setDsIsVisible] = useState<boolean>(true);
  const handleDsIsVisible = () => setDsIsVisible(false);

  return (
    <DS.VStack gap={32}>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
        {isVisible && (
          <Tag data-testid='tag'>
            Closable tag
            <TagClose onClick={handleClose} />
          </Tag>
        )}
      </div>
      <div data-testid='ds'>
        <p className={label}>DS</p>
        {dsIsVisible && (
          <DS.Tag data-testid='tag'>
            Closable tag
            <DS.TagClose onClick={handleDsIsVisible} />
          </DS.Tag>
        )}
      </div>
    </DS.VStack>
  );
};

const timezones = createListCollection<SelectDataItem>({
  items: ['UTC', 'UTC+1', 'UTC+2', 'UTC+3', 'UTC+4', 'UTC+5', 'UTC+6', 'UTC+7'].map(value => ({
    value,
    label: value,
  })),
  isItemDisabled: item => item.value === 'UTC+2',
});

/** A tag-shaped Select trigger; the lab half is the lab Select. */
export const Selectable: StoryFn<typeof meta> = () => {
  // DS: Selectable (from components/Tag/Tag.stories.tsx)
  const collection = dsCreateListCollection<DS.SelectDataItem>({
    items: [
      {
        value: 'UTC',
        label: 'UTC',
      },
      {
        value: 'UTC+1',
        label: 'UTC+1',
      },
      {
        value: 'UTC+2',
        label: 'UTC+2',
      },
      {
        value: 'UTC+3',
        label: 'UTC+3',
      },
      {
        value: 'UTC+4',
        label: 'UTC+4',
      },
      {
        value: 'UTC+5',
        label: 'UTC+5',
      },
      {
        value: 'UTC+6',
        label: 'UTC+6',
      },
      {
        value: 'UTC+7',
        label: 'UTC+7',
      },
    ],
    isItemDisabled: item => item.value === 'UTC+2',
  });

  return (
    <DS.VStack gap={32}>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
        <VStack gap={8}>
          <Select collection={timezones}>
            <SelectButtonTag>
              <Earth />
              <SelectButtonTagValue placeholder='Timezone' />
            </SelectButtonTag>

            <SelectPositioner>
              <SelectContent>
                {timezones.items.map(zone => (
                  <SelectOption key={zone.value} item={zone}>
                    <SelectOptionText>{zone.label}</SelectOptionText>
                    <SelectOptionIndicator />
                  </SelectOption>
                ))}
              </SelectContent>
            </SelectPositioner>
          </Select>

          <Select collection={timezones}>
            <SelectButtonTag size='large'>
              <Earth />
              <SelectButtonTagValue placeholder='Timezone' />
            </SelectButtonTag>

            <SelectPositioner>
              <SelectContent>
                {timezones.items.map(zone => (
                  <SelectOption key={zone.value} item={zone}>
                    <SelectOptionText>{zone.label}</SelectOptionText>
                    <SelectOptionIndicator />
                  </SelectOption>
                ))}
              </SelectContent>
            </SelectPositioner>
          </Select>
        </VStack>
      </div>
      <div data-testid='ds'>
        <p className={label}>DS</p>
        <DS.VStack gap={8}>
          <DS.Select collection={collection}>
            <DSSelect.SelectButtonTag>
              <Earth />
              <DSSelect.SelectButtonTagValue placeholder='Timezone' />
            </DSSelect.SelectButtonTag>
            <DS.SelectPositioner>
              <DS.SelectContent>
                {collection.items.map(skill => (
                  <DS.SelectOption key={skill.value} item={skill}>
                    <DS.SelectOptionText>{skill.label}</DS.SelectOptionText>
                    <DS.SelectOptionIndicator />
                  </DS.SelectOption>
                ))}
              </DS.SelectContent>
            </DS.SelectPositioner>
          </DS.Select>
          <DS.Select collection={collection}>
            <DSSelect.SelectButtonTag size='large'>
              <Earth />
              <DSSelect.SelectButtonTagValue placeholder='Timezone' />
            </DSSelect.SelectButtonTag>
            <DS.SelectPositioner>
              <DS.SelectContent>
                {collection.items.map(skill => (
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
    </DS.VStack>
  );
};

/** An icon on either side of the label. */
export const WithIcons: StoryFn<typeof meta> = () => (
  <DS.VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <VStack gap={12} align='stretch'>
        <VStack gap={8}>
          <span className='sb-annotation'>medium</span>
          <HStack gap={8}>
            <Tag size='medium'>
              <Earth />
              Tag with left icon
            </Tag>
            <Tag size='medium'>
              Tag with right icon
              <Info />
            </Tag>
            <Tag size='medium'>
              <Earth />
              Tag with left and right icons
              <Info />
            </Tag>
          </HStack>
        </VStack>
        <VStack gap={8}>
          <span className='sb-annotation'>large</span>
          <HStack gap={8}>
            <Tag size='large'>
              <Earth />
              Tag with left icon
            </Tag>
            <Tag size='large'>
              Tag with right icon
              <Info />
            </Tag>
            <Tag size='large'>
              <Earth />
              Tag with left and right icons
              <Info />
            </Tag>
          </HStack>
        </VStack>
      </VStack>
    </div>
    {/* DS: WithIcons (from components/Tag/Tag.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.VStack gap={12} align='stretch'>
        <DS.VStack gap={8}>
          <span className='sb-annotation'>medium</span>
          <DS.HStack gap={8}>
            <DS.Tag size='medium'>
              <Earth />
              Tag with left icon
            </DS.Tag>
            <DS.Tag size='medium'>
              Tag with right icon
              <Info />
            </DS.Tag>
            <DS.Tag size='medium'>
              <Earth />
              Tag with left and right icons
              <Info />
            </DS.Tag>
          </DS.HStack>
        </DS.VStack>
        <DS.VStack gap={8}>
          <span className='sb-annotation'>large</span>
          <DS.HStack gap={8}>
            <DS.Tag size='large'>
              <Earth />
              Tag with left icon
            </DS.Tag>
            <DS.Tag size='large'>
              Tag with right icon
              <Info />
            </DS.Tag>
            <DS.Tag size='large'>
              <Earth />
              Tag with left and right icons
              <Info />
            </DS.Tag>
          </DS.HStack>
        </DS.VStack>
      </DS.VStack>
    </div>
  </DS.VStack>
);

/** An agent as its glyph beside its name: 16 px in a medium tag, 20 px in a large one. */
export const Agent: StoryFn<typeof meta> = () => (
  <DS.VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <VStack gap={12} align='stretch'>
        <HStack gap={8}>
          <Tag size='medium' data-testid='tag-agent-medium'>
            <AgentGlyph agent='radar' size={16} data-testid='tag-agent-medium--glyph' />
            Radar
          </Tag>
          <Tag size='medium'>
            <AgentGlyph agent='lens' size={16} />
            Lens
          </Tag>
          <Tag size='medium'>
            <AgentGlyph agent='bard' size={16} />
            Bard
          </Tag>
        </HStack>
        <HStack gap={8}>
          <Tag size='large' data-testid='tag-agent-large'>
            <AgentGlyph agent='radar' size={20} data-testid='tag-agent-large--glyph' />
            Radar
          </Tag>
          <Tag size='large'>
            <AgentGlyph agent='lens' size={20} />
            Lens
          </Tag>
          <Tag size='large'>
            <AgentGlyph agent='bard' size={20} />
            Bard
          </Tag>
        </HStack>
      </VStack>
    </div>
    {/* DS: Agent (from components/Tag/Tag.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.VStack gap={12} align='stretch'>
        <DS.HStack gap={8}>
          <DS.Tag size='medium' data-testid='tag-agent-medium'>
            <DS.AgentGlyph agent='radar' size={16} data-testid='tag-agent-medium--glyph' />
            Radar
          </DS.Tag>
          <DS.Tag size='medium'>
            <DS.AgentGlyph agent='lens' size={16} />
            Lens
          </DS.Tag>
          <DS.Tag size='medium'>
            <DS.AgentGlyph agent='bard' size={16} />
            Bard
          </DS.Tag>
        </DS.HStack>
        <DS.HStack gap={8}>
          <DS.Tag size='large' data-testid='tag-agent-large'>
            <DS.AgentGlyph agent='radar' size={20} data-testid='tag-agent-large--glyph' />
            Radar
          </DS.Tag>
          <DS.Tag size='large'>
            <DS.AgentGlyph agent='lens' size={20} />
            Lens
          </DS.Tag>
          <DS.Tag size='large'>
            <DS.AgentGlyph agent='bard' size={20} />
            Bard
          </DS.Tag>
        </DS.HStack>
      </DS.VStack>
    </div>
  </DS.VStack>
);

/** A plain click handler, for a chip that opens something. */
export const WithOnClick: StoryFn<typeof meta> = () => (
  <DS.VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <Tag onClick={onTagClick}>Click me</Tag>
    </div>
    {/* DS: WithOnClick (from components/Tag/Tag.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.Tag onClick={onTagClick}>Click me</DS.Tag>
    </div>
  </DS.VStack>
);
