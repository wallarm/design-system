import { type ComponentProps, createContext, type HTMLAttributes, type ReactNode } from 'react';
import { PopoverRoot, useTestId } from '@wallarm-org/behaviors/react';
import { cn } from '../../../recipes';
import { swatchPickerClasses } from './classes';
import { SwatchPickerParts } from './parts';

type RootProps = ComponentProps<typeof SwatchPickerParts.Root>;

export type SwatchPickerProps = RootProps;

/** The picker's other props, for the trigger: the real interactive element. */
export const TriggerPropsContext = createContext<HTMLAttributes<HTMLButtonElement>>({});

function SwatchPickerPopover({ children }: { children?: ReactNode }) {
  const testId = useTestId();
  const root = SwatchPickerParts.useRoot((state, api) => ({
    open: state.open,
    setOpen: api.setOpen,
  }));
  return (
    <PopoverRoot
      data-testid={testId}
      open={root?.open ?? false}
      onOpenChange={(open, details) => {
        if (!root?.setOpen(open, details.reason, details.event, details.source)) details.cancel();
      }}
    >
      {children}
    </PopoverRoot>
  );
}

export function SwatchPicker({
  value,
  defaultValue,
  onValueChange,
  open,
  defaultOpen,
  onOpenChange,
  className,
  ref,
  children,
  'data-testid': testId,
  ...rest
}: SwatchPickerProps) {
  return (
    <SwatchPickerParts.Root
      {...{ value, defaultValue, onValueChange, open, defaultOpen, onOpenChange, ref }}
      data-testid={testId}
      className={cn(swatchPickerClasses, className)}
    >
      <TriggerPropsContext value={rest as HTMLAttributes<HTMLButtonElement>}>
        <SwatchPickerPopover>{children}</SwatchPickerPopover>
      </TriggerPropsContext>
    </SwatchPickerParts.Root>
  );
}
