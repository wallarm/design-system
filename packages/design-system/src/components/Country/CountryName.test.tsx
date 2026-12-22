import { createRef } from 'react';

import { describe, expect, it, rs } from '@rstest/core';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';

import { Country } from './Country';
import { CountryName } from './CountryName';

describe('CountryName', () => {
  it('protects tooltip attributes while composing events and merging consumer classes', async () => {
    const onPointerEnter = rs.fn();
    render(
      <Country code='US' data-testid='country'>
        <CountryName
          id='consumer-id'
          aria-describedby='consumer-description'
          data-state='consumer-state'
          data-part='consumer-part'
          data-ownedby='consumer-owner'
          className='text-md whitespace-normal'
          onPointerEnter={onPointerEnter}
        />
      </Country>,
    );
    const label = screen.getByTestId('country--name');
    expect(label).toHaveClass('text-md', 'whitespace-normal');
    expect(label).not.toHaveClass('text-xs');
    expect(label).toHaveAttribute('data-part', 'trigger');
    expect(label.getAttribute('data-ownedby')).not.toContain('consumer-owner');
    expect(label.getAttribute('aria-describedby')).not.toBe('consumer-description');
    Object.defineProperties(label, { scrollWidth: { value: 200 }, clientWidth: { value: 100 } });
    fireEvent.pointerEnter(label, { pointerType: 'mouse' });
    fireEvent.pointerMove(label, { pointerType: 'mouse' });
    await waitFor(() => expect(screen.getByRole('tooltip')).toBeInTheDocument(), { timeout: 3000 });
    expect(label).toHaveAttribute('aria-describedby', screen.getByRole('tooltip').id);
    expect(label).toHaveAttribute('data-state', 'open');
    expect(onPointerEnter).toHaveBeenCalledOnce();
  });

  it('forwards native props, classes and ref to the visible country name', () => {
    const ref = createRef<HTMLSpanElement>();
    const onClick = rs.fn();
    render(
      <Country code='US' data-testid='country'>
        <CountryName
          ref={ref}
          id='country-label'
          className='consumer-name'
          aria-label='Selected country'
          data-analytics-id='COUNTRY_NAME'
          onClick={onClick}
        />
      </Country>,
    );

    const label = screen.getByTestId('country--name');
    expect(label.id).not.toBe('country-label');
    expect(label.id).toBeTruthy();
    expect(label).toHaveClass('consumer-name', 'truncate');
    expect(label).toHaveAttribute('aria-label', 'Selected country');
    expect(label).toHaveAttribute('data-analytics-id', 'COUNTRY_NAME');
    expect(ref.current).toBe(label);
    expect(label.tagName).toBe('SPAN');
    fireEvent.click(label);
    expect(onClick).toHaveBeenCalledOnce();
  });

  it('allows a consumer test id to override the inherited one', () => {
    render(
      <Country code='US' data-testid='country'>
        <CountryName data-testid='chosen-country' />
      </Country>,
    );
    expect(screen.getByTestId('chosen-country')).toHaveTextContent('United States');
  });
});
