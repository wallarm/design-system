// Chart geometry without a chart library: linear, time, band and point scales, ticks, line paths
// and stacks, all index-based numbers and path strings, for any renderer.
export { type BandScale, bandScale, pointScale } from './bandScale';
export {
  extent,
  type LinearScale,
  linearScale,
  niceDomain,
  niceTicks,
  tickStep,
} from './linearScale';
export { areaPath, type Curve, linePath } from './linePath';
export { nearestIndex } from './nearest';
export { type Stacked, stack } from './stack';
export {
  type TimeScale,
  type TimeUnit,
  timeFloor,
  timeOffset,
  timeScale,
  timeTicks,
} from './timeScale';
