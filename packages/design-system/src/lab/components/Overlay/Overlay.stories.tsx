import type { FC } from 'react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import * as DsStories from '../../../components/Overlay/Overlay.stories';
import { VStack } from '../../../components/Stack';
import { Text } from '../../../components/Text';
import { Overlay } from './index';

const DESCRIPTION = [
  'The lab Overlay above, the DS `Overlay` story below.',
  'The twin re-exports the DS scrim (a fixed `div`, no Ark and no behavior), so markup, classes and look are the same code.',
  'Each half is a painted-contained box, so its `fixed inset-0` scrim covers that box and not the whole canvas.',
].join(' ');

const meta = {
  title: 'Behaviors/Components/Overlay',
  component: Overlay,
  parameters: {
    layout: 'fullscreen',
    docs: { description: { component: DESCRIPTION } },
  },
} satisfies Meta<typeof Overlay>;

export default meta;

// The DS stories, rendered as components next to the lab version.
const Ds = DsStories as unknown as Record<Exclude<keyof typeof DsStories, 'default'>, FC>;

const label = 'text-xs text-text-secondary mb-8';
// `contain: paint` makes the box the containing block of the fixed scrim inside it.
const page = 'relative h-160 overflow-hidden p-24 [contain:paint]';
// The DS story's decorator text, so both halves read the same.
const TEXT = [
  'Lorem Ipsum is simply dummy text of the printing and typesetting industry. Lorem Ipsum has',
  "been the industry's standard dummy text ever since the 1500s, when an unknown printer took",
  'a galley of type and scrambled it to make a type specimen book. It has survived not only',
  'five centuries, but also the leap into electronic typesetting, remaining essentially',
  'unchanged. It was popularised in the 1960s with the release of Letraset sheets containing',
  'Lorem Ipsum passages, and more recently with desktop publishing software like Aldus',
  'PageMaker including versions of Lorem Ipsum. Why do we use it? It is a long established',
  'fact that a reader will be distracted by the readable content of a page when looking at',
  'its layout. The point of using Lorem Ipsum is that it has a more-or-less normal',
  "distribution of letters, as opposed to using 'Content here, content here', making it look",
  'like readable English. Many desktop publishing packages and web page editors now use Lorem',
  "Ipsum as their default model text, and a search for 'lorem ipsum' will uncover many web",
  'sites still in their infancy. Various versions have evolved over the years, sometimes by',
  'accident, sometimes on purpose (injected humour and the like). Where does it come from?',
  'Contrary to popular belief, Lorem Ipsum is not simply random text. It has roots in a piece',
  'of classical Latin literature from 45 BC, making it over 2000 years old. Richard',
  'McClintock, a Latin professor at Hampden-Sydney College in Virginia, looked up one of the',
  'more obscure Latin words, consectetur, from a Lorem Ipsum passage, and going through the',
  'cites of the word in classical literature, discovered the undoubtable source. Lorem Ipsum',
  'comes from sections 1.10.32 and 1.10.33 of "de Finibus Bonorum et Malorum" (The Extremes',
  'of Good and Evil) by Cicero, written in 45 BC. This book is a treatise on the theory of',
  'ethics, very popular during the Renaissance. The first line of Lorem Ipsum, "Lorem ipsum',
  'dolor sit amet..", comes from a line in section 1.10.32. The standard chunk of Lorem Ipsum',
  'used since the 1500s is reproduced below for those interested. Sections 1.10.32 and',
  '1.10.33 from "de Finibus Bonorum et Malorum" by Cicero are also reproduced in their exact',
  'original form, accompanied by English versions from the 1914 translation by H. Rackham.',
].join(' ');

/** The scrim over a page of text, lab above and DS below. */
export const Basic: StoryFn<typeof meta> = () => (
  <VStack gap={32} className='p-24'>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <div className={page}>
        <Text>{TEXT}</Text>
        <Overlay data-testid='overlay' />
      </div>
    </div>
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <div className={page}>
        <Text>{TEXT}</Text>
        <Ds.Basic />
      </div>
    </div>
  </VStack>
);
