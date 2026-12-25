import { type FC, type MouseEvent, useRef } from 'react';

import { ToggleRoot } from '@wallarm-org/behaviors/react';

import { Loader } from '../../../components/Loader';
import type { ToggleButtonProps as DsToggleButtonProps } from '../../../components/ToggleButton';
import { useControlled } from '../../../hooks';
import { buttonBasePartRecipe, toggleButtonPartRecipe } from '../../../recipes';
import { cn } from '../../../utils/cn';
import { hasNonTextEnd } from '../../../utils/hasNonTextEnd';
import { isIconOnly } from '../../../utils/isIconOnly';
import { mergeRefs } from '../../../utils/mergeRefs';
import { useToolbarMember } from '../Toolbar/useToolbarMember';

/**
 * The DS props, with what the DS type gets wrong: `defaultValue` (the DS intersects `boolean` with
 * the button's own, which leaves only `undefined`), `onToggle`'s event, which is the click or, for
 * an agent's `setPressed`, `undefined` (property syntax: a DS handler typed for the click alone must
 * widen its event parameter), and `onClick`, which the DS type omits though a TooltipTrigger
 * asChild passes one through.
 */
export type ToggleButtonProps = Omit<DsToggleButtonProps, 'defaultValue' | 'onToggle'> & {
  defaultValue?: boolean;
  onToggle?: (active: boolean, event: MouseEvent<HTMLButtonElement> | Event | undefined) => void;
  onClick?: (event: MouseEvent<HTMLButtonElement>) => void;
};

/**
 * A button that stays pressed, on the behaviors `toggle` primitive: a native
 * `<button type="button" aria-pressed>`. The DS API and look: `active` / `defaultValue` /
 * `onToggle(active, event)`, the `ToggleButton` classes (the recipes' `…PartRecipe`s, which also
 * read `aria-disabled`). `loading` keeps the button focusable (`focusableWhenDisabled`) with
 * `aria-busy`, so a toggle that starts loading keeps focus and its tooltip; `disabled` stays native.
 * Inside a lab `Toolbar` it shares the toolbar's tab stop and arrows (the toggle's `scope`).
 */
export const ToggleButton: FC<ToggleButtonProps> = ({
  variant = 'outline',
  color = 'brand',
  size = 'large',
  active: activeProp,
  defaultValue = false,
  loading = false,
  disabled = false,
  asChild = false,
  fullWidth = false,
  onToggle,
  onClick,
  className,
  children,
  as: _as,
  ref,
  ...props
}) => {
  // Inside a lab Toolbar it joins the toolbar's one tab stop and arrows (not in the DS: no Toolbar).
  const member = useToolbarMember<HTMLElement>();
  const [active, setActive] = useControlled({ controlled: activeProp, default: defaultValue });
  // The click behind a press, so `onToggle` gets React's event, as the DS one does.
  const click = useRef<MouseEvent<HTMLButtonElement> | null>(null);
  const handleClick = (event: MouseEvent<HTMLButtonElement>) => {
    click.current = event;
    onClick?.(event);
  };
  const handlePressedChange = (pressed: boolean, details: { event?: Event }) => {
    setActive(pressed);
    // A click hands `onToggle` React's event, as the DS. An agent's `setPressed` hands it none
    // (`undefined`), so a controlled owner still follows; a stale click is never reused.
    // (Before any click both sides are `undefined`: the event is too, never the empty ref.)
    const event =
      click.current && click.current.nativeEvent === details.event ? click.current : details.event;
    onToggle?.(pressed, event);
  };

  return (
    <ToggleRoot
      key={member.key}
      {...props}
      ref={mergeRefs(ref, member.ref)}
      scope={member.scope}
      pressed={active ?? false}
      onPressedChange={handlePressedChange}
      disabled={disabled || loading}
      focusableWhenDisabled={loading && !disabled}
      aria-busy={loading || undefined}
      data-loading={loading ? 'true' : undefined}
      asChild={asChild}
      onClick={handleClick}
      className={cn(
        buttonBasePartRecipe({
          size,
          iconOnly: isIconOnly(children),
          hasNonTextEnd: hasNonTextEnd(children),
          fullWidth,
          loading,
          pressable: !(disabled || loading),
        }),
        toggleButtonPartRecipe({ variant, color, active }),
        className,
      )}
    >
      {loading && !asChild ? (
        // ButtonBase's loading markup: the label keeps its footprint under the loader.
        <>
          <span className='items-center justify-center opacity-0'>{children}</span>
          <span className='absolute top-0 right-0 bottom-0 left-0 flex h-full w-full items-center justify-center'>
            <Loader size='md' />
          </span>
        </>
      ) : (
        children
      )}
    </ToggleRoot>
  );
};

ToggleButton.displayName = 'ToggleButton';
