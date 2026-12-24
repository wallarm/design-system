import { readFileSync } from 'node:fs';
import path from 'node:path';

import { describe, expect, it } from '@rstest/core';
import type { DesignSystemMetadata, GuidelinesMetadata } from '@wallarm-org/mcp-core';

import { foundationVisuals } from '../foundationVisuals';
import { renderGuidelinePage, renderGuidelinesMeta, renderTokensPage } from '../render';

const dist = path.resolve(__dirname, '../../../../packages/design-system/dist/metadata');
const metadata: DesignSystemMetadata = JSON.parse(
  readFileSync(path.join(dist, 'components.json'), 'utf8'),
);
const guidelines: GuidelinesMetadata = JSON.parse(
  readFileSync(path.join(dist, 'guidelines.json'), 'utf8'),
);

describe('motion foundation', () => {
  it('reaches the page, navigation and token index from the exported guideline metadata', () => {
    const guideline = guidelines.guidelines.find(item => item.slug === 'foundations/motion');
    expect(guideline).toBeDefined();
    if (!guideline) throw new Error('Motion guideline is missing');
    const visuals = foundationVisuals(guideline.slug, metadata.tokens);
    const page = renderGuidelinePage(guideline, () => undefined, { visuals });
    expect(page).toContain('<MotionScale rows=');
    expect(page).toContain('"role":"popup-exit","value":"120ms"');
    expect(page).toContain('"name":"ease-panel"');
    expect(page).toContain('"path":"M10 110 C30 70, 30 10, 110 10"');
    expect(page.match(/## Duration scale/g)).toHaveLength(1);
    expect(page.match(/## Easing curves/g)).toHaveLength(1);
    expect(renderGuidelinesMeta([guideline])).toContain('motion');
    expect(renderTokensPage(metadata.tokens)).toContain('How to use: [Motion](./motion).');
  });

  it('fails generation instead of publishing a duration scale without token values', () => {
    expect(() => foundationVisuals('foundations/motion', [])).toThrow('Missing motion duration');
  });
});
