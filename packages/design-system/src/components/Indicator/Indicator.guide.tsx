// Do / Don't instances for the docs site (Indicator.guide.md). Not stories and not published.
import { HStack, VStack } from '../Stack';
import { Text } from '../Text';
import { Indicator } from './Indicator';

export const DotWithName = () => (
  <VStack gap={8} align='start'>
    <HStack gap={8} align='center'>
      <Indicator color='success' aria-hidden />
      <Text size='sm'>node-1, online</Text>
    </HStack>
    <HStack gap={8} align='center'>
      <Indicator color='danger' aria-hidden />
      <Text size='sm'>node-2, offline</Text>
    </HStack>
  </VStack>
);

export const DotAlone = () => (
  <VStack gap={8} align='start'>
    <HStack gap={8} align='center'>
      <Indicator color='success' />
    </HStack>
    <HStack gap={8} align='center'>
      <Indicator color='danger' />
    </HStack>
  </VStack>
);
