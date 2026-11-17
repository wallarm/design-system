// Ported from UI SDK (vercel-labs/ui, 220c1a0), Apache-2.0; modified.
import { useEffect, useRef, useState } from 'react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import { bindViewport, type ViewportState } from '@wallarm-org/behaviors';

const meta = {
  title: 'Behaviors Lab/Canvas/ViewportBind',
  parameters: {
    layout: 'centered',
    docs: {
      description: {
        component:
          'UI SDK’s `viewport-bind` example on the behaviors kernel (`bindViewport`, behavior as UI SDK 220c1a0). The stack follows the visual viewport: `--keyboard-inset`, `--visual-viewport-width`, `--visual-viewport-height`, `--visual-viewport-top` and `data-keyboard` while the on-screen keyboard covers the page. The log hears each change once, and once at the start. A desktop browser has no on-screen keyboard: open this on a phone and tap the field. The field is a plain label and input: UI SDK’s own Field also marks its parts `data-focused` while focused, which this one leaves to the focus ring (the parity probe’s only difference).',
      },
    },
  },
} satisfies Meta;

export default meta;

const describe = (viewport: ViewportState) =>
  `Keyboard ${viewport.keyboard}px, panned ${viewport.offsetTop}px, zoom ${Math.round(viewport.scale * 100)}%`;

export const ViewportBind: StoryFn = () => {
  const ref = useRef<HTMLDivElement>(null);
  const [log, setLog] = useState<{ id: number; text: string }[]>([]);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const handleChange = (viewport: ViewportState) => {
      const text = describe(viewport);
      setLog(lines =>
        lines.at(-1)?.text === text ? lines : [...lines, { id: lines.length, text }],
      );
    };
    return bindViewport(el, { onChange: handleChange });
  }, []);
  return (
    <div className='flex items-start gap-16'>
      <div ref={ref} data-slot='stack' className='flex w-320 flex-col items-start'>
        <label data-slot='field' className='flex w-full flex-col text-sm text-text-primary'>
          <span data-slot='field-label' className='leading-20'>
            Message
          </span>
          <input
            data-slot='field-control'
            placeholder='Tap here on a phone'
            className='h-34 w-full rounded-8 border border-border-primary bg-bg-surface-1 px-8 text-sm text-text-primary focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-focus-primary'
          />
        </label>
      </div>
      <ol data-slot='log' aria-label='Log' className='w-240 font-mono text-xs text-text-secondary'>
        {log.map(line => (
          <li key={line.id}>{line.text}</li>
        ))}
      </ol>
    </div>
  );
};
