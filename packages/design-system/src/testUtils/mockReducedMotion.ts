import { rs } from '@rstest/core';

export const mockReducedMotion = (reduced: boolean) => {
  const matchMedia = window.matchMedia;
  return rs.spyOn(window, 'matchMedia').mockImplementation(query => {
    const media = matchMedia(query);
    Object.defineProperty(media, 'matches', {
      value: query === '(prefers-reduced-motion: reduce)' && reduced,
    });
    return media;
  });
};
