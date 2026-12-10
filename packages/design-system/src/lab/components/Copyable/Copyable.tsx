import { type FC, type ReactElement, type ReactNode, useEffect, useState } from 'react';
import { Slot, useCopy } from '@wallarm-org/behaviors/react';
import { Tooltip, TooltipContent, TooltipTrigger } from '../Tooltip';
import { CopyableProvider } from './CopyableContext';

export interface CopyableProps {
  /**
   * The text to copy to the clipboard. Pass a function to read the text
   * lazily at click time (e.g. the live document of an editor).
   */
  text: string | (() => string);
  /**
   * Show a tooltip with copy feedback.
   *
   * - `true`  — "Click to copy" / "Copied"
   * - `string` — custom idle text; copied text stays "Copied"
   * - `{ idle: string; copied: string }` — fully custom tooltip text
   */
  tooltip?: boolean | string | { idle: string; copied: string };
  /** Fired after a successful copy. Use for toast feedback. */
  onCopied?: () => void;
  /** Time in ms before the `copied` state resets (default: 2000). */
  resetDelay?: number;
  children: ReactNode;
}

/**
 * Click-to-copy on the behaviors `useCopy` (`createCopy`): renders no element of its own, puts the
 * click on its child and shares `copied` with `CopyableIcon` and `CopyableLabel`. The DS's API.
 */
export const Copyable: FC<CopyableProps> = ({
  text,
  tooltip,
  onCopied,
  resetDelay = 2000,
  children,
}) => {
  // The tooltip text says it, as the DS: the announcement is for the copy without one.
  const { copied, copy } = useCopy({
    resetDelay,
    onCopied: () => onCopied?.(),
    announcement: tooltip ? false : 'Copied',
  });
  const [hovering, setHovering] = useState(false);
  // "Copied" holds the tooltip open for `resetDelay`, unless a press anywhere closes it first.
  const [dismissed, setDismissed] = useState(false);
  const keepOpen = Boolean(tooltip) && copied && !dismissed;

  const handleClick = () => {
    setDismissed(false);
    copy(text);
  };
  const handleOpenChange = (open: boolean) => setHovering(open);

  // Registered a frame later, so the press that copied doesn't close it.
  useEffect(() => {
    if (!keepOpen) return;
    const dismiss = () => setDismissed(true);
    const frame = requestAnimationFrame(() => document.addEventListener('pointerdown', dismiss));
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener('pointerdown', dismiss);
    };
  }, [keepOpen]);

  const idle =
    typeof tooltip === 'string'
      ? tooltip
      : typeof tooltip === 'object'
        ? tooltip.idle
        : 'Click to copy';
  const done = typeof tooltip === 'object' ? tooltip.copied : 'Copied';
  const slotted = <Slot onClick={handleClick}>{children as ReactElement}</Slot>;

  return (
    <CopyableProvider value={{ copied }}>
      {tooltip ? (
        <Tooltip
          open={hovering || keepOpen}
          onOpenChange={handleOpenChange}
          closeOnPointerDown={false}
        >
          <TooltipTrigger asChild>{slotted}</TooltipTrigger>
          <TooltipContent>{copied ? done : idle}</TooltipContent>
        </Tooltip>
      ) : (
        slotted
      )}
    </CopyableProvider>
  );
};

Copyable.displayName = 'Copyable';
