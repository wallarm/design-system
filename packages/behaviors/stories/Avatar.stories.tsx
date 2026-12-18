import { useState } from 'react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import type { AvatarReason, AvatarStatus, ChangeDetails } from '@wallarm-org/behaviors';
import { AvatarFallback, AvatarImage, AvatarRoot } from '@wallarm-org/behaviors/react';
import { PORTRAIT } from './fixtures/images';

const meta = {
  title: 'Behaviors/Primitives/Avatar',
  component: AvatarRoot,
} satisfies Meta<typeof AvatarRoot>;

export default meta;

const BROKEN = '/does-not-exist.png';

/** The first avatar shows the photo. The second has a broken `src` and the third has none: both show the AB fallback. */
export const Basic: StoryFn<typeof meta> = () => (
  <div>
    <AvatarRoot data-testid='avatar-photo'>
      <AvatarImage src={PORTRAIT} alt='Ada Lovelace' />
      <AvatarFallback>AL</AvatarFallback>
    </AvatarRoot>
    <AvatarRoot data-testid='avatar-broken'>
      <AvatarImage src={BROKEN} alt='Alan Brown' />
      <AvatarFallback>AB</AvatarFallback>
    </AvatarRoot>
    <AvatarRoot data-testid='avatar-none'>
      <AvatarImage src={undefined} alt='Alan Brown' />
      <AvatarFallback>AB</AvatarFallback>
    </AvatarRoot>
  </div>
);

/** Press Break the photo: the fallback shows and the status reads `error` with the reason `image-error`. Press Restore the photo: the photo is back and the status reads `loaded`. */
export const StatusChange: StoryFn<typeof meta> = () => {
  const [src, setSrc] = useState(PORTRAIT);
  const [status, setStatus] = useState<AvatarStatus>('loading');
  const [reason, setReason] = useState('none yet');

  const handleStatusChange = (next: AvatarStatus, details: ChangeDetails<AvatarReason>) => {
    setStatus(next);
    setReason(details.reason);
  };
  const handleToggle = () => setSrc(current => (current === PORTRAIT ? BROKEN : PORTRAIT));

  return (
    <div>
      <AvatarRoot data-testid='avatar-status' onStatusChange={handleStatusChange}>
        <AvatarImage src={src} alt='Ada Lovelace' />
        <AvatarFallback>AL</AvatarFallback>
      </AvatarRoot>
      <button type='button' onClick={handleToggle}>
        {src === PORTRAIT ? 'Break the photo' : 'Restore the photo'}
      </button>
      <output>
        Status: {status} (reason: {reason})
      </output>
    </div>
  );
};

/** No name is visible next to these, so each plate is an image named by `aria-label`, and the initials are `aria-hidden`: a screen reader hears "Grace Hopper, image", not "GH". */
export const Named: StoryFn<typeof meta> = () => (
  <div>
    <AvatarRoot data-testid='avatar-named' role='img' aria-label='Grace Hopper'>
      <AvatarImage src={undefined} alt='' />
      <AvatarFallback aria-hidden='true'>GH</AvatarFallback>
    </AvatarRoot>
    <AvatarRoot data-testid='avatar-named-photo' role='img' aria-label='Ada Lovelace'>
      <AvatarImage src={PORTRAIT} alt='' />
      <AvatarFallback aria-hidden='true'>AL</AvatarFallback>
    </AvatarRoot>
  </div>
);
