import { type FC, type ReactNode, useLayoutEffect, useRef, useState } from 'react';

import type { PositionOptions } from '@wallarm-org/behaviors';

import { type TestableProps, TestIdProvider } from '../../../utils/testId';
import { Popover, type PopoverProps } from '../Popover';
import { OverflowListMoreTriggerRefProvider, useOverflowListContext } from './OverflowListContext';
import { OverflowListMoreContent } from './OverflowListMoreContent';
import { OverflowListMoreTrigger } from './OverflowListMoreTrigger';

export interface OverflowListMoreProps
  extends Pick<PopoverProps, 'open' | 'onOpenChange'>, TestableProps {
  /**
   * Defaults to `<OverflowListMoreTrigger />` + `<OverflowListMoreContent />`.
   * Compose from the `OverflowListMore*` parts only — they know to render a bare
   * chip in the hidden measurement layer, where there is no popover root.
   */
  children?: ReactNode;
  /**
   * `trigger` — the popover opens below the "+N" chip.
   * `cover` — the popover opens over the row, from the list's left edge.
   */
  placement?: 'trigger' | 'cover';
}

const DEFAULT_CHILDREN = (
  <>
    <OverflowListMoreTrigger />
    <OverflowListMoreContent />
  </>
);

/** The "+N more" chip and its popover, on the lab Popover. */
export const OverflowListMore: FC<OverflowListMoreProps> = ({
  children = DEFAULT_CHILDREN,
  placement = 'trigger',
  open,
  onOpenChange,
  'data-testid': testIdProp,
}) => {
  const { hiddenItems, containerRef, measuring, testId: listTestId } = useOverflowListContext();
  const testId = testIdProp ?? (listTestId ? `${listTestId}--more` : undefined);
  const triggerRef = useRef<HTMLButtonElement>(null);
  // `cover`: against the row, pulled up to the chip's top. Measured after each layout, since
  // the popover reads its anchor as it opens.
  const [cover, setCover] = useState<{ anchor: Element; lift: number } | null>(null);
  // oxlint-disable-next-line react-hooks/exhaustive-deps -- measured after every layout on purpose; the update bails out when nothing moved
  useLayoutEffect(() => {
    const row = containerRef.current;
    if (placement !== 'cover' || !row) return;
    const box = row.getBoundingClientRect();
    const lift = (triggerRef.current?.getBoundingClientRect().top ?? box.top) - box.bottom;
    setCover(prev => (prev?.anchor === row && prev.lift === lift ? prev : { anchor: row, lift }));
  });

  if (measuring) return <TestIdProvider value={undefined}>{children}</TestIdProvider>;
  if (hiddenItems.length === 0) return null;

  const coverPositioning: PositionOptions | undefined = cover
    ? { placement: 'bottom-start', gutter: 0, offset: { mainAxis: cover.lift, crossAxis: 0 } }
    : undefined;

  return (
    <OverflowListMoreTriggerRefProvider value={triggerRef}>
      <Popover
        open={open}
        onOpenChange={onOpenChange}
        positioning={placement === 'cover' ? coverPositioning : undefined}
        anchor={placement === 'cover' ? cover?.anchor : undefined}
        data-testid={testId}
      >
        {children}
      </Popover>
    </OverflowListMoreTriggerRefProvider>
  );
};

OverflowListMore.displayName = 'OverflowListMore';
