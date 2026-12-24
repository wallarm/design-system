/** Complete class names keep the motion utilities visible to Tailwind. */
export const MOTION_DURATIONS = {
  press: 'duration-press',
  hover: 'duration-hover',
  fade: 'duration-fade',
  'fade-exit': 'duration-fade-exit',
  popup: 'duration-popup',
  'popup-exit': 'duration-popup-exit',
  overlay: 'duration-overlay',
  'overlay-exit': 'duration-overlay-exit',
  panel: 'duration-panel',
  indicator: 'duration-indicator',
  sheet: 'duration-sheet',
  'sheet-exit': 'duration-sheet-exit',
  toast: 'duration-toast',
  'toast-exit': 'duration-toast-exit',
  reveal: 'duration-reveal',
  'reveal-exit': 'duration-reveal-exit',
};

export interface MotionDuration {
  role: keyof typeof MOTION_DURATIONS;
  value: string;
}

export interface MotionCurve {
  name: string;
  value: string;
  path: string;
}
