// Do / Don't instances for the docs site (Tag.guide.md). Not stories and not published.
import { HStack } from '../Stack';
import { Tag } from './Tag';
import { TagClose } from './TagClose';

export const ShortLabel = () => (
  <HStack gap={8}>
    <Tag>
      production
      <TagClose aria-label='Remove production' />
    </Tag>
    <Tag>
      api-team
      <TagClose aria-label='Remove api-team' />
    </Tag>
  </HStack>
);

export const LongLabel = () => (
  <HStack gap={8}>
    <Tag>
      Applies to the production environment only
      <TagClose aria-label='Remove tag' />
    </Tag>
    <Tag>
      api-team
      <TagClose aria-label='Remove api-team' />
    </Tag>
  </HStack>
);
