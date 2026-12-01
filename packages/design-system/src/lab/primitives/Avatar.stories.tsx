import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import { AvatarFallback, AvatarImage, AvatarRoot } from '@wallarm-org/behaviors/react';

const meta = {
  title: 'Behaviors Lab/Primitives/Avatar',
  component: AvatarRoot,
  parameters: {
    docs: {
      description: {
        component:
          "Unstyled Avatar primitive on the behaviors kernel: UI SDK's image watcher with Zag's status rules. The image and the fallback both stay mounted and toggle `hidden` / `data-state`; an image already decoded at bind never shows the fallback, a missing or broken `src` reports `error`, and a `src` change goes back to the fallback until the new image settles. `Root` renders no element. Utility classes are only for readability.",
      },
    },
  },
} satisfies Meta<typeof AvatarRoot>;

export default meta;

// Deterministic "photo": no network, identical pixels in every run (the DS story's).
const PHOTO = `data:image/svg+xml;utf8,${encodeURIComponent(
  "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'><rect width='64' height='64' fill='#8ec5fc'/><circle cx='32' cy='26' r='12' fill='#f6d5b8'/><rect x='14' y='42' width='36' height='22' rx='11' fill='#4b6cb7'/></svg>",
)}`;

const SOURCES = [
  { name: 'photo', src: PHOTO },
  { name: 'broken', src: '/does-not-exist.png' },
  { name: 'none', src: undefined },
];

const renderAvatar = ({ name, src }: { name: string; src?: string }) => (
  <AvatarRoot key={name}>
    <span
      data-testid={`avatar-${name}`}
      className='flex size-40 items-center justify-center overflow-hidden rounded-full bg-states-primary-hover text-text-secondary'
    >
      <AvatarImage data-testid={`avatar-${name}--image`} src={src} alt='' className='size-full' />
      <AvatarFallback data-testid={`avatar-${name}--fallback`}>AB</AvatarFallback>
    </span>
  </AvatarRoot>
);

/** A photo, a broken `src` and no `src`: the last two show the fallback. */
export const Basic: StoryFn<typeof meta> = () => (
  <div data-testid='avatars' className='flex gap-12'>
    {SOURCES.map(renderAvatar)}
  </div>
);
