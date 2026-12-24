// The DS Separator suite (components/Separator/__tests__/Separator.test.tsx) on the lab twin, plus
// the DS oracle: the same markup and look for every orientation, `decorative` and spacing, and the
// lab FieldSeparator against the DS one.

import { describe, expect, it } from '@rstest/core';
import { render, screen } from '@testing-library/react';

import * as DsField from '../../../components/Field';
import * as DsIndex from '../../../components/Separator';
import type { SeparatorProps as DsSeparatorProps } from '../../../components/Separator/Separator';
import { TestIdProvider } from '../../../utils/testId';
import { ofType } from '../../testing/dom';
import { lookParity } from '../../testing/lookParity';
import type { Equals } from '../../testing/typeEquals';
import { FieldSeparator } from '../Field';
import * as LabIndex from './index';
import { Separator, type SeparatorProps } from './index';

/** The element's attributes, sorted: the same set means the same markup. */
const attrsOf = (el: Element) =>
  [...el.attributes].map(attr => `${attr.name}="${attr.value}"`).sort();
const markup = (tree: React.ReactElement) => {
  const { container, unmount } = render(tree);
  const attrs = attrsOf(ofType(container.firstElementChild, Element));
  const tag = container.firstElementChild?.tagName;
  unmount();
  return [tag, ...attrs];
};

describe('Separator (the DS suite)', () => {
  it('keeps its computed classes when a consumer className is passed', () => {
    render(<Separator className='mt-8' data-testid='sep' />);
    expect(screen.getByTestId('sep')).toHaveClass('shrink-0', 'bg-border-primary', 'mt-8');
  });

  it('lets a consumer utility override a conflicting computed class (twMerge)', () => {
    render(<Separator spacing={8} className='my-2' data-testid='sep' />);
    const separator = screen.getByTestId('sep');
    expect(separator).toHaveClass('my-2');
    expect(separator).not.toHaveClass('my-8');
  });

  it('forwards arbitrary props to the root element', () => {
    render(<Separator id='divider-1' data-analytics-id='section-split' data-testid='sep' />);
    const separator = screen.getByTestId('sep');
    expect(separator).toHaveAttribute('id', 'divider-1');
    expect(separator).toHaveAttribute('data-analytics-id', 'section-split');
  });
});

describe('Separator on the behaviors primitive', () => {
  it('is decorative by default (the DS default, passed to the primitive explicitly)', () => {
    render(<Separator data-testid='sep' />);
    const separator = screen.getByTestId('sep');
    expect(separator).toHaveAttribute('role', 'none');
    expect(separator).not.toHaveAttribute('aria-orientation');
    expect(separator).toHaveAttribute('data-orientation', 'horizontal');
  });

  it('decorative={false} is announced with its orientation', () => {
    render(<Separator decorative={false} orientation='vertical' />);
    expect(screen.getByRole('separator')).toHaveAttribute('aria-orientation', 'vertical');
  });

  it("a consumer data-slot lands (TimelineSeparator's), and none is added", () => {
    render(<Separator data-slot='timeline-separator' data-testid='a' />);
    render(<Separator data-testid='b' />);
    expect(screen.getByTestId('a')).toHaveAttribute('data-slot', 'timeline-separator');
    expect(screen.getByTestId('b')).not.toHaveAttribute('data-slot');
  });
});

describe('DS oracle', () => {
  const cases: (DsSeparatorProps & { 'data-slot'?: string })[] = [
    {},
    { orientation: 'vertical' },
    { decorative: false },
    { orientation: 'vertical', decorative: false, spacing: 16 },
    { orientation: 'horizontal', spacing: 144, className: 'my-2' },
    { role: 'presentation', 'aria-orientation': 'vertical', id: 'x', 'data-slot': 'own' },
  ];

  it.each(cases)('the same markup as components/Separator: %o', props => {
    expect(markup(<Separator {...props} />)).toEqual(markup(<DsIndex.Separator {...props} />));
  });

  it('FieldSeparator: the same markup and test id as the DS one', () => {
    const tree = (Part: typeof FieldSeparator) => (
      <TestIdProvider value='form'>
        <Part spacing={8} />
      </TestIdProvider>
    );
    expect(markup(tree(FieldSeparator))).toEqual(markup(tree(DsField.FieldSeparator)));
    expect(markup(tree(FieldSeparator))).toContain('data-testid="form--separator"');
  });
});

describe('look parity with components/Separator', () => {
  for (const orientation of ['horizontal', 'vertical'] as const) {
    for (const decorative of [true, false]) {
      it(`${orientation}, decorative ${decorative}`, async () => {
        // The DS root has no data-slot of its own; lookParity pairs elements by it.
        expect(
          await lookParity(
            <Separator
              data-slot='separator'
              orientation={orientation}
              decorative={decorative}
              spacing={12}
            />,
            <DsIndex.Separator
              data-slot='separator'
              orientation={orientation}
              decorative={decorative}
              spacing={12}
            />,
          ),
        ).toBe('');
      });
    }
  }
});

describe('Public API', () => {
  it('exports what the DS index exports', () => {
    expect(Object.keys(LabIndex).sort()).toEqual(Object.keys(DsIndex).sort());
    const same: Equals<SeparatorProps, DsSeparatorProps> = true;
    expect(same).toBe(true);
  });
});
