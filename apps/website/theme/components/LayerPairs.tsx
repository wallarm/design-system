import type { ReactNode } from 'react';

import { FoundationPairs, type Pair } from './FoundationPairs';

const LINE = 'h-2 rounded-full bg-bg-primary';
const BTN = 'h-[20px] w-[48px] rounded-6 border border-border-primary bg-bg-surface-1';

/** A small screen: a page, and what is laid over it in the order given (later is higher). */
function Screen({ children }: { children: ReactNode }) {
  return (
    <div className='relative h-[152px] w-[264px] overflow-hidden rounded-8 border border-border-primary-light bg-bg-page-bg'>
      <div className='flex flex-col gap-8 p-16'>
        <span className='h-2 w-[96px] rounded-full bg-bg-strong-primary' />
        <span className={`${LINE} w-[176px]`} />
        <span className={`${LINE} w-[144px]`} />
        <span className={`${LINE} w-[160px]`} />
      </div>
      {children}
    </div>
  );
}

const backdrop = <span className='absolute inset-0 bg-component-dialog-overlay' />;
const widget = (
  <span className='absolute bottom-12 left-12 size-32 rounded-full border border-border-brand bg-bg-fill-brand' />
);

function DrawerPanel({ footer }: { footer?: boolean }) {
  return (
    <span className='absolute inset-y-4 right-4 flex w-[128px] flex-col justify-between rounded-8 border border-border-primary-light bg-bg-surface-2 p-12 shadow-xl'>
      <span className='flex flex-col gap-8'>
        <span className='h-2 w-[64px] rounded-full bg-bg-strong-primary' />
        <span className={`${LINE} w-[96px]`} />
        <span className={`${LINE} w-[80px]`} />
        <span className={`${LINE} w-[88px]`} />
      </span>
      {footer && (
        <span className='flex justify-end gap-4'>
          <span className={BTN} />
          <span className={BTN} />
        </span>
      )}
    </span>
  );
}

const bar = (
  <span className='absolute bottom-12 left-[56px] flex gap-4 rounded-8 border border-border-primary bg-bg-surface-2 p-4 shadow-lg'>
    <span className={BTN} />
    <span className={BTN} />
    <span className={BTN} />
  </span>
);

const PAIRS: Pair[] = [
  {
    title: 'Keep your own floating element under the backdrop',
    do: {
      caption: 'A chat widget below z-index 40 dims with the page when a drawer opens.',
      example: (
        <Screen>
          {widget}
          {backdrop}
          <DrawerPanel />
        </Screen>
      ),
    },
    dont: {
      caption: 'At 40 or higher it shines through the backdrop and stays clickable.',
      example: (
        <Screen>
          {backdrop}
          {widget}
          <DrawerPanel />
        </Screen>
      ),
    },
  },
  {
    title: 'Put bulk actions of a drawer table in its footer',
    do: {
      caption: 'Buttons in DrawerFooter belong to the drawer and stay above the page.',
      example: (
        <Screen>
          {backdrop}
          <DrawerPanel footer />
        </Screen>
      ),
    },
    dont: {
      caption: 'TableActionBar sits on the same layer as the drawer: the drawer covers it.',
      example: (
        <Screen>
          {backdrop}
          {bar}
          <DrawerPanel />
        </Screen>
      ),
    },
  },
];

/** The layering rules that are easier to see than to read, as Do / Don't pairs. */
export function LayerPairs() {
  return <FoundationPairs slot='layer-pairs' pairs={PAIRS} />;
}

LayerPairs.displayName = 'LayerPairs';

// Rspress injects markdown.globalComponents as default imports.
export default LayerPairs;
