import { cva } from 'class-variance-authority';

import { cn } from '../../utils/cn';
import { FIELD_TRANSITION } from '../Input/fieldTransition';

export const inputGroupVariants = cva(
  cn(
    FIELD_TRANSITION,
    'group/input-group',

    // Layout
    'relative flex w-full items-center rounded-8 border bg-component-input-bg',

    // Base Input override
    '**:data-[slot=input]:flex-1',
    '**:data-[slot=input]:rounded-none',
    '**:data-[slot=input]:border-0',
    '**:data-[slot=input]:bg-transparent',
    '**:data-[slot=input]:shadow-none',
    '**:data-[slot=input]:focus-visible:ring-0',
    '**:data-[slot=input]:focus-within:ring-0',

    // Textarea layout: vertical stack when containing textarea
    'has-[textarea]:flex-col',
    'has-[textarea]:h-auto',
    'has-[textarea]:items-stretch',

    // Textarea override: strip own styles when inside InputGroup
    '[&_textarea]:border-0',
    '[&_textarea]:bg-transparent',
    '[&_textarea]:shadow-none',
    '[&_textarea]:rounded-none',
    '[&_textarea]:ring-0',
    '[&_textarea:focus-visible]:ring-0',
    '[&_textarea]:outline-none',

    // Textarea wrapper fills space
    '**:data-[slot=textarea]:flex-1',
    '**:data-[slot=textarea]:w-full',

    // Static state
    'border border-border-primary shadow-xs outline-none',
    'has-[[data-slot=input]:not(:disabled):not([aria-disabled=true]):not([data-readonly=true]):not(:focus-visible)]:hover:border-component-border-input-hover',

    // Focus state (input)
    'focus-visible:ring-focus-primary',
    'has-[[data-slot=input]:not([data-readonly=true]):focus-visible]:ring-3',
    'has-[[data-slot=input]:not([data-readonly=true]):focus-visible]:ring-focus-primary',
    'has-[[data-slot=input]:not([data-readonly=true]):focus-visible]:border-border-strong-primary',

    'focus-within:ring-focus-primary',
    'has-[[data-slot=input]:not([data-readonly=true]):focus-within]:ring-3',
    'has-[[data-slot=input]:not([data-readonly=true]):focus-within]:ring-focus-primary',
    'has-[[data-slot=input]:not([data-readonly=true]):focus-within]:border-border-strong-primary',

    // Focus state (textarea)
    'has-[textarea:not(:disabled):focus-visible]:ring-3',
    'has-[textarea:not(:disabled):focus-visible]:ring-focus-primary',
    'has-[textarea:not(:disabled):focus-visible]:border-border-strong-primary',

    // Error state
    'has-[[data-slot][aria-invalid=true]]:border-border-strong-danger',
    'has-[[data-slot][aria-invalid=true]]:ring-focus-destructive',
    'has-[[data-slot][aria-invalid=true]:not(:disabled):not([aria-disabled=true]):not([data-readonly=true])]:hover:border-border-strong-danger',
    'has-[[data-slot][aria-invalid=true]:not(:disabled):not([aria-disabled=true]):not([data-readonly=true])]:hover:ring-3',
    'has-[[data-slot][aria-invalid=true]:not(:disabled):not([aria-disabled=true]):not([data-readonly=true])]:hover:ring-focus-destructive-hover',
    'has-[[data-slot][aria-invalid=true]:not(:disabled):not([aria-disabled=true]):not([data-readonly=true])]:*:data-[slot=input]:hover:ring-0',

    // Error state (textarea)
    'has-[textarea[aria-invalid=true]]:border-border-strong-danger',
    'has-[textarea[aria-invalid=true]:not(:disabled)]:hover:ring-3',
    'has-[textarea[aria-invalid=true]:not(:disabled)]:hover:ring-focus-destructive-hover',
    'has-[textarea:not(:disabled):focus-visible]:has-[textarea[aria-invalid=true]]:ring-focus-destructive',

    // Disabled state
    'has-[[data-slot=input]:disabled]:opacity-50',
    'has-[[data-slot=input][aria-disabled=true]]:opacity-50',
    'has-[[data-slot=input]:disabled]:cursor-not-allowed',
    'has-[[data-slot=input][aria-disabled=true]]:cursor-not-allowed',

    // Disabled state (textarea)
    'has-[textarea:disabled]:opacity-50',
    'has-[textarea:disabled]:cursor-not-allowed',
  ),
  {
    variants: {
      size: {
        default: 'h-36',
        medium: 'h-32',
        small: 'h-24',
        'inline-edit': 'h-28',
      },
    },
    defaultVariants: {
      size: 'default',
    },
  },
);

export const inputGroupAddonVariants = cva(
  cn([
    FIELD_TRANSITION,
    // Layout
    'flex h-full items-center justify-center gap-2 py-8',
    // Text
    'font-sans text-sm',
    // Misc
    'select-none group-data-[disabled=true]/input-group:opacity-50',
    // Icons
    "[&>svg]:text-icon-secondary [&>svg:not([class*='size-'])]:size-16",
    // Select
    'has-[>[data-scope=select]]:p-0',
    // SelectTrigger
    '[&>[data-scope=select]]:[&>[data-part=control]]:[&>[data-part=trigger]]:bg-transparent',
    '[&>[data-scope=select]]:[&>[data-part=control]]:[&>[data-part=trigger]]:border-none',
    '[&>[data-scope=select]]:[&>[data-part=control]]:[&>[data-part=trigger]]:rounded-none',
    '[&>[data-scope=select]]:[&>[data-part=control]]:[&>[data-part=trigger]]:shadow-none',
    '[&>[data-scope=select]]:[&>[data-part=control]]:[&>[data-part=trigger]]:ring-0',
  ]),
  {
    variants: {
      align: {
        'inline-start': 'order-first pl-12 has-[>kbd]:pl-8',
        'inline-end': 'order-last pr-12 has-[>kbd]:pr-8',
        'block-end': 'order-last h-auto w-full justify-start px-8 pb-8',
      },
      variant: {
        outline: 'border-border-primary bg-states-primary-default-alt px-12',
        ghost: '[&:not(:has([data-scope=select]))+[data-slot=input]]:px-0',
      },
    },
    defaultVariants: {
      align: 'inline-start',
    },
    compoundVariants: [
      {
        variant: 'outline',
        align: 'inline-start',
        className: 'border-r-1',
      },
      {
        variant: 'outline',
        align: 'inline-end',
        className: 'border-l-1',
      },
      {
        variant: 'ghost',
        align: 'inline-start',
        className: 'pr-8',
      },
      {
        variant: 'ghost',
        align: 'inline-end',
        className: 'pl-8',
      },
    ],
  },
);
