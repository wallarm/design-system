import { type CSSProperties, type HTMLAttributes, type Ref, useId, useRef, useState } from 'react';

import { cva } from 'class-variance-authority';

import { useControlled } from '../../hooks/useControlled';
import { cn } from '../../utils/cn';
import { mergeRefs } from '../../utils/mergeRefs';
import { type TestableProps, TestIdProvider, useTestId } from '../../utils/testId';
import { SpoilerContext } from './SpoilerContext';

const spoilerVariants = cva('flex flex-col gap-8');

export interface SpoilerProps extends HTMLAttributes<HTMLDivElement>, TestableProps {
  ref?: Ref<HTMLDivElement>;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Collapsed content height in pixels. */
  maxHeight?: number;
  fade?: boolean;
}

/** Reveals long inline content in place. Use Accordion for a fold with a title. */
export const Spoiler = ({
  ref,
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  maxHeight = 120,
  fade = true,
  className,
  style,
  children,
  'data-testid': testIdProp,
  ...props
}: SpoilerProps) => {
  const testId = useTestId('spoiler', testIdProp);
  const rootRef = useRef<HTMLDivElement>(null);
  const generatedId = useId();
  const [contentId, setContentId] = useState(generatedId);
  const [overflowing, setOverflowing] = useState(false);
  const [openValue, setOpenValue] = useControlled({ controlled: openProp, default: defaultOpen });
  const open = openValue ?? false;
  const height = Number.isFinite(maxHeight) ? Math.max(0, maxHeight) : 120;
  const setOpen = (value: boolean) => {
    setOpenValue(value);
    onOpenChange?.(value);
  };
  const rootStyle = { ...style, '--spoiler-max-height': `${height}px` } satisfies CSSProperties & {
    '--spoiler-max-height': string;
  };

  return (
    <div
      {...props}
      ref={mergeRefs(ref, rootRef)}
      style={rootStyle}
      className={cn(spoilerVariants(), className)}
      data-slot='spoiler'
      data-testid={testId}
      data-state={open ? 'open' : 'closed'}
      data-overflowing={overflowing || undefined}
    >
      <TestIdProvider value={testId}>
        <SpoilerContext
          value={{
            open,
            setOpen,
            overflowing,
            setOverflowing,
            maxHeight: height,
            fade,
            contentId,
            setContentId,
            rootRef,
          }}
        >
          {children}
        </SpoilerContext>
      </TestIdProvider>
    </div>
  );
};
Spoiler.displayName = 'Spoiler';
