/** Enter-only fade. Opt into movement with motion-safe:starting:translate-y-4 or scale-95.
 * Layout lands immediately; streaming text updates never restart the transition. */
export const ENTER_MOTION =
  'transition-[opacity,translate,scale] duration-fade ease-out starting:opacity-0';
