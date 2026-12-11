// Do / Don't instances for the docs site (Textarea.guide.md). Not stories and not published.
import { Input } from '../Input';
import { Textarea } from './Textarea';

export const RoomToWrap = () => (
  <div className='w-280'>
    <Textarea
      aria-label='Description'
      defaultValue='Blocks requests to the login endpoint from IP addresses with more than five failed attempts in a minute.'
    />
  </div>
);

export const LongTextInInput = () => (
  <div className='w-280'>
    <Input
      aria-label='Description'
      defaultValue='Blocks requests to the login endpoint from IP addresses with more than five failed attempts in a minute.'
    />
  </div>
);
