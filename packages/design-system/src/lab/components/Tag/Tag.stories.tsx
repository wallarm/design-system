import { type FC, useState } from 'react';
import { fn } from 'storybook/test';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import { HStack, VStack } from '../../../components/Stack';
import * as DsStories from '../../../components/Tag/Tag.stories';
import { Earth, Info } from '../../../icons';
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

// The DS stories, rendered as components next to the lab version.
const Ds = DsStories as unknown as Record<Exclude<keyof typeof DsStories, 'default'>, FC>;

const label = 'text-xs text-text-secondary mb-8';

/** The default: focusable and clickable. */
export const Basic: StoryFn<typeof meta> = () => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <Tag>Tag</Tag>
    </div>
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <Ds.Basic />
    </div>
  </VStack>
);

/** `medium` and `large`, the Badge heights. */
export const Sizes: StoryFn<typeof meta> = () => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <HStack align='center' gap={8}>
        <Tag size='medium'>Medium Tag</Tag>
        <Tag size='large'>Large Tag</Tag>
      </HStack>
    </div>
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <Ds.Sizes />
    </div>
  </VStack>
);

/** Out of the tab order and unclickable, still readable. */
export const Disabled: StoryFn<typeof meta> = () => (
  <VStack gap={32}>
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
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <Ds.Disabled />
    </div>
  </VStack>
);

/** A remove button; the tag leaves when it is pressed. */
export const Closable: StoryFn<typeof meta> = () => {
  const [isVisible, setIsVisible] = useState(true);
  const handleClose = () => setIsVisible(false);

  return (
    <VStack gap={32}>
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
        <Ds.Closable />
      </div>
    </VStack>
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
export const Selectable: StoryFn<typeof meta> = () => (
  <VStack gap={32}>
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
      <Ds.Selectable />
    </div>
  </VStack>
);

/** An icon on either side of the label. */
export const WithIcons: StoryFn<typeof meta> = () => (
  <VStack gap={32}>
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
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <Ds.WithIcons />
    </div>
  </VStack>
);

/** An agent as its glyph beside its name: 16 px in a medium tag, 20 px in a large one. */
export const Agent: StoryFn<typeof meta> = () => (
  <VStack gap={32}>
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
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <Ds.Agent />
    </div>
  </VStack>
);

/** A plain click handler, for a chip that opens something. */
export const WithOnClick: StoryFn<typeof meta> = () => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <Tag onClick={onTagClick}>Click me</Tag>
    </div>
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <Ds.WithOnClick />
    </div>
  </VStack>
);
