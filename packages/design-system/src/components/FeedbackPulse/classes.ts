import { cva } from 'class-variance-authority';

import { cn } from '../../utils/cn';
import { actionBarMotionClasses } from '../ActionBar/classes';

export const feedbackPulseVariants = cva(
  cn(
    // Fixed bottom-right — deliberately apart from the bottom-CENTER Toast; must not block CTAs.
    'fixed right-24 bottom-24 z-50 w-[400px] max-w-[calc(100vw-32px)]',
    // Surface — mirrors the Popover card recipe.
    // NB: no `relative` here — `fixed` above already establishes the containing block for the
    // absolute-positioned timeout bar, and `relative` would override `fixed` (Tailwind cascade).
    'flex flex-col gap-8 overflow-hidden p-12',
    'rounded-12 border border-border-primary-light bg-bg-surface-2 text-text-primary shadow-md',
    actionBarMotionClasses,
    // Height morphing must not replace the outer sheet's opacity/transform transition.
    '[transition-property:opacity,transform,height]',
    '[transition-duration:var(--motion-sheet-enter),var(--motion-sheet-enter),var(--transition-duration-panel)]',
    'data-[state=closed]:[transition-duration:var(--motion-sheet-exit),var(--motion-sheet-exit),var(--transition-duration-panel)]',
    'motion-reduce:[transition-property:opacity]',
  ),
);
