import { readFileSync } from 'node:fs';
import path from 'node:path';

import { describe, expect, it } from '@rstest/core';
import type { GuidelinesMetadata } from '@wallarm-org/mcp-core';

import { foundationVisuals } from '../foundationVisuals';
import { renderGuidelinePage, renderGuidelinesMeta } from '../render';

const guidelines: GuidelinesMetadata = JSON.parse(
  readFileSync(
    path.resolve(__dirname, '../../../../packages/design-system/dist/metadata/guidelines.json'),
    'utf8',
  ),
);

describe('scrolling foundation', () => {
  it('places the live demonstration before the utility reference and reaches navigation', () => {
    const guideline = guidelines.guidelines.find(item => item.slug === 'foundations/scrolling');
    if (!guideline) throw new Error('Scrolling guideline is missing');
    const page = renderGuidelinePage(guideline, () => undefined, {
      visuals: foundationVisuals(guideline.slug, []),
    });
    expect(page).toContain('<ScrollFadeDemo />');
    expect(page.indexOf('<ScrollFadeDemo />')).toBeLessThan(page.indexOf('## What you use'));
    expect(renderGuidelinesMeta([guideline])).toContain('scrolling');
  });

  it('registers the demo and keeps the mask inside its frame', () => {
    const component = readFileSync(
      path.resolve(__dirname, '../../theme/components/ScrollFadeDemo.tsx'),
      'utf8',
    );
    const config = readFileSync(path.resolve(__dirname, '../../rspress.config.ts'), 'utf8');
    expect(config).toContain('theme/components/ScrollFadeDemo.tsx');
    expect(component).toContain("data-testid='scroll-fade-demo'");
    expect(component).toMatch(/className='[^']*\bscroll-fade\b/);
    expect(component).toContain('aria-label=');
    expect(component).toContain('SSG_MD');
  });
});
