import { cva } from 'class-variance-authority';

export const toggleButtonVariants = cva('disabled:opacity-50', {
  variants: {
    variant: {
      outline: 'border-1 not-focus:shadow-xs disabled:opacity-50',
      ghost: 'border-1 border-transparent bg-transparent',
    },
    color: {
      brand: '',
      neutral: 'focus-visible:ring-focus-primary data-[focus=true]:ring-focus-primary',
    },
    active: {
      true: '',
      false: '',
    },
  },
  compoundVariants: [
    // region --- Neutral
    {
      color: 'neutral',
      variant: 'outline',
      active: false,
      className:
        'overlay border-1 border-border-primary bg-component-outline-button-bg hover:overlay-states-primary-hover active:overlay-states-primary-pressed',
    },
    {
      color: 'neutral',
      variant: 'outline',
      active: true,
      className:
        'overlay overlay-states-primary-active border-border-primary bg-component-outline-button-bg text-text-primary hover:overlay-states-primary-hover active:overlay-states-primary-pressed',
    },
    {
      color: 'neutral',
      variant: 'ghost',
      active: false,
      className:
        'border-1 border-transparent bg-transparent hover:bg-states-primary-hover focus-visible:border-border-primary focus-visible:bg-component-outline-button-bg active:bg-states-primary-pressed data-[focus=true]:border-border-primary data-[focus=true]:bg-component-outline-button-bg',
    },
    {
      color: 'neutral',
      variant: 'ghost',
      active: true,
      className:
        'overlay bg-states-primary-active text-text-primary hover:bg-states-primary-hover active:bg-states-primary-pressed',
    },
    // endregion

    // region --- Brand
    {
      color: 'brand',
      variant: 'outline',
      active: false,
      className:
        'overlay border-border-primary bg-component-outline-button-bg text-text-primary hover:overlay-states-primary-hover focus-visible:ring-focus-primary active:overlay-states-primary-pressed data-[focus=true]:ring-focus-primary',
    },
    {
      color: 'brand',
      variant: 'outline',
      active: true,
      className:
        'overlay overlay-states-brand-active border-border-brand bg-component-outline-button-bg text-text-brand hover:overlay-states-brand-hover focus-visible:ring-focus-brand active:overlay-states-brand-pressed data-[focus=true]:ring-focus-brand',
    },
    {
      color: 'brand',
      variant: 'ghost',
      active: false,
      className:
        'hover:bg-states-primary-hover focus-visible:border-border-primary focus-visible:bg-component-outline-button-bg focus-visible:ring-focus-primary active:bg-states-primary-pressed data-[focus=true]:border-border-primary data-[focus=true]:bg-component-outline-button-bg data-[focus=true]:ring-focus-primary',
    },
    {
      color: 'brand',
      variant: 'ghost',
      active: true,
      className:
        'overlay bg-states-brand-active text-text-brand hover:bg-states-brand-hover focus-visible:ring-focus-brand active:bg-states-brand-pressed disabled:bg-states-brand-default-alt data-[focus=true]:ring-focus-brand',
    },
    // endregion
  ],
});
