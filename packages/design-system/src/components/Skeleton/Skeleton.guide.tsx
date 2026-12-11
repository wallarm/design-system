// Do / Don't instances for the docs site (Skeleton.guide.md). Not stories and not published.
import { HStack, VStack } from '../Stack';
import { Skeleton } from './Skeleton';

export const ContentShaped = () => (
  <HStack gap={12} align='center'>
    <Skeleton width='36px' height='36px' rounded='full' />
    <VStack gap={8}>
      <Skeleton width='180px' height='16px' />
      <Skeleton width='120px' height='12px' />
    </VStack>
  </HStack>
);

export const OneBigBlock = () => <Skeleton width='240px' height='64px' />;
