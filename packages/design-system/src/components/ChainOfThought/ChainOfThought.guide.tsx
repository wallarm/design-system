// Do / Don't instances for the docs site (ChainOfThought.guide.md). Not stories and not published.
import { Plug, Search } from '../../icons';
import { ChainOfThought } from './ChainOfThought';
import { ChainOfThoughtStep } from './ChainOfThoughtStep';

export const FailureInWords = () => (
  <ChainOfThought>
    <ChainOfThoughtStep icon={<Search />} label='Searched for blocked requests' />
    <ChainOfThoughtStep icon={<Plug />} label='get_attacks failed' status='error' />
  </ChainOfThought>
);

export const FailureByColor = () => (
  <ChainOfThought>
    <ChainOfThoughtStep icon={<Search />} label='Searched for blocked requests' />
    <ChainOfThoughtStep icon={<Plug />} label='get_attacks' status='error' />
  </ChainOfThought>
);
