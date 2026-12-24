import type { ComponentProps, CSSProperties, ReactElement } from 'react';

import { afterEach, describe, expect, it } from '@rstest/core';
import { act, cleanup, render } from '@testing-library/react';

import { listbox } from '../primitives/listbox/listboxPrimitive';
import {
  Content as DialogContent,
  Positioner as DialogPositioner,
  Root as DialogRoot,
  Title as DialogTitle,
} from '../react/parts/dialog/Dialog';
import {
  Dropzone,
  Root as FileRoot,
  HiddenInput,
  Trigger,
} from '../react/parts/fileInput/FileInput';
import { Item as ListboxItem, Root as ListboxRoot } from '../react/parts/listbox/Listbox';
import { Item, ItemInput, Root } from '../react/parts/radioGroup/RadioGroup';
import { Portal } from '../react/Portal';
import { useTestId } from '../react/testId';
import { defined } from '../tests/dom';
import { FIXTURES } from '../tests/fixtures';
import {
  type CheckName,
  type CheckProps,
  type ComponentSpec,
  checkComponent,
  formatReport,
  type PartCheckProps,
} from './checkComponent';
import { fixture } from './fixture';

const STARS = ['1', '2', '3', '4', '5'];

// The element a render put first in its container: the root `checkComponent` checks.
const rootOf = (result: { container: HTMLElement }) =>
  defined(result.container.firstElementChild, 'the rendered root');

interface RatingProps extends Partial<CheckProps> {
  starTestId?: (star: string) => string;
  unnamedStar?: boolean;
  unkeyedInputs?: boolean;
  analyticsOnWrapper?: boolean;
  dropTestId?: boolean;
  className?: string;
  style?: CSSProperties;
}

// A small hand-written component on the behaviors radioGroup parts, the kind an agent writes.
function Rating({
  starTestId = star => `rating--star-${star}`,
  unnamedStar,
  unkeyedInputs,
  analyticsOnWrapper,
  dropTestId,
  className,
  style,
  'data-testid': testId,
  'data-analytics-id': analyticsId,
}: RatingProps) {
  const stars = STARS.map(star => (
    <Item key={star} value={star} data-testid={starTestId(star)}>
      <ItemInput
        value={star}
        data-testid={unkeyedInputs ? undefined : `rating--input-${star}`}
        aria-label={unnamedStar && star === '1' ? undefined : `${star} stars`}
      />
    </Item>
  ));
  return (
    <Root
      data-slot='rating'
      aria-label='Rating'
      orientation='horizontal'
      defaultValue='3'
      data-testid={dropTestId ? undefined : testId}
      data-analytics-id={analyticsOnWrapper ? undefined : analyticsId}
      className={className}
      style={style}
    >
      {analyticsOnWrapper ? <div data-analytics-id={analyticsId}>{stars}</div> : stars}
    </Root>
  );
}

const spec: ComponentSpec = {
  name: 'Rating',
  pattern: 'radio-group',
  act,
  primitive: FIXTURES.radioGroup,
};

function check(props: Omit<RatingProps, keyof CheckProps> = {}, over: Partial<ComponentSpec> = {}) {
  return checkComponent(extra => rootOf(render(<Rating {...extra} {...props} />)), {
    ...spec,
    ...over,
  });
}

const messages = (report: Awaited<ReturnType<typeof check>>, name: CheckName) =>
  report.problems.filter(problem => problem.check === name).map(problem => problem.message);

afterEach(cleanup);

