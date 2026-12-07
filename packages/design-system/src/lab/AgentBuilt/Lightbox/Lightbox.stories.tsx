import { useState } from 'react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import {
  LANDSCAPE,
  PORTRAIT,
  TALL_BANDS,
  WIDE_BANDS,
} from '../../../components/ImageCropper/stories/fixtures';
import {
  Lightbox,
  LightboxCaption,
  LightboxClose,
  LightboxControls,
  LightboxCounter,
  LightboxImage,
  type LightboxItem,
  LightboxNext,
  LightboxPrevious,
  LightboxThumbnail,
  LightboxViewer,
} from './index';

const meta = {
  title: 'Behaviors/Lab/Agent-built/Lightbox',
  component: Lightbox,
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component:
          'A row of thumbnails that open a modal image viewer with previous and next buttons, a caption and a counter. An agent with no prior context built it from the shipped `@wallarm-org/behaviors` docs and the DS recipes, on a primitive of its own; the viewer is a behaviors dialog. Each `LightboxThumbnail` carries its image (`src`, `alt`, `caption`), so the consumer composes the gallery and the viewer shows the images in the order their thumbnails render. The value is the open image id, `null` while closed. Previous, next and the arrow keys wrap around (swapped right to left); on close, focus goes to the thumbnail of the last image shown.',
      },
    },
  },
} satisfies Meta<typeof Lightbox>;

export default meta;

const SCREENSHOTS: LightboxItem[] = [
  { id: 'login', src: LANDSCAPE, alt: 'Login page', caption: 'Login page, before the attack' },
  {
    id: 'profile',
    src: PORTRAIT,
    alt: 'Profile page',
    caption: 'Profile page with the injected script',
  },
  { id: 'wide', src: WIDE_BANDS, alt: 'Response body diff' },
  { id: 'tall', src: TALL_BANDS, alt: 'Request headers' },
];

/** Use for a few screenshots attached to an incident, opened one at a time. */
export const Basic: StoryFn<typeof meta> = () => (
  <Lightbox aria-label='Incident screenshots' data-testid='lightbox'>
    {SCREENSHOTS.map(item => (
      <LightboxThumbnail
        key={item.id}
        value={item.id}
        src={item.src}
        alt={item.alt}
        caption={item.caption}
      />
    ))}
    <LightboxViewer>
      <LightboxClose />
      <LightboxImage />
      <LightboxCaption />
      <LightboxControls>
        <LightboxPrevious />
        <LightboxCounter />
        <LightboxNext />
      </LightboxControls>
    </LightboxViewer>
  </Lightbox>
);

/** Controlled: `value` and `onValueChange` keep the open image outside; `null` is closed. */
export const Controlled: StoryFn<typeof meta> = () => {
  const [value, setValue] = useState<string | null>(null);
  const handleValueChange = (next: string | null) => setValue(next);
  return (
    <div className='flex flex-col gap-12'>
      <Lightbox
        aria-label='Incident screenshots'
        value={value}
        onValueChange={handleValueChange}
        data-testid='lightbox'
      >
        {SCREENSHOTS.map(item => (
          <LightboxThumbnail
            key={item.id}
            value={item.id}
            src={item.src}
            alt={item.alt}
            caption={item.caption}
          />
        ))}
        <LightboxViewer>
          <LightboxClose />
          <LightboxImage />
          <LightboxCaption />
          <LightboxControls>
            <LightboxPrevious />
            <LightboxCounter />
            <LightboxNext />
          </LightboxControls>
        </LightboxViewer>
      </Lightbox>
      <p className='text-sm text-text-secondary' data-testid='lightbox--state'>
        Open: {value ?? 'none'}
      </p>
    </div>
  );
};

const formatCounter = (position: number, total: number) => `Screenshot ${position} / ${total}`;

/** Thumbnails take children in place of the image, and the counter takes a `format`. */
export const CustomContent: StoryFn<typeof meta> = () => (
  <Lightbox aria-label='Incident screenshots' data-testid='lightbox'>
    {SCREENSHOTS.map(item => (
      <LightboxThumbnail
        key={item.id}
        value={item.id}
        src={item.src}
        alt={item.alt}
        caption={item.caption}
        className='flex w-auto items-center px-12 text-sm text-text-primary'
      >
        {item.alt}
      </LightboxThumbnail>
    ))}
    <LightboxViewer>
      <LightboxClose />
      <LightboxImage />
      <LightboxCaption />
      <LightboxControls>
        <LightboxPrevious />
        <LightboxCounter format={formatCounter} />
        <LightboxNext />
      </LightboxControls>
    </LightboxViewer>
  </Lightbox>
);
