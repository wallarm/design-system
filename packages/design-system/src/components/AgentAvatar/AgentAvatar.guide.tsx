// Do / Don't instances for the docs site (AgentAvatar.guide.md). Not stories and not published.
import { HStack, VStack } from '../Stack';
import { Text } from '../Text';
import { AgentAvatar } from './AgentAvatar';

export const DrawingAligned = () => (
  <HStack gap={12}>
    <AgentAvatar agent='patch' seed='patch' size={56} align='drawing' />
    <VStack gap={2}>
      <Text size='sm' weight='medium'>
        Patch
      </Text>
      <Text size='xs' color='secondary'>
        Virtual Patch Agent
      </Text>
    </VStack>
  </HStack>
);

export const BoxAligned = () => (
  <HStack gap={12}>
    <AgentAvatar agent='patch' seed='patch' size={56} align='box' />
    <VStack gap={2}>
      <Text size='sm' weight='medium'>
        Patch
      </Text>
      <Text size='xs' color='secondary'>
        Virtual Patch Agent
      </Text>
    </VStack>
  </HStack>
);
