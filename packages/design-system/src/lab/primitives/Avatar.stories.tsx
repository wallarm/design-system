import { useState } from 'react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import type { AvatarStatus } from '@wallarm-org/behaviors';
import { AvatarFallback, AvatarImage, AvatarRoot } from '@wallarm-org/behaviors/react';
import {
  avatarFallbackRecipe,
  avatarImageClasses,
  avatarPlateRecipe,
  avatarRecipe,
  buttonBaseRecipe,
  buttonRecipe,
  cn,
} from '../../recipes';

const meta = {
  title: 'Behaviors/Primitives/Avatar',
  component: AvatarRoot,
} satisfies Meta<typeof AvatarRoot>;

export default meta;

// Deterministic "photo": no network, identical pixels in every run (the DS story's).
const PHOTO = `data:image/svg+xml;utf8,${encodeURIComponent(
  "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'><rect width='64' height='64' fill='#8ec5fc'/><circle cx='32' cy='26' r='12' fill='#f6d5b8'/><rect x='14' y='42' width='36' height='22' rx='11' fill='#4b6cb7'/></svg>",
)}`;
const BROKEN = '/does-not-exist.png';

// The DS Avatar at its default `lg` size (32px plate), from its recipes. `AvatarRoot` renders no
// element, so the span is the DS root. Both parts write `hidden`, which a display class overrides:
// the image and fallback recipes keep it with `data-[state=hidden]:hidden`.
const root = avatarRecipe({ size: 'lg' });
const plate = avatarPlateRecipe({ size: 'lg' });
const image = cn(plate, avatarImageClasses);
const fallback = cn(plate, avatarFallbackRecipe({ size: 'lg', initials: true }));
const button = cn(
  buttonBaseRecipe({ size: 'medium', fullWidth: false }),
  buttonRecipe({ variant: 'outline', color: 'neutral' }),
);
const note = 'text-sm text-text-secondary';

const SOURCES = [
  { name: 'photo', src: PHOTO },
  { name: 'broken', src: BROKEN },
  { name: 'none', src: undefined },
];

const renderAvatar = ({ name, src }: { name: string; src?: string }) => (
  <AvatarRoot key={name}>
    <span data-testid={`avatar-${name}`} className={root}>
      <AvatarImage data-testid={`avatar-${name}--image`} src={src} alt='' className={image} />
      <AvatarFallback data-testid={`avatar-${name}--fallback`} className={fallback}>
        AB
      </AvatarFallback>
    </span>
  </AvatarRoot>
);

/** The first avatar shows the photo. The second has a broken `src` and the third has none: both show the AB fallback. */
export const Basic: StoryFn<typeof meta> = () => (
  <div data-testid='avatars' className='flex gap-12'>
    {SOURCES.map(renderAvatar)}
  </div>
);

/** Press Break the photo: the fallback shows and the status reads `error`. Press Restore the photo: the photo is back and the status reads `loaded`. */
export const StatusChange: StoryFn<typeof meta> = () => {
  const [src, setSrc] = useState(PHOTO);
  const [status, setStatus] = useState<AvatarStatus>('loading');
  const handleToggle = () => setSrc(current => (current === PHOTO ? BROKEN : PHOTO));

  return (
    <div data-testid='avatar-status' className='flex items-center gap-12'>
      <AvatarRoot onStatusChange={setStatus}>
        <span className={root}>
          <AvatarImage src={src} alt='Ada Lovelace' className={image} />
          <AvatarFallback className={fallback}>AL</AvatarFallback>
        </span>
      </AvatarRoot>
      <button type='button' className={button} onClick={handleToggle}>
        {src === PHOTO ? 'Break the photo' : 'Restore the photo'}
      </button>
      <span className={note}>Status: {status}</span>
    </div>
  );
};
