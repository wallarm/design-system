// Ported from UI SDK (vercel-labs/ui, 64223f12), Apache-2.0; modified.
import { useEffect, useRef, useState } from 'react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import { useMergedRef, useStickToBottom } from '@wallarm-org/behaviors/react';
import { ArrowDown } from '../../icons';
import { buttonBaseRecipe, buttonRecipe, cardRecipe, cn, focusRingClasses } from '../../recipes';

const meta = {
  title: 'Behaviors/Primitives/StickToBottom',
} satisfies Meta;

export default meta;

const STEPS = ['Resolving packages', 'Compiling', 'Bundling', 'Checking types', 'Running tests'];
const TOTAL = 80;

// No DS log component: a card with a header, a focusable scroller and the outline button, as the
// AttackLog recipe draws them.
const rootClasses = cn(cardRecipe({ color: 'primary' }), 'relative h-auto w-480 gap-0 py-0');
const headerClasses =
  'flex items-center justify-between border-b border-border-primary-light px-16 py-8';
const titleClasses = 'font-medium text-text-primary';
const statusClasses = 'text-text-secondary';
const scrollerClasses = cn(focusRingClasses, 'h-240 overflow-auto py-8 ring-inset');
const lineClasses = 'px-16 font-mono text-xs leading-20 text-text-primary';
// The button's hover overlay sets its own position, so a wrapper places it.
const jumpWrapperClasses = 'absolute bottom-12 left-1/2 -translate-x-1/2 rounded-8 bg-bg-surface-2';
const jumpClasses = cn(
  buttonBaseRecipe({ size: 'small', fullWidth: false }),
  buttonRecipe({ variant: 'outline', color: 'neutral' }),
);

const nextLines = (current: string[]) =>
  current.length >= TOTAL
    ? current
    : current.length === TOTAL - 1
      ? [...current, 'Done in 24s.']
      : [...current, `${STEPS[current.length % STEPS.length]} (${current.length + 1}/${TOTAL})`];

/**
 * Lines stream in and the log stays at its end. Scroll up, or focus Build output and press
 * Up Arrow: the status reads Paused and Jump to latest shows. Click it to scroll back down and
 * follow again.
 */
export const BuildLog: StoryFn<typeof meta> = () => {
  const [lines, setLines] = useState<string[]>([]);
  const scroller = useRef<HTMLDivElement>(null);
  const { ref, state, scrollToBottom } = useStickToBottom();
  const scrollerRef = useMergedRef<HTMLDivElement>(scroller, ref);

  // Stands in for the build's output stream.
  useEffect(() => {
    const timer = setInterval(() => setLines(nextLines), 250);
    return () => clearInterval(timer);
  }, []);

  const jump = () => {
    scrollToBottom({ behavior: 'smooth' });
    // The button leaves the page, so the log takes its focus.
    scroller.current?.focus();
  };

  const status = state.following ? 'Live' : state.unseen ? 'Paused, new lines below' : 'Paused';

  return (
    <div data-testid='stick-to-bottom' className={rootClasses}>
      <div className={headerClasses}>
        <span className={titleClasses}>Build output</span>
        <span className={statusClasses}>{status}</span>
      </div>
      <div
        ref={scrollerRef}
        role='log'
        aria-label='Build output'
        data-testid='build-log'
        // biome-ignore lint/a11y/noNoninteractiveTabindex: a scroller takes focus for its keys, as UI SDK's
        tabIndex={0}
        className={scrollerClasses}
      >
        {lines.map(line => (
          <div key={line} className={lineClasses}>
            {line}
          </div>
        ))}
      </div>
      {!state.following && (
        <div className={jumpWrapperClasses}>
          <button type='button' data-testid='jump-to-latest' className={jumpClasses} onClick={jump}>
            <ArrowDown />
            Jump to latest
          </button>
        </div>
      )}
    </div>
  );
};
