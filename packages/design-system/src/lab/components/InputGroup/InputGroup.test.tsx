// The lab InputGroup against DS InputGroup: look parity in each DS state, click-to-focus, the
// field's state on the group, analytics pass-through and test ids.
import type { ReactElement } from 'react';

import { describe, expect, it } from '@rstest/core';
import { fireEvent, render, screen } from '@testing-library/react';

import { InputGroup, InputGroupAddon, InputGroupText } from '.';
import { Input as DsInput } from '../../../components/Input';
import * as Ds from '../../../components/InputGroup';
import { Info, Search } from '../../../icons';
import { lookParity } from '../../testing/lookParity';
import { Input } from '../Input';

type GroupProps = { disabled?: boolean; invalid?: boolean; size?: 'default' | 'small' };

const labGroup = ({ invalid, size, ...rest }: GroupProps = {}): ReactElement => (
  <InputGroup size={size} data-testid='group'>
    <InputGroupAddon>
      <Search />
    </InputGroupAddon>
    <Input placeholder='Enter' {...rest} invalid={invalid} />
    <InputGroupAddon align='inline-end' variant='outline'>
      <InputGroupText>.com</InputGroupText>
      <Info />
    </InputGroupAddon>
  </InputGroup>
);

const dsGroup = ({ invalid, size, ...rest }: GroupProps = {}): ReactElement => (
  <Ds.InputGroup size={size} data-testid='group'>
    <Ds.InputGroupAddon>
      <Search />
    </Ds.InputGroupAddon>
    <DsInput placeholder='Enter' {...rest} error={invalid} />
    <Ds.InputGroupAddon align='inline-end' variant='outline'>
      <InputGroupText>.com</InputGroupText>
      <Info />
    </Ds.InputGroupAddon>
  </Ds.InputGroup>
);

describe('look parity with DS InputGroup', () => {
  const states: [string, { disabled?: boolean; invalid?: boolean; size?: 'small' }][] = [
    ['Basic', {}],
    ['Disabled', { disabled: true }],
    ['WithError', { invalid: true }],
    ['Size small', { size: 'small' }],
  ];
  for (const [name, props] of states) {
    it(`matches in ${name}`, async () => {
      // The primitives mark a disabled field and group with `data-disabled`, which no DS class reads.
      const labOnlyAttrs: Record<string, string[]> = props.disabled
        ? { input: ['data-disabled'], 'input-group': ['data-disabled'] }
        : {};
      expect(await lookParity(labGroup(props), dsGroup(props), { labOnlyAttrs })).toBe('');
    });
  }
});

describe('behavior', () => {
  it('a press on an addon icon or text focuses the field, one on a button does not', () => {
    render(
      <InputGroup>
        <InputGroupAddon>
          <InputGroupText>https://</InputGroupText>
        </InputGroupAddon>
        <Input aria-label='Site' />
        <InputGroupAddon align='inline-end'>
          <button type='button'>Go</button>
        </InputGroupAddon>
      </InputGroup>,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Go' }));
    expect(screen.getByRole('textbox')).not.toHaveFocus();
    fireEvent.click(screen.getByText('https://'));
    expect(screen.getByRole('textbox')).toHaveFocus();
  });

  it('is a group with its size, and marks the field’s state', () => {
    render(
      <InputGroup size='small' data-testid='group'>
        <Input aria-label='Site' defaultValue='a' readOnly />
      </InputGroup>,
    );
    const el = screen.getByTestId('group');
    expect(el).toHaveAttribute('role', 'group');
    expect(el).toHaveAttribute('data-slot', 'input-group');
    expect(el).toHaveAttribute('data-size', 'small');
    expect(el).toHaveAttribute('data-filled', '');
    expect(el).toHaveAttribute('data-readonly', '');
  });

  it('gives addons and text derived test ids', () => {
    render(
      <InputGroup data-testid='group'>
        <InputGroupAddon>
          <InputGroupText>@</InputGroupText>
        </InputGroupAddon>
        <Input aria-label='User' />
      </InputGroup>,
    );
    expect(screen.getByTestId('group--addon')).toBeInTheDocument();
    expect(screen.getByTestId('group--text')).toHaveTextContent('@');
  });

  it('forwards data-analytics-id to the group and to the field', () => {
    render(
      <InputGroup data-testid='group' data-analytics-id='SITE_GROUP'>
        <Input aria-label='Site' data-testid='input' data-analytics-id='SITE' />
      </InputGroup>,
    );
    expect(screen.getByTestId('group')).toHaveAttribute('data-analytics-id', 'SITE_GROUP');
    expect(screen.getByTestId('input')).toHaveAttribute('data-analytics-id', 'SITE');
  });
});
