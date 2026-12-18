// The lab Alert against components/Alert: every DS story looks the same, the public API is the DS
// one, and the tooltips are the lab ones. lookParity pairs by data-slot, which the root, content,
// icon, text and the DS Button lack (the lab Button's comes from its primitive; the DS text's
// `tooltip-trigger` is Ark markup), so the classes of every element in the alerts are compared too.

import type { FC } from 'react';
import { describe, expect, it } from '@rstest/core';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import * as DsIndex from '../../../components/Alert';
import * as DsStories from '../../../components/Alert/Alert.stories';
import { labStory } from '../../testing/labStory';
import { lookParity } from '../../testing/lookParity';
import * as LabStories from './Alert.stories';
import * as LabIndex from './index';
import { Alert, AlertClose, AlertContent, AlertDescription, AlertTitle } from './index';

const STORIES = [
  'AllColors',
  'TitleOnly',
  'WithCloseButton',
  'WithControls',
  'WithBottomActions',
  'MinMaxWidth',
  'MaxLines',
  'WithCode',
] as const;

// Every element in the alerts: tag, sorted classes and inline style. The lab Button's
// `aria-disabled:` / `data-disabled:` recipe tokens draw nothing here (Button.test).
const classesIn = (container: HTMLElement) =>
  [...container.querySelectorAll('[role=alert], [role=alert] *')].map(el =>
    [
      el.tagName,
      [...el.classList]
        .filter(token => !/^(aria|data)-disabled:/.test(token))
        .sort()
        .join(' '),
      el.getAttribute('style') ?? '',
    ].join(' | '),
  );

describe('look parity with components/Alert', () => {
  it.each(STORIES)('%s looks the same', async name => {
    const Ds = (DsStories as unknown as Record<string, FC>)[name] as FC;
    expect(
      await lookParity(labStory(LabStories[name]), <Ds />, {
        ignoreSlots: ['tooltip-trigger', 'button'],
      }),
    ).toBe('');
  });

  it.each(STORIES)('%s has the same classes on every element', name => {
    const Ds = (DsStories as unknown as Record<string, FC>)[name] as FC;
    const lab = render(labStory(LabStories[name]));
    const labClasses = classesIn(lab.container);
    lab.unmount();
    const ds = render(<Ds />);
    expect(labClasses).toEqual(classesIn(ds.container));
    ds.unmount();
  });
});

describe('Public API', () => {
  it('has the DS exports; the Ark-free parts are the DS ones', () => {
    expect(Object.keys(LabIndex).sort()).toEqual(Object.keys(DsIndex).sort());
    expect(LabIndex.Alert).toBe(DsIndex.Alert);
    expect(LabIndex.AlertContent).toBe(DsIndex.AlertContent);
    expect(LabIndex.AlertControls).toBe(DsIndex.AlertControls);
    expect(LabIndex.AlertIcon).toBe(DsIndex.AlertIcon);
  });
});

describe('tooltips (lab Tooltip, OverflowTooltip)', () => {
  it('the close button shows "Close" on hover and calls onClick', async () => {
    let closed = 0;
    const close = () => {
      closed += 1;
    };
    render(
      <Alert data-testid='a'>
        <AlertContent>
          <AlertTitle>Title</AlertTitle>
        </AlertContent>
        <AlertClose onClick={close} />
      </Alert>,
    );
    const button = screen.getByTestId('a--close');
    await userEvent.hover(button);
    expect(await screen.findByRole('tooltip')).toHaveTextContent('Close');
    await userEvent.click(button);
    expect(closed).toBe(1);
  });

  it('a title or description opens its tooltip only while cut', async () => {
    render(
      <Alert data-testid='a'>
        <AlertContent>
          <AlertTitle lineClamp={1}>Fits</AlertTitle>
          <AlertDescription lineClamp={1}>Cut text</AlertDescription>
        </AlertContent>
      </Alert>,
    );
    const description = screen.getByTestId('a--description');
    Object.defineProperty(description, 'scrollHeight', { configurable: true, value: 40 });
    Object.defineProperty(description, 'clientHeight', { configurable: true, value: 20 });

    await userEvent.hover(screen.getByTestId('a--title'));
    await new Promise(resolve => setTimeout(resolve, 500));
    expect(screen.queryByRole('tooltip')).toBeNull();
    await userEvent.unhover(screen.getByTestId('a--title'));

    await userEvent.hover(description);
    expect(await screen.findByRole('tooltip')).toHaveTextContent('Cut text');
  });
});
