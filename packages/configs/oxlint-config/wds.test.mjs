import { describe, it } from 'node:test';

import { RuleTester } from 'oxlint/plugins-dev';

import wds from './wds.mjs';

RuleTester.describe = describe;
RuleTester.it = it;

const tester = new RuleTester({
  languageOptions: { parserOptions: { lang: 'tsx' } },
});

tester.run('no-literal-motion', wds.rules['no-literal-motion'], {
  valid: [
    '<div style={{ transition: "opacity var(--transition-duration-fade) var(--ease-out)" }} />',
    '<div style={{ animationDuration: `${duration}ms` }} />',
    'const text = "150ms cubic-bezier(0,0,1,1)";',
    'const style = { transition: reduced ? "none" : token };',
  ],
  invalid: [
    '<div style={{ transition: "opacity 150ms ease" }} />',
    '<div style={{ animation: `spin 120ms ${ease}` }} />',
    'const style = { animationDuration: "1.5ms" };',
    'const style = { ["transitionDelay"]: "100ms" };',
    'const style = { transitionTimingFunction: "cubic-bezier(0, 0, 1, 1)" };',
    'const style = { transition: reduced ? "none" : "opacity 200ms ease" };',
    'const style = { transition: enabled && "opacity 200ms ease" };',
    'const style = { transition: "opacity 200ms " + ease };',
  ].map(code => ({ code, output: null, errors: [{ messageId: 'useTokens' }] })),
});

tester.run('no-template-classname', wds.rules['no-template-classname'], {
  valid: [
    "<div className='a b' />",
    '<div className={cn("a", b)} />',
    '<div className={`a b`} />',
    '<div title={`a ${b}`} />',
  ],
  invalid: [{ code: '<div className={`a ${b}`} />', errors: [{ messageId: 'useCn' }] }],
});

tester.run('no-data-slot-locator', wds.rules['no-data-slot-locator'], {
  valid: [
    "screen.getByTestId('dialog--content')",
    "expect(el).toHaveAttribute('data-slot', 'dialog')",
    "const css = 'data-slot is a CSS hook'",
    "expect(el.className).toContain('has-[[data-slot=icon]]:pl-2')",
  ],
  invalid: [
    {
      code: 'container.querySelector(\'[data-slot="dialog"]\')',
      errors: [{ messageId: 'useTestId' }],
    },
    { code: "page.locator('[data-slot]')", errors: [{ messageId: 'useTestId' }] },
    { code: 'el.querySelectorAll(`[data-slot^=${slot}]`)', errors: [{ messageId: 'useTestId' }] },
  ],
});

tester.run('satisfies-meta', wds.rules['satisfies-meta'], {
  valid: [
    "const meta = { title: 'A' } satisfies Meta<typeof A>;",
    'const story: StoryObj<typeof A> = {};',
  ],
  invalid: [
    {
      code: "const meta: Meta<typeof A> = { title: 'A' };",
      errors: [{ messageId: 'useSatisfies' }],
    },
  ],
});

tester.run('disable-needs-reason', wds.rules['disable-needs-reason'], {
  valid: [
    '// oxlint-disable-next-line no-console -- the CLI reports progress\nconsole.log(1);',
    '/* eslint-disable no-console -- generated file */',
    '// a comment about oxlint-disable directives',
  ],
  invalid: [
    {
      code: '// oxlint-disable-next-line no-console\nconsole.log(1);',
      errors: [{ messageId: 'addReason' }],
    },
    { code: '/* eslint-disable no-console */', errors: [{ messageId: 'addReason' }] },
  ],
});
