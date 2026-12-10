export { setPlatform } from '../behaviors/focus-and-keys/shortcut';
export { accessibleName, hasAccessibleName } from '../kernel/accessibleName';
export {
  type CheckName,
  type CheckProps,
  type ComponentReport,
  type ComponentSpec,
  checkComponent,
  formatReport,
  type PartCheckProps,
} from './checkComponent';
export { checkDirection } from './checkDirection';
export {
  checkPattern,
  type Pattern,
  type PatternOptions,
  patternProblems,
  STRICTER_THAN_APG,
} from './checkPattern';
export { checkServer } from './checkServer';
export { fixture, type PrimitiveFixture } from './fixture';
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
export { type LeakCounts, leaked, trackLeaks } from './leaks';
export { type Mounted, mount } from './mount';
export { collectNameWarnings } from './nameWarnings';
export { partAttrs, partPresent, partState } from './parts';
