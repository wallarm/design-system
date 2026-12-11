import { cva } from 'class-variance-authority';

// Its own module, so TreeView's checkbox takes the classes without the Checkbox component.
// components/Checkbox's root, with its `[data-part=description]` selectors on the data-slot.
export const checkboxVariants = cva(
  [
    // Layout ---- basic
    'items-center gap-x-8',
    // Layout ---- no Description
    '[&:not(:has([data-slot=checkbox-description]))]:flex',
    // Layout ---- with Description
    '[&:has([data-slot=checkbox-description])]:grid',
    '[&:has([data-slot=checkbox-description])]:grid-cols-[16px_auto]',
    '*:data-[slot=checkbox-description]:col-start-2 *:data-[slot=checkbox-description]:col-end-3',
    // Active
    '[&:not([data-disabled])]:cursor-pointer',
    // Disabled
    'data-disabled:pointer-none data-disabled:cursor-not-allowed',
  ],
  {
    variants: {
      // The box a card group draws around each checkbox (components/CheckboxGroup's
      // `[&_[data-part=root]]:…` classes, on the checkbox itself).
      card: {
        true: 'py-12 pl-12 pr-16 rounded-8 border bg-bg-surface-2 transition-colors overlay',
        false: '',
      },
    },
  },
);
