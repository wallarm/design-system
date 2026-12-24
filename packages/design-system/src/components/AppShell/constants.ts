import { MOTION_DURATION_MS } from '../../theme/motion';

export const EMPHASIZED_DECEL = 'var(--ease-panel)';
export const HERO_EASE = 'var(--ease-panel)';
export const MORPH_MS = MOTION_DURATION_MS.reveal;
export const EXPAND_MS = MOTION_DURATION_MS.reveal;
export const EXPAND_BORDER_MS = MOTION_DURATION_MS.reveal;
export const SKELETON_DELAY = MOTION_DURATION_MS.revealExit;
/** The docked aside uses sheet timing independently of the boot reveal. */
export const ASIDE_SLIDE_MS = MOTION_DURATION_MS.sheet;
export const ASIDE_SLIDE_EASE = HERO_EASE;
