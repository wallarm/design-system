// Lab-only checks: Country has no DS unit tests to copy, and its DS e2e scenarios are all
// screenshots (look parity here).
import { afterEach, beforeEach, describe, expect, it, rs } from '@rstest/core';
import { act, fireEvent, render, screen } from '@testing-library/react';

import * as DsIndex from '../../../components/Country';
import * as DsStories from '../../../components/Country/Country.stories';
import { labStory, storyComponent } from '../../testing/labStory';
import { lookParity } from '../../testing/lookParity';
import * as LabStories from './Country.stories';
import * as LabIndex from './index';
import { Country, CountryFlag, CountryName, type CountryProps } from './index';

describe('Country (lab)', () => {
  it('exports what the DS index exports; the root and the flag are the DS files', () => {
    expect(Object.keys(LabIndex).sort()).toEqual(Object.keys(DsIndex).sort());
    expect(Country).toBe(DsIndex.Country);
    expect(CountryFlag).toBe(DsIndex.CountryFlag);
  });

  it('cascades the test id and keeps the consumer attributes on the root and the name', () => {
    let name: HTMLElement | null = null;
    const ref = (el: HTMLElement | null) => {
      name = el;
    };
    render(
      <Country code='DE' size='medium' data-testid='country' data-analytics-id='geo'>
        <CountryFlag />
        <CountryName
          ref={ref}
          id='n'
          className='font-mono'
          data-analytics-id='geo-name'
          aria-label='Country'
        />
      </Country>,
    );
    expect(screen.getByTestId('country')).toHaveAttribute('data-analytics-id', 'geo');
    expect(screen.getByTestId('country--flag')).toHaveAttribute('alt', 'Germany');
    const label = screen.getByTestId('country--name');
    expect(label.tagName).toBe('P');
    expect(label).toHaveTextContent('Germany');
    expect(label).toHaveAttribute('data-slot', 'country-name');
    expect(label).toHaveAttribute('data-analytics-id', 'geo-name');
    expect(label).toHaveAttribute('id', 'n');
    expect(label).toHaveAttribute('aria-label', 'Country');
    expect(label).toHaveClass('font-mono', 'truncate', 'text-sm');
    expect(name).toBe(label);
  });

  it('an unknown code drops the flag and prints the code', () => {
    // A JS caller's code the type rejects: set past the type, as one would arrive.
    const props: CountryProps = { code: 'JP' };
    Reflect.set(props, 'code', 'ZZ');
    render(
      <Country {...props} data-testid='country'>
        <CountryFlag />
        <CountryName />
      </Country>,
    );
    expect(screen.queryByTestId('country--flag')).toBe(null);
    expect(screen.getByTestId('country--name')).toHaveTextContent('ZZ');
  });

  describe('the name tooltip', () => {
    beforeEach(() => {
      rs.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    });
    afterEach(() => {
      rs.useRealTimers();
    });

    const hover = (content: number, box: number) => {
      render(
        <Country code='GB' data-testid='country'>
          <CountryName />
        </Country>,
      );
      const label = screen.getByTestId('country--name');
      Object.defineProperty(label, 'scrollWidth', { configurable: true, value: content });
      Object.defineProperty(label, 'clientWidth', { configurable: true, value: box });
      fireEvent.pointerMove(label, { pointerType: 'mouse' });
      act(() => rs.advanceTimersByTime(400));
    };

    it('opens with the full name when the name is cut', () => {
      hover(240, 100);
      expect(screen.getByRole('tooltip')).toHaveTextContent('Great Britain');
    });

    it('stays closed when the name fits', () => {
      hover(100, 100);
      expect(screen.queryByRole('tooltip')).toBe(null);
    });
  });
});

describe('look parity with components/Country', () => {
  it.each(['Sizes', 'FlagOnly', 'NameOnly', 'Examples'] as const)('%s', async story => {
    const Ds = storyComponent(DsStories, story);
    expect(await lookParity(labStory(Reflect.get(LabStories, story)), <Ds />)).toBe('');
  });

  it.each(['small', 'medium'] as const)('Basic, %s', async size => {
    const args = { code: 'JP', size } as const;
    const Ds = storyComponent(DsStories, 'Basic');
    expect(await lookParity(labStory(LabStories.Basic, args), <Ds {...args} />)).toBe('');
  });
});
