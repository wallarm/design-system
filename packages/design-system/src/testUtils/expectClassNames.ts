import { expect } from '@rstest/core';

/** Compare every class, including duplicates, independently of formatter ordering. */
export const expectClassNames = (actual: string, expected: string): void => {
  expect(actual.trim().split(/\s+/).sort()).toEqual(expected.trim().split(/\s+/).sort());
};
