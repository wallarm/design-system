// Analytics readiness (docs/metrics/contract.md): consumer data-* land on the root and every part,
// and the close button is the click target, not the alert.
import { describe, expect, it } from '@rstest/core';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { captureAnalyticsClicks } from '../../../testUtils/captureAnalyticsClicks';
import {
  Alert,
  AlertClose,
  AlertContent,
  AlertControls,
  AlertDescription,
  AlertIcon,
  AlertTitle,
} from './index';

describe('Alert — analytics', () => {
  const PROPS = '{"source":"quota"}';

  it('lands data-analytics-* verbatim on the root and parts', () => {
    render(
      <Alert data-testid='a' data-analytics-id='ALERT' data-analytics-props={PROPS}>
        <AlertIcon data-analytics-id='ICON' />
        <AlertContent data-analytics-id='CONTENT'>
          <AlertTitle data-analytics-id='TITLE'>Title</AlertTitle>
          <AlertDescription data-analytics-id='DESCRIPTION'>Text</AlertDescription>
        </AlertContent>
        <AlertControls data-analytics-id='CONTROLS' />
        <AlertClose data-analytics-id='CLOSE' />
      </Alert>,
    );
    expect(screen.getByTestId('a')).toHaveAttribute('data-analytics-id', 'ALERT');
    expect(screen.getByTestId('a').getAttribute('data-analytics-props')).toBe(PROPS);
    for (const [part, id] of [
      ['icon', 'ICON'],
      ['content', 'CONTENT'],
      ['title', 'TITLE'],
      ['description', 'DESCRIPTION'],
      ['controls', 'CONTROLS'],
      ['close', 'CLOSE'],
    ]) {
      expect(screen.getByTestId(`a--${part}`)).toHaveAttribute('data-analytics-id', id);
    }
  });

  it('resolves a close click to the close button', async () => {
    const spy = captureAnalyticsClicks();
    render(
      <Alert data-testid='a' data-analytics-id='ALERT'>
        <AlertClose data-analytics-id='CLOSE' />
      </Alert>,
    );
    await userEvent.click(screen.getByTestId('a--close'));
    expect(spy).toHaveBeenCalledWith('CLOSE');
    expect(spy).not.toHaveBeenCalledWith('ALERT');
  });
});
