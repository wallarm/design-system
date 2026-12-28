import { type FC, useEffect } from 'react';

import type { PositionOptions } from '@wallarm-org/behaviors';
import { PopoverRoot } from '@wallarm-org/behaviors/react';

import { PopoverContent } from '../../../Popover';
import { Separator } from '../../../Separator';
import { useFloatingRecomputeOn } from '../../hooks/useFloatingRecomputeOn';
import { toKernelPositioning } from '../../lib/dom';

export interface FieldMenuPopoverProps {
  /** Menu open AND a described field is highlighted. */
  open: boolean;
  /** Filter name, shown monospace, matching the menu label's casing. */
  title: string;
  /** Short "what it filters by" description. */
  description: string;
  /** Optional monospace example block (wildcards, path patterns, ranges, IDs). */
  example?: string;
  /** Live rect of the highlighted row the popover aligns to. */
  getAnchorRect: () => DOMRect | null;
  /** Highlighted id; a change pokes a reposition as the anchor swaps between rows. */
  repositionKey: string;
}

// Anchored to the right of the field menu, aligned to the highlighted row's top;
// flips left near the right viewport edge. 4px gap from the menu edge (AS-1060).
const POPOVER_POSITIONING: PositionOptions = {
  placement: 'right-start',
  gutter: 4,
  flip: true,
  overflowPadding: 8,
};

/**
 * Discovery popover for the field-selection menu: on hover or keyboard focus of a
 * filter attribute, surfaces its title, description, and optional example (AS-1060).
 * Fully controlled by `open` + `getAnchorRect`; no trigger, never takes focus.
 */
export const FieldMenuPopover: FC<FieldMenuPopoverProps> = ({
  open,
  title,
  description,
  example,
  getAnchorRect,
  repositionKey,
}) => {
  useFloatingRecomputeOn(repositionKey, open);
  // DS's Ark `getAnchorRect` as a virtual anchor, read on every compute.
  const { anchor } = toKernelPositioning({ getAnchorRect });

  // A virtual anchor (getAnchorRect) isn't tracked by floating-ui's ancestor
  // scroll, so poke a reposition on any scroll (capture catches the menu's inner,
  // non-bubbling scroll), rAF-throttled.
  useEffect(() => {
    if (!open) return;
    let raf = 0;
    const onScroll = () => {
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        window.dispatchEvent(new Event('resize'));
      });
    };
    window.addEventListener('scroll', onScroll, true);
    return () => {
      window.removeEventListener('scroll', onScroll, true);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [open]);

  return (
    // The kernel popover root (the lab Popover has no focus or dismiss options): a passive panel
    // that never takes focus or self-closes — visibility is owned by `open`. Unmounted when closed.
    <PopoverRoot
      open={open}
      positioning={POPOVER_POSITIONING}
      anchor={anchor}
      initialFocus='none'
      closeOnOutsidePress={false}
      closeOnEscape={false}
    >
      <PopoverContent
        minWidth='240px'
        maxWidth='340px'
        // pointer-events-none: a stray hover over the panel must not affect the menu.
        className='pointer-events-none gap-6'
        // Its layer sits between the field menu and the operator menu it hands off to; the
        // marker lets `vetoMenuHandoff` ignore the dismiss it sends when it closes.
        data-filter-input-menu='true'
        data-testid='field-menu-popover'
      >
        <p className='font-mono text-sm leading-sm text-text-primary'>{title}</p>
        <p className='text-xs leading-xs text-text-secondary'>{description}</p>
        {example && (
          <>
            <Separator spacing={8} />
            <pre className='m-0 font-mono text-xs leading-xs whitespace-pre-wrap text-text-secondary'>
              {example}
            </pre>
          </>
        )}
      </PopoverContent>
    </PopoverRoot>
  );
};

FieldMenuPopover.displayName = 'FieldMenuPopover';
