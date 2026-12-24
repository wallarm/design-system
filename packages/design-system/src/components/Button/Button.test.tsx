import { describe, expect, it } from '@rstest/core';
import { render, screen } from '@testing-library/react';

import { Button, type ButtonProps } from './Button';

describe('Transitions', () => {
  it.each<ButtonProps['variant']>(['ghost', 'secondary'])(
    'transitions the background along with the other emphasis properties for %s buttons',
    variant => {
      render(
        <Button data-testid='button' variant={variant}>
          Save
        </Button>,
      );

      expect(screen.getByTestId('button')).toHaveClass(
        'transition-[color,background-color,border-color,box-shadow,opacity,scale]',
      );
    },
  );
});

describe('Attribute pass-through', () => {
  it('forwards arbitrary data-* to the click target', () => {
    render(<Button data-analytics-id='TEST_ID'>Click</Button>);

    expect(screen.getByRole('button')).toHaveAttribute('data-analytics-id', 'TEST_ID');
  });

  it('forwards data-analytics-props JSON payload verbatim', () => {
    const payload = JSON.stringify({ feature: 'host', mode: 'delete', count: 3 });

    render(
      <Button data-analytics-id='HOST_DELETE_SUBMIT' data-analytics-props={payload}>
        Delete
      </Button>,
    );

    const btn = screen.getByRole('button');
    expect(btn).toHaveAttribute('data-analytics-id', 'HOST_DELETE_SUBMIT');
    expect(btn).toHaveAttribute('data-analytics-props', payload);
  });

  it('does not let {...rest} fight type/disabled defaults', () => {
    render(
      <Button disabled data-analytics-id='X'>
        Click
      </Button>,
    );

    const btn = screen.getByRole('button');
    expect(btn).toBeDisabled();
    expect(btn).toHaveAttribute('data-analytics-id', 'X');
  });

  it('reaches the polymorphic target when as="a"', () => {
    render(
      <Button as='a' href='/docs' data-analytics-id='LINK_NAV'>
        Docs
      </Button>,
    );

    expect(screen.getByRole('link')).toHaveAttribute('data-analytics-id', 'LINK_NAV');
  });

  it('reaches the asChild target', () => {
    render(
      <Button asChild>
        <a href='/docs' data-analytics-id='CHILD_NAV'>
          Docs
        </a>
      </Button>,
    );

    expect(screen.getByRole('link')).toHaveAttribute('data-analytics-id', 'CHILD_NAV');
  });
});

describe('Size variants', () => {
  it('renders the inline-edit (28px) height', () => {
    render(
      <Button data-testid='button' size='inline-edit'>
        Save
      </Button>,
    );
    expect(screen.getByTestId('button').className).toContain('h-28');
  });
});
