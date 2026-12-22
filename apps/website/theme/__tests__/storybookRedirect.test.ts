import { describe, expect, it } from '@rstest/core';

import { storybookRedirectTarget } from '../storybookRedirect';

const base = '/';
const t = (pathname: string, search = '', hash = '') =>
  storybookRedirectTarget({ pathname, search, hash }, base);

describe('storybookRedirectTarget', () => {
  it('redirects root ?path= links', () => {
    expect(t('/', '?path=/story/actions-button--basic')).toBe(
      '/storybook/?path=/story/actions-button--basic',
    );
  });
  it('redirects iframe.html links', () => {
    expect(t('/iframe.html', '?id=actions-button--basic&viewMode=story')).toBe(
      '/storybook/iframe.html?id=actions-button--basic&viewMode=story',
    );
  });
  it('keeps the hash', () => {
    expect(t('/iframe.html', '', '#a')).toBe('/storybook/iframe.html#a');
  });
  it('ignores regular docs pages', () => {
    expect(t('/components/button')).toBeNull();
  });
  it('ignores paths already under storybook', () => {
    expect(t('/storybook/', '?path=/x')).toBeNull();
  });
});
