// Do / Don't instances for the docs site (Avatar.guide.md). Not stories and not published.
import { HStack } from '../Stack';
import { Avatar } from './Avatar';
import { AvatarFallback } from './AvatarFallback';

export const InitialsFallback = () => (
  <HStack gap={8}>
    <Avatar aria-label='Ada Lovelace'>
      <AvatarFallback name='Ada Lovelace' />
    </Avatar>
    <Avatar aria-label='Grace Hopper'>
      <AvatarFallback name='Grace Hopper' />
    </Avatar>
    <Avatar aria-label='Alan Turing'>
      <AvatarFallback name='Alan Turing' />
    </Avatar>
  </HStack>
);

export const AnonymousFallback = () => (
  <HStack gap={8}>
    <Avatar aria-label='Ada Lovelace'>
      <AvatarFallback />
    </Avatar>
    <Avatar aria-label='Grace Hopper'>
      <AvatarFallback />
    </Avatar>
    <Avatar aria-label='Alan Turing'>
      <AvatarFallback />
    </Avatar>
  </HStack>
);
