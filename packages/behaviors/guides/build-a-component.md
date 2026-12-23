<!-- // Ported from UI SDK (vercel-labs/ui, 64223f12), Apache-2.0; modified. -->
# Build a Component

A component the design system doesn't have ships as compound parts, like the system's own: one primitive, written once with `definePrimitive`, rendered as a root and named parts with `createParts`, styled with the design system's recipes, and checked with `checkComponent`. It gets the same keyboard handling, focus, ARIA, server rendering, right-to-left layout and agent support as the system's own components.

## Read First

1. **Does the design system have it?** Ask the DS MCP (`search_component`). A DS component, or one composed from DS components, beats a new one.
2. **Does behaviors have the primitive?** `docs/llms.txt` is the index; open the topic part you need (primitives, a behavior group, guides). The primitive's page lists its parts, states and options. If one covers part of what you build, compose its parts or its behaviors rather than rewriting them. Write a primitive of your own only when the value or the states don't fit.
3. **The types.** Every export has TSDoc in `dist/**/*.d.ts`. Don't read compiled `dist/*.js`: when the docs and types don't say, probe with a throwaway test that renders it and logs the DOM and the callbacks' arguments. Run it with `npx rstest run --reporter=default`: the report rstest prints for an agent leaves out a passing test's `console.log`.

## 1. Write the Spec Before Any Code

Pick the WAI-ARIA pattern from the Authoring Practices and write down its roles, states and keys. Then decide each of these in writing, since they're where components go wrong:

