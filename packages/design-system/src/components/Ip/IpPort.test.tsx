import { describe, expect, it } from '@rstest/core';
import { render, screen } from '@testing-library/react';

import { Ip } from './Ip';
import { IpPort } from './IpPort';

describe('IpPort', () => {
  it('lets consumer classes override the port offset on the visible code', () => {
    const { rerender } = render(
      <Ip data-testid='ip'>
        <IpPort>:443</IpPort>
      </Ip>,
    );
    expect(screen.getByTestId('ip--port')).toHaveClass('-ml-4', 'shrink');

    rerender(
      <Ip data-testid='ip'>
        <IpPort className='ml-0 text-text-primary'>:443</IpPort>
      </Ip>,
    );
    expect(screen.getByTestId('ip--port')).toHaveClass('ml-0', 'text-text-primary', 'shrink');
    expect(screen.getByTestId('ip--port')).not.toHaveClass('-ml-4', 'text-text-secondary');
  });
});