describe('checkComponent', () => {
  it('a good component passes every check it ran', async () => {
    const report = await check();
    expect(report.problems).toEqual([]);
    expect(report.ok).toBe(true);
    expect(report.ran).toEqual([
      'name',
      'testid',
      'analytics',
      'conventions',
      'pattern',
      'server',
      'direction',
    ]);
    expect(formatReport(report)).toMatch(/^PASS name: /);
  });

  it('passes the test id and analytics id derived from the name', async () => {
    let seen: CheckProps | undefined;
    await checkComponent(
      extra => {
        seen = extra;
        return rootOf(render(<Rating {...extra} />));
      },
      { name: 'Star Rating' },
    );
    expect(seen).toEqual({
      'data-testid': 'star-rating',
      'data-analytics-id': 'star-rating-check',
    });
  });

  it('an unnamed control fails name', async () => {
    const report = await check({ unnamedStar: true }, { pattern: undefined });
    expect(report.ok).toBe(false);
    expect(messages(report, 'name').join('\n')).toMatch(
      /<input type="radio"> has no accessible name/,
    );
  });

  it('a root without the test id fails testid', async () => {
    const report = await check({ dropTestId: true });
    expect(messages(report, 'testid')).toEqual([
      'the root <div> has no data-testid="rating"; pass it to the root',
    ]);
  });

  it("a child test id not prefixed with the root's fails testid", async () => {
    const good = await check();
    expect(messages(good, 'testid')).toEqual([]);
    const report = await check({ starTestId: star => `star-${star}` });
    expect(messages(report, 'testid')).toContain(
      'data-testid="star-1" on <label> doesn\'t start with "rating--"',
    );
  });

  // Repeated parts must add their key: five stars sharing `rating--star` can't be told apart.
  it('repeated parts sharing one test id fail testid', async () => {
    const report = await check({ starTestId: () => 'rating--star' });
    expect(messages(report, 'testid')).toEqual([
      'data-testid="rating--star" is on 5 elements; add the key to each repeated part',
    ]);
  });

  // A control with no test id of its own can't be located; a part left unkeyed derives a shared one.
  it('a control with no test id, or one its siblings share, fails testid', async () => {
    const report = await check({ unkeyedInputs: true });
    expect(messages(report, 'testid')).toEqual([
      'data-testid="rating--item-input" is on 5 elements; add the key to each repeated part',
    ]);
    const raw = await checkComponent(
      extra =>
        rootOf(
          render(
            <div data-slot='pair' {...extra}>
              <button type='button'>One</button>
            </div>,
          ),
        ),
      { name: 'Rating' },
    );
    expect(messages(raw, 'testid')).toEqual([
      '<button> has no data-testid; derive it from the root\'s ("rating--…")',
    ]);
  });

  it('a control hidden from assistive technology needs no test id', async () => {
    const report = await checkComponent(
      extra =>
        rootOf(
          render(
            <div data-slot='pair' {...extra}>
              <span aria-hidden='true'>
                <input tabIndex={-1} />
              </span>
            </div>,
          ),
        ),
      { name: 'Rating' },
    );
    expect(messages(report, 'testid')).toEqual([]);
  });

  it('a popup rendered in a portal is checked too', async () => {
    const popup = (inner: ReactElement) =>
      checkComponent(
        extra =>
          rootOf(
            render(
              <>
                <button type='button' data-slot='picker' aria-label='Color' {...extra} />
                <Portal>
                  <div data-slot='picker-content'>{inner}</div>
                </Portal>
              </>,
            ),
          ),
        { name: 'Picker' },
      );
    const good = await popup(
      <button type='button' aria-label='Red' data-testid='picker--red' className='p-4' />,
    );
    expect(good.problems).toEqual([]);
    cleanup();
    // oxlint-disable-next-line jsx-a11y/control-has-associated-label -- the nameless button is the failing case
    const bad = await popup(<button type='button' className='bg-red-500' />);
    expect(bad.problems.map(problem => problem.check)).toEqual(['name', 'testid', 'conventions']);
  });

  it('analytics on a wrapper div, not the radio, fails analytics', async () => {
    const report = await check({ analyticsOnWrapper: true });
    expect(messages(report, 'analytics')).toEqual([
      'data-analytics-id is on <div> (wrapper), not on the control',
    ]);
  });

  it('analytics may sit on a splitter, or on the root of a composite or of several controls', async () => {
    const analyticsOf = async (markup: (extra: CheckProps) => ReactElement) => {
      const report = await checkComponent(extra => rootOf(render(markup(extra))), { name: 'Part' });
      cleanup();
      return messages(report, 'analytics');
    };
    const wrapper = ['data-analytics-id is on <div> (wrapper), not on the control'];
    const button = <button type='button'>Move</button>;

    expect(
      await analyticsOf(extra => (
        <div>
          {/* oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- a window splitter is a focusable separator (APG) */}
          <div role='separator' tabIndex={0} aria-valuenow={40} {...extra} />
        </div>
      )),
    ).toEqual([]);
    expect(await analyticsOf(extra => <div role='separator' {...extra} />)).toEqual(wrapper);
    expect(
      await analyticsOf(extra => (
        <ListboxRoot aria-label='Size' {...extra}>
          <ListboxItem value='s'>S</ListboxItem>
        </ListboxRoot>
      )),
    ).toEqual([]);
    // A grid's keys drive its cells, so it is the container too.
    expect(
      await analyticsOf(extra => (
        <div role='grid' aria-label='Rules' {...extra}>
          <div role='row'>
            <div role='gridcell' tabIndex={0}>
              a
            </div>
          </div>
        </div>
      )),
    ).toEqual([]);
    expect(
      await analyticsOf(extra => (
        <div role='group' {...extra}>
          {button}
          {button}
        </div>
      )),
    ).toEqual([]);
    expect(
      await analyticsOf(extra => (
        <div role='group' {...extra}>
          {button}
        </div>
      )),
    ).toEqual(wrapper);
    // A group around one field and its buttons, like a stepper's: the field holds the value.
    expect(
      await analyticsOf(extra => (
        <div role='group' {...extra}>
          {button}
          <input aria-label='Count' />
          {button}
        </div>
      )),
    ).toEqual(wrapper);
    // Toggle buttons hold values of their own: with a field they are several controls.
    expect(
      await analyticsOf(extra => (
        <div role='group' {...extra}>
          <button type='button' aria-pressed='true'>
            Red
          </button>
          <button type='button' aria-pressed='false'>
            Blue
          </button>
          <input aria-label='Add tag' />
        </div>
      )),
    ).toEqual([]);
    // One field and its one toggle, like a password's show button: the field holds the value.
    expect(
      await analyticsOf(extra => (
        <div role='group' {...extra}>
          <input aria-label='Password' />
          <button type='button' aria-pressed='false'>
            Show
          </button>
        </div>
      )),
    ).toEqual(wrapper);
    // One toggle among action buttons is no field: the buttons are several controls.
    expect(
      await analyticsOf(extra => (
        <div role='group' {...extra}>
          <button type='button' aria-pressed='false'>
            Bold
          </button>
          {button}
          {button}
        </div>
      )),
    ).toEqual([]);
    // Two fields, like a range's, are several controls.
    expect(
      await analyticsOf(extra => (
        <div role='group' {...extra}>
          <input aria-label='From' />
          <input aria-label='To' />
          {button}
        </div>
      )),
    ).toEqual([]);
    // A popup's list isn't the trigger people press.
    expect(
      await analyticsOf(extra => (
        <div>
          {button}
          <div role='listbox' {...extra} />
        </div>
      )),
    ).toEqual(wrapper);
  });

  it('a primitive with no horizontal keys skips direction', async () => {
    const report = await check(
      {},
      {
        primitive: fixture(listbox, {}, '<root aria-label="Size"><item value="s">S</item></root>'),
      },
    );
    expect(report.problems).toEqual([]);
    expect(report.ran).toContain('server');
    expect(formatReport(report)).toMatch(/^SKIP direction: no horizontal keys/m);
  });

  // An open modal makes what mounts after it inert: the kit's own fixture, a part's render.
  it('with spec.cleanup, a modal the render left open holds no later check back', async () => {
    const Viewer = (extra: CheckProps) => (
      <div data-slot='viewer' className='viewer' {...extra}>
        <DialogRoot defaultOpen data-testid={extra['data-testid']}>
          <Portal>
            <DialogPositioner>
              <DialogContent>
                <DialogTitle>Shot</DialogTitle>
              </DialogContent>
            </DialogPositioner>
          </Portal>
        </DialogRoot>
      </div>
    );
    const run = (over: Partial<ComponentSpec>) =>
      checkComponent(extra => rootOf(render(<Viewer {...extra} />)), {
        name: 'Viewer',
        primitive: FIXTURES.radioGroup,
        ...over,
      });
    expect(messages(await run({}), 'direction')).not.toEqual([]);
    cleanup();
    expect(messages(await run({ cleanup }), 'direction')).toEqual([]);
  });

  it('a dark: class and an inline color fail conventions', async () => {
    const style: CSSProperties & Record<`--${string}`, string> = {
      color: 'red',
      width: 10,
      '--gap': '4px',
    };
    const report = await check({
      className: 'p-2 dark:bg-black',
      style,
    });
    expect(messages(report, 'conventions')).toEqual([
      'class "dark:bg-black" on <div>: use a semantic token, not a dark: variant',
      'inline style "color" on <div>: only CSS variables and the styles behaviors writes go inline',
    ]);
    const arbitrary = await check({ className: 'text-[#ff0000] bg-[rgb(0,0,0)]' });
    expect(messages(arbitrary, 'conventions')).toHaveLength(2);
    const palette = await check({ className: 'bg-red-500 text-white hover:border-slate-200/50' });
    expect(messages(palette, 'conventions')).toEqual([
      'class "bg-red-500" on <div>: use a semantic token, not a palette color',
      'class "text-white" on <div>: use a semantic token, not a palette color',
      'class "hover:border-slate-200/50" on <div>: use a semantic token, not a palette color',
    ]);
    const named = await check({ className: 'bg-[red] text-[oklch(0.5_0.2_30)]' });
    expect(messages(named, 'conventions')).toHaveLength(2);
    const keywords = await check({
      className: 'outline-[none] shadow-[none] text-[length] border-[medium] bg-[inherit]',
    });
    expect(messages(keywords, 'conventions')).toEqual([]);
    const tokens = await check({
      className: 'bg-bg-surface-2 text-text-secondary border-border-primary text-[14px] w-[280px]',
    });
    expect(messages(tokens, 'conventions')).toEqual([]);
  });

  it('a root data-slot that is not kebab case fails conventions', async () => {
    const conventionsOf = async (slot: string) => {
      const report = await checkComponent(
        extra => rootOf(render(<div data-slot={slot} {...extra} />)),
        { name: 'TagPicker' },
      );
      cleanup();
      return messages(report, 'conventions');
    };
    expect(await conventionsOf('tag-picker')).toEqual([]);
    expect(await conventionsOf('tagPicker')).toEqual([
      `the root's data-slot "tagPicker" is not kebab case: name the primitive like 'tag-picker'`,
    ]);
  });

  it('a pattern problem is reported, not thrown', async () => {
    const report = await check({}, { pattern: 'menu' });
    expect(report.ok).toBe(false);
    expect(messages(report, 'pattern').length).toBeGreaterThan(0);
    expect(formatReport(report)).toMatch(/^FAIL pattern: /m);
  });

  it('without spec.primitive, server and direction are skipped', async () => {
    const report = await check({}, { primitive: undefined });
    expect(report.ok).toBe(true);
    expect(report.ran).not.toContain('server');
    expect(report.ran).not.toContain('direction');
    expect(formatReport(report)).toMatch(/^SKIP server: /m);
    expect(formatReport(report)).toMatch(/^SKIP direction: /m);
  });

  it("a FileInput on the kit passes conventions despite the hidden input's inline style", async () => {
    const report = await checkComponent(
      extra =>
        rootOf(
          render(
            <FileRoot data-slot='upload' {...extra}>
              <Dropzone data-testid='upload--dropzone'>Drop files</Dropzone>
              <Trigger data-testid='upload--trigger'>Choose</Trigger>
              <HiddenInput data-testid='upload--input' aria-label='Files' />
            </FileRoot>,
          ),
        ),
      { name: 'Upload' },
    );
    expect(messages(report, 'conventions')).toEqual([]);
  });

  // Every primitive's own output, open where its fixture opens (positioners, toasts, the tour).
  for (const [name, primitive] of Object.entries(FIXTURES)) {
    it(`the ${name} primitive's own inline styles pass conventions`, async () => {
      const report = await checkComponent(
        () => {
          const { container } = primitive.mount();
          container.setAttribute('data-slot', 'fixture');
          return container;
        },
        { name },
      );
      expect(messages(report, 'conventions')).toEqual([]);
    });
  }
});