- **Focus on Tab and on open.** Is the group one tab stop? Where does focus land when it opens?
- **Selection and focus.** Does selection follow focus (radio group, single-select listbox), or do arrows only move focus and Space selects (multi-select listbox)?
- **Escape.** Who owns it? Inside a popup, the popup closes on it. A field that clears on Escape claims it only while there's something to clear, with a layer: `pushLayer({ preset: 'tooltip', element: input, onDismiss })`, removed after. `preventDefault` can't: the popup hears the key first.
- **Parts that leave.** When the focused part unmounts, where does focus go?
- **Controls that stop applying.** A control that may hold focus while it can't act is `aria-disabled`, not `disabled`: `disabled` drops focus to the page.
- **Keys with no APG rule.** Pick one, and say which in your report.
- **What an agent may call.** Which api methods are actions a person takes? They go in `agent.actions`.
- **Work that takes time or can be lost.** A button whose handler returns a Promise [waits for it](customize-a-behavior.md#wait-for-a-handler), and an overlay holding unsaved work [refuses to be dismissed](customize-a-behavior.md#refuse-a-dismissal).

The rating below is an APG radio group: one tab stop, arrows move and select (selection follows focus), Home and End go to the ends, and an agent may `setValue`. As in any radio group, a person can't clear it; a parent can, with `value={0}`. It isn't the `radioGroup` primitive, since its value is a number and every star up to the checked one is filled, where a `radioGroup` item only knows whether it's checked itself.

Focus moves before the change is asked for, so when a parent keeps its value or the callback calls `details.cancel()`, an arrow still focuses the next star while the checked one stays checked. `remember: false` then gives the tab stop back to the checked star once focus leaves the group.

## 2. Write the Primitive

Options are `value`/`defaultValue`/`onValueChange(value, details)`; `sync` copies render-time options into state; every visible change goes through `createChange` with a reason; each slot declares its role and, for a focusable role, its `focus`. [Define a Primitive](define-a-primitive.md) explains each piece.

```ts title="ratingPrimitive.ts"
import {
  type ChangeDetails,
  createChange,
  createRovingFocus,
  definePrimitive,
  slotProps,
} from '@wallarm-org/behaviors';

export type RatingReason = 'item-press' | 'list-navigation';

export interface RatingOptions {
  /** The rating, 1 to the number of stars; 0 for none. */
  value?: number;
  defaultValue?: number;
  disabled?: boolean;
  onValueChange?: (value: number, details: ChangeDetails<RatingReason>) => void;
}

export interface RatingState {
  value: number;
  /** The star holding the tab stop. */
  stop: string | null;
  disabled: boolean;
}

const starOf = (value: number) => (value > 0 ? String(value) : null);

/** A star rating: an APG radio group of stars, one tab stop, selection follows focus. */
export const rating = definePrimitive({
  name: 'rating',
  state: (options: RatingOptions): RatingState => {
    const value = options.value ?? options.defaultValue ?? 0;
    return { value, stop: starOf(value), disabled: false };
  },
  sync: options => ({ disabled: options.disabled ?? false }),
  options: { value: 'number', disabled: 'boolean' },
  api: ctx => {
    const change = createChange(ctx);
    const roving = createRovingFocus(ctx, {
      key: 'stop',
      orientation: () => 'both', // APG radio group: all four arrows
      loop: () => true,
      preferred: state => starOf(state.value),
      remember: false, // Tab comes back to the checked star
    });
    return {
      roving,
      // An agent may send any number: only an enabled star's is a rating.
      set: (value: number, reason: RatingReason = 'item-press', event?: Event) =>
        roving.keys().includes(String(value)) && change('value', value, { reason, event }),
    };
  },
  agent: { actions: { setValue: (api, value: number) => api.set(value) } },
  slots: {
    root: {
      role: 'radiogroup',
      attrs: state => ({
        'aria-disabled': state.disabled || undefined,
        'data-disabled': state.disabled ? '' : undefined,
      }),
    },
    star: {
      role: 'radio',
      focus: 'roving',
      props: slotProps<{ value: string }>({ value: true }),
      attrs: (state, view) => ({
        type: 'button',
        disabled: state.disabled || undefined,
        'aria-checked': state.value === Number(view.key),
        tabIndex: view.api.roving.tabIndex(state.stop, String(view.key), state.disabled),
        'data-state': state.value >= Number(view.key) ? 'on' : 'off',
      }),
      press: (ctx, event) => ctx.api.set(Number(ctx.key), 'item-press', event),
      on: {
        keydown: (event, ctx) => {
          const to = ctx.api.roving.keydown(event);
          if (to) ctx.api.set(Number(to), 'list-navigation', event);
        },
      },
      bind: (el, ctx) =>
        ctx.api.roving.register(String(ctx.key), el, { disabled: ctx.store.get().disabled }),
      update: (_el, ctx) =>
        ctx.api.roving.update(String(ctx.key), { disabled: ctx.store.get().disabled }),
    },
  },
});
```

Use the behaviors, don't rewrite them: `createRovingFocus` for one tab stop and arrows, `createSelection`, `createDisclosure`, `createTypeahead`, `pushLayer` and `whenExitEnds` for anything that opens ([Compose Behaviors](compose-behaviors.md)).

## 3. Style It with Recipes

Style with the design system's recipes from `@wallarm-org/design-system/recipes` — the same class strings its own components use — and its tokens; never hard-coded colors, `dark:` classes or inline styles. Put the class strings in one file:

```ts title="classes.ts"
import { buttonBaseRecipe, buttonRecipe, cn } from '@wallarm-org/design-system/recipes';

export const ratingClasses = 'inline-flex items-center gap-2';
export const starClasses = cn(
  buttonBaseRecipe({ size: 'small', iconOnly: true, fullWidth: false }),
  buttonRecipe({ variant: 'ghost', color: 'neutral' }),
  // Hollow or filled, so a star never relies on color alone.
  "text-lg text-icon-secondary before:content-['☆']",
  "data-[state=on]:text-text-warning data-[state=on]:before:content-['★']",
);
```

States come from the primitive's `data-*` attributes (`data-state`, `data-disabled`, `data-orientation`): style them with `data-[state=on]:` variants, never with props. The button recipes style a native `disabled`, so the star's slot sets it. The filled star is `text-text-warning` because `text-icon-warning` falls under 3:1 on the button's hover fill. Both stars are text because the design system's `Star` icon is an outline with no filled version, and a pair from one font matches in size; when it has both, import them from `@wallarm-org/design-system/icons`.

## 4. Render It as Parts

Ship it like a design-system compound component: a root and one named, styled part per visible piece (`Rating`, `RatingStar`), one file each, and an `index.ts` that exports every part and its props type. The consumer writes the stars; a `<Rating max={5} />` that renders them all inside is not the API. A convenience wrapper like that may ship beside the parts, built only from them, never instead of them.

`createParts(primitive, elements)` returns `Root` and one part per slot, typed from the primitive: the Root takes the options as props, each other part its slot's props. Call it once in `parts.ts`; every part file wraps one of them. The parts only render: no key handlers, focus moves or ARIA in them. Each part owes:

- **The consumer's `className`**, merged after its recipe classes with `cn`, and its `ref`.
- **Every other prop**, spread on the part: `data-analytics-id`, `data-analytics-props`, `aria-*`, `id`, handlers. Never rename, filter or parse them.
- **A test-id cascade.** The root takes `data-testid`; every inner part derives `{testId}--{slot}`. Repeated parts all derive the same one, so a repeated part adds its key with `useTestId` (`{testId}--star-3`). A part repeated inside a repeated part (a column's title, once per column) can't tell its column, so the outer part wraps its children in `<TestIdProvider value={testId}>`, and the parts inside derive `{testId}--column-todo--title`. Without a root test id, none render.

```ts title="parts.ts"
import { createParts } from '@wallarm-org/behaviors/react';
import { rating } from './ratingPrimitive';

export const RatingParts = createParts(rating, { root: 'div', star: 'button' });
```

```tsx title="Rating.tsx"
import type { ComponentProps } from 'react';
import { cn } from '@wallarm-org/design-system/recipes';
import { ratingClasses } from './classes';
import { RatingParts } from './parts';

export type RatingProps = ComponentProps<typeof RatingParts.Root>;

export function Rating({ className, ...props }: RatingProps) {
  return <RatingParts.Root {...props} className={cn(ratingClasses, className)} />;
}
```

```tsx title="RatingStar.tsx"
import type { ComponentProps } from 'react';
import { useTestId } from '@wallarm-org/behaviors/react';
import { cn } from '@wallarm-org/design-system/recipes';
import { starClasses } from './classes';
import { RatingParts } from './parts';

export type RatingStarProps = ComponentProps<typeof RatingParts.Star>;

export function RatingStar({ className, ...props }: RatingStarProps) {
  const testId = useTestId(`star-${props.value}`);
  return <RatingParts.Star data-testid={testId} {...props} className={cn(starClasses, className)} />;
}
```

```ts title="index.ts"
export { Rating, type RatingProps } from './Rating';
export { RatingStar, type RatingStarProps } from './RatingStar';
```

```tsx title="Usage.tsx"
import { Rating, RatingStar } from './index';

const STARS = ['1', '2', '3', '4', '5'];

export const Usage = () => (
  <Rating aria-label='Rating' defaultValue={3} data-testid='rating'>
    {STARS.map(star => (
      <RatingStar key={star} value={star} aria-label={`${star} of 5`} />
    ))}
  </Rating>
);
```

## 5. Check It

`checkComponent` renders the component through your function with a `data-testid` and a `data-analytics-id` and checks where they land, its names, its conventions, its WAI-ARIA pattern, and, with a `fixture` of the primitive, its server render and right-to-left keys. `spec.parts` renders each exported part as a consumer writes it and checks it forwards `data-analytics-id`, `className` and `ref` to an element with a `data-slot`, a derived test id and recipe classes, and that the root takes `className` and `ref` too. Add your own tests for what the spec decided ([Testing](testing.md)), then break each behavior once to see a test fail. In the design-system repo, finish with `pnpm check:component <path>`: with Storybook running, it also runs axe on the component's stories.

```tsx title="Rating.test.tsx"
import { expect, it } from '@rstest/core';
import { act, render } from '@testing-library/react';
import { checkComponent, fixture, formatReport, mount } from '@wallarm-org/behaviors/testing';
import { Rating, RatingStar } from './index';
import { rating } from './ratingPrimitive';

const stars = '<star value="1">1</star><star value="2">2</star><star value="3">3</star>';
const root = ({ container }: { container: Element }) => {
  const el = container.firstElementChild;
  if (!el) throw new Error('Nothing rendered');
  return el;
};

it('Rating passes check:component', async () => {
  const report = await checkComponent(
    // `extra` is { 'data-testid': 'rating', 'data-analytics-id': 'rating-check' }.
    extra =>
      root(
        render(
          <Rating aria-label='Rating' defaultValue={3} {...extra}>
            {['1', '2', '3'].map(star => (
              <RatingStar key={star} value={star} aria-label={`${star} of 3`} />
            ))}
          </Rating>,
        ),
      ),
    {
      name: 'Rating',
      pattern: 'radio-group',
      act,
      parts: {
        RatingStar: (extra, part) =>
          root(
            render(
              <Rating aria-label='Rating' {...extra}>
                <RatingStar value='1' aria-label='1 of 1' {...part} />
              </Rating>,
            ),
          ),
      },
      primitive: fixture(rating, { defaultValue: 2 }, `<root aria-label="Rating">${stars}</root>`, [
        'ArrowRight',
        'ArrowLeft',
        'Home',
        'End',
      ]),
    },
  );
  expect(formatReport(report)).not.toMatch(/^(FAIL|SKIP parts)/m);
  expect(report.ok).toBe(true);
});

it('Tab comes back to the checked star after a refused arrow', async () => {
  const view = mount(rating, { value: 1 }, `<root aria-label="Rating">${stars}</root>`);
  try {
    await view.keys('Tab', 'ArrowRight');
    expect(document.activeElement).toBe(view.part('star', '2'));
    expect(view.part('star', '1')?.getAttribute('aria-checked')).toBe('true');
    await view.keys('Tab');
    expect(view.part('star', '1')?.tabIndex).toBe(0);
  } finally {
    view.unmount();
  }
});
```

When it passes, the component is named for screen readers and agents, keyboard complete, safe to render on the server, right in right-to-left pages, testable by `data-testid`, and measurable by `data-analytics-id`.
