import { type CSSProperties, type FC, type ReactNode, useLayoutEffect, useState } from 'react';

import { Presence } from '@ark-ui/react/presence';

import { cn } from '../../../utils/cn';
import { Collapse } from '../../../utils/Collapse';
import { useTestId } from '../../../utils/testId';

interface WallyFooterSectionProps {
  open: boolean;
  slot: string;
  children: ReactNode;
  /** Keep a resolved approval in the space its pending card occupied until the dock closes. */
  reserveHeight?: boolean;
}

/** Retains the outgoing payload through Collapse's exit; spacing is inside the clipped child. */
export const WallyFooterSection: FC<WallyFooterSectionProps> = ({
  open,
  slot,
  children,
  reserveHeight = false,
}) => {
  const testId = useTestId(slot);
  const [retained, setRetained] = useState(children);
  const [height, setHeight] = useState(0);
  const [contentEl, setContentEl] = useState<HTMLDivElement | null>(null);
  if (open && retained !== children) setRetained(children);

  useLayoutEffect(() => {
    const node = contentEl;
    if (!node || !open || !reserveHeight) return;
    const measure = () =>
      setHeight(previous => Math.max(previous, node.getBoundingClientRect().height));
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    return () => observer.disconnect();
  }, [contentEl, open, reserveHeight]);

  const size: CSSProperties & { '--footer-content-height': string } = {
    '--footer-content-height': `${height}px`,
  };

  return (
    <Presence asChild present={open} lazyMount unmountOnExit onExitComplete={() => setHeight(0)}>
      <Collapse
        open={open}
        inertWhenClosed
        aria-hidden={!open || undefined}
        data-slot='wally-footer-section'
        data-testid={testId}
        className='group/footer-section data-[state=closed]:animate-[ds-presence-hold_var(--transition-duration-panel)_linear] motion-reduce:data-[state=closed]:grid-rows-[1fr] motion-reduce:data-[state=closed]:[animation-duration:var(--transition-duration-fade-exit)] motion-safe:starting:grid-rows-[0fr]'
      >
        <div
          className={cn(
            'pb-16 transition-opacity duration-fade ease-out group-data-[state=closed]/footer-section:opacity-0 group-data-[state=closed]/footer-section:duration-fade-exit starting:opacity-0',
          )}
        >
          <div
            ref={setContentEl}
            style={size}
            className={cn(
              'flex flex-col gap-16',
              reserveHeight && 'min-h-(--footer-content-height)',
            )}
          >
            {open ? children : retained}
          </div>
        </div>
      </Collapse>
    </Presence>
  );
};

WallyFooterSection.displayName = 'WallyFooterSection';
