// Do / Don't instances for the docs site (AgentGlyph.guide.md). Not stories and not published.
import { HStack } from '../Stack';
import { Text } from '../Text';
import { AgentGlyph } from './AgentGlyph';

export const GlyphWithName = () => (
  <HStack gap={8} align='center'>
    <AgentGlyph agent='radar' size={20} />
    <Text size='sm'>Radar</Text>
  </HStack>
);

export const GlyphAlone = () => (
  <HStack gap={8} align='center'>
    <AgentGlyph agent='radar' size={20} />
  </HStack>
);
