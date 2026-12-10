import { type FC, type MouseEvent, useRef } from 'react';
import { ToggleRoot } from '@wallarm-org/behaviors/react';
import { Loader } from '../../../components/Loader';
import type { ToggleButtonProps } from '../../../components/ToggleButton';
import { useControlled } from '../../../hooks';
import { buttonBasePartRecipe, toggleButtonPartRecipe } from '../../../recipes';
import { cn } from '../../../utils/cn';
import { hasNonTextEnd } from '../../../utils/hasNonTextEnd';
import { isIconOnly } from '../../../utils/isIconOnly';
import { mergeRefs } from '../../../utils/mergeRefs';
import { useToolbarMember } from '../Toolbar/useToolbarMember';

export type { ToggleButtonProps };

type ClickHandler = (event: MouseEvent<HTMLButtonElement>) => void;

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
  // Not in the DS type (it omits onClick), but a TooltipTrigger asChild passes one through.
  const { onClick } = props as { onClick?: ClickHandler };

  const handleClick: ClickHandler = event => {
    click.current = event;
    onClick?.(event);
  };
  const handlePressedChange = (pressed: boolean, details: { event?: Event }) => {
    setActive(pressed);
    // A click hands `onToggle` React's event, as the DS. An agent's `setPressed` hands it none
    // (`undefined`), so a controlled owner still follows; a stale click is never reused.
    const event = click.current?.nativeEvent === details.event ? click.current : details.event;
    onToggle?.(pressed, event as unknown as MouseEvent<HTMLButtonElement>);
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
        }),
        toggleButtonPartRecipe({ variant, color, active }),
        className,
      )}
    >
      {loading && !asChild ? (
        // ButtonBase's loading markup: the label keeps its footprint under the loader.
        <>
          <span className='items-center justify-center opacity-0'>{children}</span>
          <span className='flex items-center justify-center w-full h-full absolute top-0 right-0 bottom-0 left-0'>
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