// A compound listbox the way the guide builds one: a root and a styled, forwarding option part.
type OptionProps = ComponentProps<typeof ListboxItem>;
const Fruits = ({ className, ...props }: ComponentProps<typeof ListboxRoot>) => (
  <ListboxRoot aria-label='Fruit' {...props} className={['fruits', className].join(' ')} />
);
function FruitsOption({ className, ...props }: OptionProps) {
  const testId = useTestId(`option-${props.value}`);
  return (
    <ListboxItem data-testid={testId} {...props} className={['option', className].join(' ')} />
  );
}
const DropsClassName = (props: OptionProps) => <FruitsOption {...props} className={undefined} />;
const Unstyled = (props: OptionProps) => <ListboxItem {...props} />;
const DropsRef = (props: OptionProps) => <FruitsOption {...props} ref={undefined} />;
const OwnTestId = (props: OptionProps) => <FruitsOption {...props} data-testid='apple' />;
// oxlint-disable-next-line eslint/no-unused-vars -- drops `value`, so the part has no key
function NoSlot({ value: _, className, ...props }: OptionProps) {
  const testId = useTestId('option');
  return <div data-testid={testId} {...props} className={`option ${className}`} />;
}
const Swallows = ({ value, children }: OptionProps) => (
  <FruitsOption value={value}>{children}</FruitsOption>
);

