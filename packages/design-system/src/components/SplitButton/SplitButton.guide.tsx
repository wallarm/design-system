// Do / Don't instances for the docs site (SplitButton.guide.md). Not stories and not published.
import { ChevronDown } from '../../icons/ChevronDown';
import { Button } from '../Button';
import { SplitButton } from './SplitButton';

export const MatchingHalves = () => (
  <SplitButton aria-label='Save'>
    <Button variant='primary' color='brand'>
      Save rule
    </Button>
    <Button variant='primary' color='brand' aria-label='More save options'>
      <ChevronDown />
    </Button>
  </SplitButton>
);

export const MismatchedHalves = () => (
  <SplitButton aria-label='Save'>
    <Button variant='primary' color='brand'>
      Save rule
    </Button>
    <Button variant='outline' color='neutral' aria-label='More save options'>
      <ChevronDown />
    </Button>
  </SplitButton>
);
