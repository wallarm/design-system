// Do / Don't instances for the docs site (InputGroup.guide.md). Not stories and not published.
import { Input } from '../Input';
import { InputGroup } from './InputGroup';
import { InputGroupAddon } from './InputGroupAddon';
import { InputGroupText } from './InputGroupText';

export const PrefixInAddon = () => (
  <div className='w-280'>
    <InputGroup>
      <InputGroupAddon variant='outline'>
        <InputGroupText>https://</InputGroupText>
      </InputGroupAddon>
      <Input placeholder='api.example.com' aria-label='Domain' />
    </InputGroup>
  </div>
);

export const PrefixInPlaceholder = () => (
  <div className='w-280'>
    <InputGroup>
      <Input placeholder='https://api.example.com' aria-label='Domain' />
    </InputGroup>
  </div>
);