type FruitsProps = ComponentProps<typeof ListboxRoot>;
const RootDropsClassName = (props: FruitsProps) => <Fruits {...props} className={undefined} />;
const RootDropsRef = (props: FruitsProps) => <Fruits {...props} ref={undefined} />;

function checkParts(
  Option: (props: OptionProps) => ReactElement,
  Root: (props: FruitsProps) => ReactElement = Fruits,
) {
  return checkComponent(
    extra =>
      rootOf(
        render(
          <Fruits {...extra}>
            <FruitsOption value='apple'>Apple</FruitsOption>
          </Fruits>,
        ),
      ),
    {
      name: 'Fruits',
      parts: {
        FruitsOption: (root, part) =>
          rootOf(
            render(
              <Root {...root}>
                <Option value='apple' {...part}>
                  Apple
                </Option>
              </Root>,
            ),
          ),
      },
    },
  );
}

describe('checkComponent parts', () => {
  it('a part built from the parts, styled and forwarding everything, passes', async () => {
    const report = await checkParts(FruitsOption);
    expect(messages(report, 'parts')).toEqual([]);
    expect(report.ran).toContain('parts');
    expect(formatReport(report)).toMatch(/^PASS parts: /m);
  });

  it('hands each part the analytics id of its name, a className and a ref', async () => {
    let seen: PartCheckProps | undefined;
    await checkComponent(extra => rootOf(render(<Fruits {...extra} />)), {
      name: 'Fruits',
      parts: {
        FruitsOption: (root, part) => {
          seen = part;
          return rootOf(
            render(
              <Fruits {...root}>
                <FruitsOption value='apple' {...part} />
              </Fruits>,
            ),
          );
        },
      },
    });
    expect(seen).toMatchObject({
      'data-analytics-id': 'fruits-option-check',
      className: 'fruits-option-check',
    });
    expect(typeof seen?.ref).toBe('function');
  });

  it.each([
    [
      'swallows the props it does not own',
      Swallows,
      'FruitsOption: data-analytics-id is on no element',
    ],
    ['drops the className', DropsClassName, "FruitsOption: the consumer's className"],
    ['has no classes of its own', Unstyled, 'FruitsOption: <div> has no classes of its own'],
    ['drops the ref', DropsRef, "FruitsOption: ref doesn't reach"],
    ['sets a test id of its own', OwnTestId, 'FruitsOption: <div> has data-testid="apple"'],
    ['is not built from a slot', NoSlot, 'FruitsOption: <div> has no data-slot'],
  ])('a part that %s fails parts', async (_, Option, message) => {
    const report = await checkParts(Option);
    expect(report.ok).toBe(false);
    expect(messages(report, 'parts')).toEqual([expect.stringContaining(message)]);
  });

  it.each([
    ['drops the className', RootDropsClassName, "the root: the consumer's className isn't on it"],
    ['drops the ref', RootDropsRef, "the root: ref doesn't reach <div>"],
  ])('a root that %s fails parts', async (_, Root, message) => {
    const report = await checkParts(FruitsOption, Root);
    expect(messages(report, 'parts')).toEqual([expect.stringContaining(message)]);
  });

  it('without spec.parts, or with none in it, parts is skipped', async () => {
    for (const parts of [undefined, {}]) {
      const report = await check({}, { parts });
      expect(report.ran).not.toContain('parts');
      expect(formatReport(report)).toMatch(/^SKIP parts: no spec.parts/m);
    }
  });
});
