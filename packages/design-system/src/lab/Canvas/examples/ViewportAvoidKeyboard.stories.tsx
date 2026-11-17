// Ported from UI SDK (vercel-labs/ui, 220c1a0), Apache-2.0; modified.
import { type ChangeEvent, useEffect, useRef, useState } from 'react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import { bindAvoidKeyboard } from '@wallarm-org/behaviors';

const meta = {
  title: 'Behaviors Lab/Canvas/ViewportAvoidKeyboard',
  parameters: {
    layout: 'centered',
    docs: {
      description: {
        component:
          'UI SDK’s `viewport-avoid-keyboard` example on the behaviors kernel (`bindAvoidKeyboard`, behavior as UI SDK 220c1a0). While the on-screen keyboard is open, the pill lifts by as much of it as the keyboard covers, through its `translate`, also as the page or a container scrolls, and gets `data-keyboard`; closed, it goes back. A desktop browser has no on-screen keyboard: open this on a phone, tap the list, then scroll with the keyboard open. The pill’s count is a polite live region.',
      },
    },
  },
} satisfies Meta;

export default meta;

const groceries = 'Groceries\n- oat milk\n- lemons';

const count = (text: string) => text.split('\n').filter(line => line.startsWith('-')).length;

export const ViewportAvoidKeyboard: StoryFn = () => {
  const [items, setItems] = useState(count(groceries));
  const lift = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = lift.current;
    return el ? bindAvoidKeyboard(el) : undefined;
  }, []);
  const handleChange = (event: ChangeEvent<HTMLTextAreaElement>) =>
    setItems(count(event.target.value));
  return (
    <div
      data-slot='groceries'
      className='relative box-border flex h-240 w-320 max-w-full flex-col gap-8 rounded-10 bg-bg-surface-1 p-12 shadow-sm'
    >
      <textarea
        aria-label='Groceries'
        rows={4}
        defaultValue={groceries}
        onChange={handleChange}
        className='h-96 w-full resize-none rounded-8 border border-border-primary bg-bg-surface-1 px-8 py-4 text-sm text-text-primary focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-focus-primary'
      />
      <p data-slot='hint' className='m-0 text-xs leading-20 text-text-secondary'>
        On a phone, tap the list, then scroll the page with the keyboard open.
      </p>
      <div
        ref={lift}
        data-slot='groceries-lift'
        className='pointer-events-none absolute inset-x-0 bottom-0 flex justify-center pb-16'
      >
        <p
          aria-live='polite'
          data-slot='groceries-pill'
          className='m-0 rounded-full bg-bg-strong-primary px-12 py-6 text-xs leading-20 text-text-primary-alt shadow-md'
        >
          {items === 1 ? '1 item' : `${items} items`} · Saved
        </p>
      </div>
    </div>
  );
};
