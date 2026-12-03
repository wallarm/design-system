export { setPlatform } from '../behaviors/shortcut';
export { accessibleName, hasAccessibleName } from '../kernel/accessibleName';
export {
  checkPattern,
  type Pattern,
  type PatternOptions,
  patternProblems,
  STRICTER_THAN_APG,
} from './checkPattern';
export {
  click,
  drag,
  hover,
  keys,
  nativeKey,
  settle,
  trustedEvent,
  typeText,
} from './input';
export { type Mounted, mount } from './mount';
export { collectNameWarnings } from './nameWarnings';
