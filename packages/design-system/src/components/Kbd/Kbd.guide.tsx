// Do / Don't instances for the docs site (Kbd.guide.md). Not stories and not published.
import { HStack } from '../Stack';
import { Text } from '../Text';
import { Kbd } from './Kbd';
import { KbdGroup } from './KbdGroup';

export const OneKeyPerCap = () => (
  <HStack gap={8}>
    <Text size='sm'>Open search</Text>
    <KbdGroup>
      <Kbd>⌘</Kbd>
      <Kbd>K</Kbd>
    </KbdGroup>
  </HStack>
);

export const KeysInOneCap = () => (
  <HStack gap={8}>
    <Text size='sm'>Open search</Text>
    <Kbd>⌘ + K</Kbd>
  </HStack>
);
