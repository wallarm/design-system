// Do / Don't instances for the docs site (HttpMethod.guide.md). Not stories and not published.
import { Code } from '../Code';
import { HStack } from '../Stack';
import { HttpMethod } from './HttpMethod';

export const UppercaseMethod = () => (
  <HStack gap={8}>
    <HttpMethod method='DELETE' />
    <Code size='m'>/api/users/42</Code>
  </HStack>
);

export const LowercaseMethod = () => (
  <HStack gap={8}>
    <HttpMethod method='delete' />
    <Code size='m'>/api/users/42</Code>
  </HStack>
);
