import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import betterTailwindcss from 'eslint-plugin-better-tailwindcss';
import { RuleTester } from 'oxlint/plugins-dev';

import designSystem, { motionExceptions } from '../../design-system/oxlint.config.mts';
import { motionClasses, paletteColors, tailwind } from './index.mts';

RuleTester.describe = describe;
RuleTester.it = it;

const tester = new RuleTester({ languageOptions: { parserOptions: { lang: 'tsx' } } });
const options = [{ restrict: motionClasses }];
const forbidden = [
  'transition-all',
  'hover:transition-all!',
  'data-[state=open]:animate-in',
  'animate-out',
  'fade-in-0',
  'fade-out-50',
  'zoom-in-95',
  'zoom-out-90',
  'slide-in-from-top-2',
  'slide-out-to-bottom-full',
  '[&:is(:hover,:focus)]:duration-150',
  'duration-[.2s]',
  'ease-[linear]',
  'delay-75',
  '[transition:opacity_150ms_ease-out]',
  '[animation:pulse_200ms_linear]',
  '[transition-timing-function:cubic-bezier(0,0,1,1)]',
];

tester.run('motionClasses', betterTailwindcss.rules['no-restricted-classes'], {
  valid: [
    'duration-hover ease-out',
    'motion-popup',
    'motion-reduce:transition-none',
    'delay-(--motion-delay)',
  ].map(classes => ({ code: `<div className="${classes}" />`, options })),
  invalid: forbidden.flatMap(classes => [
    { code: `<div className="${classes}" />`, options, errors: 1, output: null },
    { code: `const styles = cva('${classes}');`, options, errors: 1, output: null },
  ]),
});

it('keeps the no-autofix restrictions active, including palette exceptions', () => {
  assert.ok(motionClasses.every(rule => !Object.hasOwn(rule, 'fix')));
  const config = tailwind({ cwd: process.cwd(), entryPoint: 'test.css', restrict: motionClasses });
  assert.deepEqual(
    config.overrides[0].rules['better-tailwindcss/no-restricted-classes'][1].restrict,
    motionClasses,
  );
  const paletteOverride = designSystem.overrides.find(override =>
    override.files.includes('src/components/BarList/classes.ts'),
  );
  assert.deepEqual(
    paletteOverride.rules['better-tailwindcss/no-restricted-classes'][1].restrict,
    motionClasses,
  );
  const motionOverride = designSystem.overrides.find(
    override => override.files === motionExceptions,
  );
  assert.deepEqual(motionOverride.rules['better-tailwindcss/no-restricted-classes'][1].restrict, [
    paletteColors,
    ...motionClasses.slice(0, 1),
  ]);
  assert.equal(designSystem.rules['wds/no-literal-motion'], 'error');
});

it('allows the explicit motion exceptions to shrink, never grow', () => {
  const ceiling = new Set([
    'src/components/Checkmark/classes.ts',
    'src/components/SegmentedControl/classes.ts',
    'src/components/Tabs/classes.ts',
  ]);
  assert.equal(new Set(motionExceptions).size, motionExceptions.length);
  for (const file of motionExceptions) assert.ok(ceiling.has(file), file);
});
