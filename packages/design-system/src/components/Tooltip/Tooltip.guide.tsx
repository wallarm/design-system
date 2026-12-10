// Do / Don't instances for the docs site (Tooltip.guide.md). Not stories and not published.
import { Info } from '../../icons';
import { Button } from '../Button';
import { HStack } from '../Stack';
import { Text } from '../Text';
import { Tooltip } from './Tooltip';
import { TooltipContent } from './TooltipContent';
import { TooltipTrigger } from './TooltipTrigger';

export const FocusableTrigger = () => (
  <HStack gap={4} align='center'>
    <Text size='sm'>Rate limit</Text>
    <Tooltip>
      <TooltipTrigger asChild>
        <Button variant='ghost' color='neutral' size='small' aria-label='About the rate limit'>
          <Info />
        </Button>
      </TooltipTrigger>
      <TooltipContent>Counted for each IP address</TooltipContent>
    </Tooltip>
  </HStack>
);

export const BareIconTrigger = () => (
  <HStack gap={4} align='center'>
    <Text size='sm'>Rate limit</Text>
    <Tooltip>
      <TooltipTrigger asChild>
        <span className='inline-flex text-icon-secondary'>
          <Info size='sm' />
        </span>
      </TooltipTrigger>
      <TooltipContent>Counted for each IP address</TooltipContent>
    </Tooltip>
  </HStack>
);
