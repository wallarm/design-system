import type { TestingLibraryMatchers } from '@testing-library/jest-dom/matchers';

// Types for the jest-dom matchers registered in `rstest.setup.ts` — the Rstest
// counterpart of `@testing-library/jest-dom/types/vitest.d.ts`.
declare module '@rstest/core' {
  // Interface merging requires the same type parameter as @rstest/core's own `Matchers<T>`.
  interface Matchers<T = unknown> extends TestingLibraryMatchers<unknown, T> {}
  interface AsymmetricMatchersContaining extends TestingLibraryMatchers<unknown, unknown> {}
}
