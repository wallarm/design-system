import path from 'path';

export type CheckRepo = 'consumer' | 'design-system';

/** `star-rating`, `StarRating/index.ts`, `src/StarRating/` → `StarRating`. */
function componentOf(target: string): { name: string; dir: string } {
  const clean = target.replace(/[\\/]+$/, '');
  const ext = path.extname(clean);
  const dir = ext ? path.dirname(clean) : clean;
  const stem = path.basename(clean, ext).replace(/\.(test|stories|e2e)$/, '');
  const base = stem === 'index' ? path.basename(dir) : stem;
  const name = base
    .split(/[^A-Za-z0-9]+/)
    .filter(Boolean)
    .map(w => w.charAt(0).toUpperCase() + w.slice(1))
    .join('');
  return { name, dir };
}

const CHECKLIST = [
  '`name`: every control has an accessible name.',
  '`testid`: the root carries the `data-testid` it is given (the kebab name), every inner one starts with it and `--`, no two share one and every control has one (`TestIdProvider` / `useTestId`).',
  "`analytics`: `data-analytics-id` and other consumer props land on the real control (or a composite's container) — spread `...props` on the root part.",
  '`conventions`: DS recipes and tokens only — no `dark:` class, no arbitrary or palette color, no inline style beyond what behaviors writes, a kebab-case `data-slot` on the root.',
  '`pattern`: the WAI-ARIA pattern holds (`spec.pattern`, e.g. `radio-group`, `listbox`, `tabs`).',
  '`server` and `direction`: the primitive renders on the server and mirrors in right to left (`spec.primitive`, a `fixture(primitive, options, markup, keys)`).',
  '`parts`: a compound component — a root and one named, styled part per visible piece, each in its own file and exported from `index.ts` — lists every part but the root in `spec.parts`; each forwards `data-analytics-id`, `className` and `ref` to an element with a `data-slot`, a derived test id and recipe classes, and the root takes `className` and `ref` too.',
  'Render stays pure (React Compiler): no `ref.current` in render, no hand memoization.',
];

/**
 * `check_component`: the checklist, a `checkComponent` test for the component at `target`, and
 * the command that runs it in the caller's repo. It runs nothing itself (§9a).
 */
export function checkComponentText(target: string, repo: CheckRepo): string {
  const { name, dir } = componentOf(target);
  const test = path.join(dir, `${name}.test.tsx`);
  const id = name.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase();
  const command =
    repo === 'design-system'
      ? `pnpm check:component ${target}\n\`\`\`\n\nIt runs the tests next to the component that call \`checkComponent(\`, then \`compiler:audit\`, Oxlint and Oxfmt, and exits non-zero when one fails.`
      : `npx rstest run ${test}\n\`\`\`\n\n(Or your test runner on \`${test}\`; then lint the component.)`;
  return [
    `# check_component: ${name}`,
    `## Run\n\n\`\`\`sh\n${command}`,
    `## Checklist\n\n${CHECKLIST.map(c => `- ${c}`).join('\n')}`,
    `## Test (\`${test}\`)\n\nFill in the pattern, the parts and the primitive fixture; \`${name}Item\` stands for each exported part but the root.\n\n\`\`\`tsx
import { expect, it } from '@rstest/core';
import { act, render } from '@testing-library/react';
import { checkComponent, formatReport } from '@wallarm-org/behaviors/testing';
import { ${name}, ${name}Item } from './index';

const root = (view: { container: Element }) => view.container.firstElementChild as Element;

it('${name} passes checkComponent', async () => {
  const report = await checkComponent(
    // \`extra\` is { 'data-testid': '${id}', 'data-analytics-id': '${id}-check' }: spread it.
    extra =>
      root(
        render(
          <${name} aria-label='${name}' {...extra}>
            <${name}Item value='a' aria-label='A' />
          </${name}>,
        ),
      ),
    {
      name: '${name}',
      // pattern: 'radio-group',
      act,
      parts: {
        ${name}Item: (extra, part) =>
          root(
            render(
              <${name} aria-label='${name}' {...extra}>
                <${name}Item value='a' aria-label='A' {...part} />
              </${name}>,
            ),
          ),
      },
      // primitive: fixture(myPrimitive, {}, '<root>…</root>', ['ArrowRight', 'Home', 'End']),
    },
  );
  expect(formatReport(report)).not.toMatch(/^(FAIL|SKIP parts)/m);
  expect(report.ok).toBe(true);
});
\`\`\``,
    'More: `get_behaviors_guide({ topic: "skill/testing" })` and `get_behaviors_guide({ topic: "build-a-component" })`.',
  ].join('\n\n');
}
