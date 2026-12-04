// Ported from UI SDK (vercel-labs/ui, 64223f12), Apache-2.0; modified.
import { useEffect, useState } from 'react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import { useStickToBottom } from '@wallarm-org/behaviors/react';
import { buttonBaseRecipe, buttonRecipe, cn } from '../../recipes';

const meta = {
  title: 'Behaviors Lab/Primitives/StickToBottom',
  parameters: {
    docs: {
      description: {
        component:
          'The stick-to-bottom behavior (`createStickToBottom` through `useStickToBottom`), after UI SDK `examples/behaviors/react/stick-to-bottom.tsx`: a build log streams a line every 250 ms and stays at its end while the reader is there. Scroll up (wheel, touch, or ArrowUp/PageUp/Home with the log focused) and it stops following, so the reader can read; "Jump to latest" shows while it is not following and follows again. Utility classes are only for readability.',
      },
    },
  },
} satisfies Meta;

export default meta;

const STEPS = ['Resolving packages', 'Compiling', 'Bundling', 'Checking types', 'Running tests'];
const TOTAL = 80;

const jumpClasses = cn(
  buttonBaseRecipe({ size: 'small', fullWidth: false }),
  buttonRecipe({ variant: 'outline', color: 'neutral' }),
  'self-start',
);

const nextLines = (current: string[]) =>
  current.length >= TOTAL
    ? current
    : current.length === TOTAL - 1
      ? [...current, 'Done in 24s.']
      : [...current, `${STEPS[current.length % STEPS.length]} (${current.length + 1}/${TOTAL})`];

/** A build log that follows its end while lines stream in; scroll up to read, jump back to follow. */
export const BuildLog: StoryFn<typeof meta> = () => {
  const [lines, setLines] = useState<string[]>([]);
  const { ref, state, scrollToBottom } = useStickToBottom();

  useEffect(() => {
    const timer = setInterval(() => setLines(nextLines), 250);
    return () => clearInterval(timer);
  }, []);

  const jump = () => scrollToBottom({ behavior: 'smooth' });

  return (
    <div className='flex w-400 flex-col gap-8'>
      <div
        ref={ref}
        role='log'
        aria-label='Build output'
        data-testid='build-log'
        // biome-ignore lint/a11y/noNoninteractiveTabindex: a scroller takes focus for its keys, as UI SDK's
        tabIndex={0}
        className='h-240 overflow-auto border border-border-primary px-8 py-4 font-mono text-sm text-text-primary'
      >
        {lines.map(line => (
          <div key={line}>{line}</div>
        ))}
      </div>
      {!state.following && (
        <button type='button' data-testid='jump-to-latest' className={jumpClasses} onClick={jump}>
          Jump to latest
        </button>
      )}
    </div>
  );
};
