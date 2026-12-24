import { useLayoutEffect, useRef, useState } from 'react';

import { bindOverflowFit } from '@wallarm-org/behaviors';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';

import { cn, tagRecipe } from '../../../../recipes';

// The example of the "bindOverflowFit" page: a row of tags that folds into "+N".

const meta = {
  title: 'Behaviors/Examples/Behaviors/Lists/bindOverflowFit',
  tags: ['!dev', '!autodocs'],
} satisfies Meta;

export default meta;

const TAGS = ['XSS', 'BOLA', 'SQL Injection', 'Scanner', 'CSRF', 'XXE', 'RCE', 'LFI', 'IDOR'];
const tag = cn(tagRecipe(), 'shrink-0');
const box = 'w-320 resize-x overflow-hidden rounded-8 border border-border-primary p-8';

/** Drag the box's corner narrower: the last tags fold into "+N", and come back as it widens. */
export const Basic: StoryFn = () => {
  const rowRef = useRef<HTMLDivElement>(null);
  const layerRef = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState<number[] | null>(null);
  useLayoutEffect(() => {
    const row = rowRef.current;
    const layer = layerRef.current;
    if (!row || !layer) return;
    const measured = () => [...layer.children];
    return bindOverflowFit(row, {
      items: () => measured().slice(0, -1),
      overflow: () => measured().at(-1),
      min: 1,
      report: setVisible,
    });
  }, []);
  const shown = visible ?? TAGS.map((_, index) => index);
  return (
    <div data-testid='bind-overflow-fit-basic' className={box}>
      {/* Every tag and the widest "+N", for their widths. */}
      <div ref={layerRef} aria-hidden='true' className='invisible absolute flex gap-4'>
        {TAGS.map(name => (
          <span key={name} className={tag}>
            {name}
          </span>
        ))}
        <span className={tag}>+{TAGS.length}</span>
      </div>
      <div ref={rowRef} className='flex w-full min-w-0 gap-4'>
        {shown.map(index => (
          <span key={TAGS[index]} className={tag}>
            {TAGS[index]}
          </span>
        ))}
        {shown.length < TAGS.length && <span className={tag}>+{TAGS.length - shown.length}</span>}
      </div>
    </div>
  );
};
