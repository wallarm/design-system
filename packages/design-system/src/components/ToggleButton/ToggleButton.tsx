import type { FC, MouseEvent, Ref } from 'react';

import { type VariantProps } from 'class-variance-authority';

import { useControlled } from '../../hooks';
import type { TestableProps } from '../../utils/testId';
import { ButtonBase, type ButtonBaseProps } from '../ButtonBase';
import { toggleButtonVariants } from './classes';

type ToggleButtonVariantProps = VariantProps<typeof toggleButtonVariants>;

export type ToggleButtonProps = Omit<Omit<ButtonBaseProps, 'onToggle'>, 'onClick'> &
  ToggleButtonVariantProps &
  TestableProps & {
    ref?: Ref<HTMLButtonElement>;
    defaultValue?: boolean;
    onToggle?: (active: boolean, event: MouseEvent<HTMLButtonElement>) => void;
  };

export const ToggleButton: FC<ToggleButtonProps> = ({
  variant = 'outline',
  color = 'brand',
  size = 'large',
  active: activeProp,
  defaultValue = false,
  loading = false,
  disabled = false,
  asChild = false,
  onToggle,
  ...props
}) => {
  const isDisabled = loading || disabled;

  const [active, setActiveUncontrolled] = useControlled({
    controlled: activeProp,
    default: defaultValue,
  });

  const handleToggle = (event: MouseEvent<HTMLButtonElement>) => {
    const nextValue = !active;
    setActiveUncontrolled(nextValue);
    onToggle?.(nextValue, event);
  };

  return (
    <ButtonBase
      // A consumer role (radio, switch) carries its own state attribute, and a disclosure
      // announces aria-expanded; aria-pressed would contradict either.
      aria-pressed={
        (props.role && props.role !== 'button') || props['aria-expanded'] !== undefined
          ? undefined
          : active
      }
      {...props}
      className={toggleButtonVariants({ variant, color, active })}
      size={size}
      loading={loading}
      disabled={isDisabled}
      asChild={asChild}
      onClick={handleToggle}
    />
  );
};

ToggleButton.displayName = 'ToggleButton';
