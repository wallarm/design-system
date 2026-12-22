// Lab-only checks: Ip has no DS unit tests to copy; the DS e2e scenarios are Ip.scenarios.test.tsx.
import type { FC } from 'react';
import { afterEach, describe, expect, it, rs } from '@rstest/core';
import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import * as DsStories from '../../../components/Ip/Ip.stories';
import { labStory } from '../../testing/labStory';
import { lookParity } from '../../testing/lookParity';
import * as LabStories from './Ip.stories';
import { Ip, IpAddress, IpCountry, IpList, IpProvider } from './index';

describe('Ip (lab)', () => {
  it('cascades the test id and keeps the consumer attributes on the row and the list', () => {
    render(
      <IpList data-testid='ips' data-analytics-id='ip-list'>
        <Ip data-testid='ip' data-analytics-id='ip-row'>
          <IpCountry code='US' />
          <IpAddress>8.8.8.8</IpAddress>
          <IpProvider>AWS</IpProvider>
        </Ip>
        <Ip>
          <IpAddress>1.1.1.1</IpAddress>
        </Ip>
      </IpList>,
    );
    expect(screen.getByTestId('ips')).toHaveAttribute('data-analytics-id', 'ip-list');
    expect(screen.getByTestId('ip')).toHaveAttribute('data-analytics-id', 'ip-row');
    expect(screen.getByTestId('ip--address')).toHaveTextContent('8.8.8.8');
    expect(screen.getByTestId('ip--country')).toBeInTheDocument();
    expect(screen.getByTestId('ip--provider')).toHaveTextContent('AWS');
  });

  it('the "+N addresses" link indents past a flag and opens the rest in the lab Popover', async () => {
    render(
      <IpList>
        <Ip>
          <IpCountry code='US' />
          <IpAddress>8.8.8.8</IpAddress>
        </Ip>
        <Ip data-testid='second'>
          <IpAddress>1.1.1.1</IpAddress>
        </Ip>
      </IpList>,
    );
    const link = screen.getByText('+1 address');
    expect(link).toHaveClass('ml-26');
    expect(link).toHaveAttribute('aria-haspopup', 'dialog');
    await userEvent.click(link);
    expect(within(screen.getByRole('dialog')).getByTestId('second')).toBeVisible();
  });

  it('the "+N addresses" link is a tab stop that Enter opens (the DS href-less <a> is not)', async () => {
    render(
      <IpList>
        <Ip>
          <IpAddress>8.8.8.8</IpAddress>
        </Ip>
        <Ip>
          <IpAddress>1.1.1.1</IpAddress>
        </Ip>
      </IpList>,
    );
    await userEvent.tab();
    expect(document.activeElement).toBe(screen.getByRole('button', { name: '+1 address' }));
    await userEvent.keyboard('{Enter}');
    expect(screen.getByRole('dialog')).toBeVisible();
  });

  it('renders nothing without items', () => {
    const { container } = render(<IpList />);
    expect(container).toBeEmptyDOMElement();
  });
});

describe('Look parity with components/Ip', () => {
  it.each(['Basic', 'HorizontalMultiple', 'VerticalMultiple'] as const)(
    '%s looks the same',
    async name => {
      const Ds = (DsStories as unknown as Record<string, FC>)[name] as FC;
      expect(await lookParity(labStory(LabStories[name]), <Ds />)).toBe('');
    },
  );

  it('VerticalMultiple with its popover open looks the same', async () => {
    const prepare = async () => {
      await userEvent.click(screen.getByText('+4 addresses'));
    };
    const Ds = DsStories.VerticalMultiple as unknown as FC;
    expect(await lookParity(labStory(LabStories.VerticalMultiple), <Ds />, { prepare })).toBe('');
  });

  it('HorizontalMultiple folded, with its popover open, looks the same', async () => {
    // The row 600px, each address 150px: some fold into the "+N" badge.
    rs.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockImplementation(function (
      this: HTMLElement,
    ) {
      return this.getAttribute('data-slot') === 'ip-list' ? 600 : 150;
    });
    const prepare = async () => {
      await act(() => new Promise(resolve => setTimeout(resolve, 50)));
      await userEvent.click(screen.getByTestId('horizontal-ips-overflow-trigger'));
    };
    const Ds = DsStories.HorizontalMultiple as unknown as FC;
    expect(await lookParity(labStory(LabStories.HorizontalMultiple), <Ds />, { prepare })).toBe('');
  });
});

afterEach(() => {
  rs.restoreAllMocks();
});
