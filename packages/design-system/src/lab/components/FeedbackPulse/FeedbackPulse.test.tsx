// The DS FeedbackPulse suite (components/FeedbackPulse/FeedbackPulse.test.tsx) on the lab twin, plus
// the DS oracle: the same look in every phase, the DS keys on the scale and the layer's Escape.
// Deliberate differences (API.md): the keys land on the focused radio, Left and Right swap right
// to left, and the scale submits nothing (no name).
import { act, type ReactElement, useState } from 'react';
import { describe, expect, it, rs } from '@rstest/core';
import { fireEvent, render, screen } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import type { FeedbackPulseProps as DsFeedbackPulseProps } from '../../../components/FeedbackPulse';
import { FeedbackPulse as DsFeedbackPulse } from '../../../components/FeedbackPulse';
import { lookParity } from '../../testing/lookParity';
import type { Equals } from '../../testing/typeEquals';
import { Dialog, DialogBody, DialogContent, DialogHeader, DialogTitle } from '../Dialog';
import { FeedbackPulse, type FeedbackPulseProps } from './index';

const noop = () => undefined;

describe('FeedbackPulse (the DS suite)', () => {
  it('renders nothing when closed', () => {
    render(<FeedbackPulse open={false} onOpenChange={noop} onSubmit={noop} data-testid='fp' />);
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('renders the Rating phase when open', () => {
    render(<FeedbackPulse open onOpenChange={noop} onSubmit={noop} data-testid='fp' />);
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByText('How easy was it to use this feature?')).toBeInTheDocument();
    expect(screen.getByRole('radiogroup')).toBeInTheDocument();
    expect(screen.getAllByRole('radio')).toHaveLength(5);
    expect(screen.getByText('Very difficult')).toBeInTheDocument();
    expect(screen.getByText('Very easy')).toBeInTheDocument();
    // Comment + Send are present but collapsed & inert (progressive reveal) until a score is picked
    expect(screen.getByRole('button', { name: 'Send' }).closest('[inert]')).not.toBeNull();
  });

  it('reveals the comment field and Send after a score is picked', async () => {
    const user = userEvent.setup();
    render(<FeedbackPulse open onOpenChange={noop} onSubmit={noop} data-testid='fp' />);

    await user.click(screen.getByRole('radio', { name: '4' }));

    expect(screen.getByRole('radio', { name: '4' })).toHaveAttribute('aria-checked', 'true');
    expect(screen.getByPlaceholderText('Tell us why? (optional)')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Send' })).toBeInTheDocument();
    // The comment + Send block is now revealed — no longer inert
    expect(screen.getByRole('button', { name: 'Send' }).closest('[inert]')).toBeNull();
  });

  it('hides the comment field when showComment is false', async () => {
    const user = userEvent.setup();
    render(
      <FeedbackPulse
        open
        showComment={false}
        onOpenChange={noop}
        onSubmit={noop}
        data-testid='fp'
      />,
    );
    await user.click(screen.getByRole('radio', { name: '2' }));
    expect(screen.queryByPlaceholderText('Tell us why? (optional)')).toBeNull();
    expect(screen.getByRole('button', { name: 'Send' })).toBeInTheDocument();
  });

  it('moves the selection with arrow keys (roving radiogroup)', async () => {
    const user = userEvent.setup();
    render(<FeedbackPulse open onOpenChange={noop} onSubmit={noop} data-testid='fp' />);
    await user.click(screen.getByRole('radio', { name: '3' }));

    // DS hears the keys on the radiogroup; the rating's radio holds them, as a native radio.
    await user.keyboard('{ArrowRight}');
    expect(screen.getByRole('radio', { name: '4' })).toHaveAttribute('aria-checked', 'true');

    await user.keyboard('{ArrowLeft}');
    expect(screen.getByRole('radio', { name: '3' })).toHaveAttribute('aria-checked', 'true');
  });

  it('sets roving tabindex — only the selected (or first) radio is tabbable', async () => {
    const user = userEvent.setup();
    render(<FeedbackPulse open onOpenChange={noop} onSubmit={noop} data-testid='fp' />);
    // Before any pick, first radio is the tab stop.
    expect(screen.getByRole('radio', { name: '1' })).toHaveAttribute('tabindex', '0');
    await user.click(screen.getByRole('radio', { name: '5' }));
    expect(screen.getByRole('radio', { name: '5' })).toHaveAttribute('tabindex', '0');
    expect(screen.getByRole('radio', { name: '1' })).toHaveAttribute('tabindex', '-1');
  });

  it('submits with score + comment and shows the confirmation', async () => {
    const user = userEvent.setup();
    const onSubmit = rs.fn();
    render(<FeedbackPulse open onOpenChange={noop} onSubmit={onSubmit} data-testid='fp' />);

    await user.click(screen.getByRole('radio', { name: '5' }));
    await user.type(screen.getByPlaceholderText('Tell us why? (optional)'), 'Loved it');
    await user.click(screen.getByRole('button', { name: 'Send' }));

    expect(onSubmit).toHaveBeenCalledWith({ score: 5, comment: 'Loved it' });
    expect(screen.getByText('Thanks a lot! — Wallarm Team')).toBeInTheDocument();
    expect(screen.queryByRole('radiogroup')).toBeNull();
  });

  it('submits with an undefined comment when left blank', async () => {
    const user = userEvent.setup();
    const onSubmit = rs.fn();
    render(<FeedbackPulse open onOpenChange={noop} onSubmit={onSubmit} data-testid='fp' />);
    await user.click(screen.getByRole('radio', { name: '2' }));
    await user.click(screen.getByRole('button', { name: 'Send' }));
    expect(onSubmit).toHaveBeenCalledWith({ score: 2, comment: undefined });
  });

  it('closes with reason "dismiss" from the Rating close button', async () => {
    const user = userEvent.setup();
    const onOpenChange = rs.fn();
    render(<FeedbackPulse open onOpenChange={onOpenChange} onSubmit={noop} data-testid='fp' />);
    await user.click(screen.getByRole('button', { name: 'Close' }));
    expect(onOpenChange).toHaveBeenCalledWith(false, 'dismiss');
  });

  it('closes with reason "dismiss" on Escape', () => {
    const onOpenChange = rs.fn();
    render(<FeedbackPulse open onOpenChange={onOpenChange} onSubmit={noop} data-testid='fp' />);
    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' });
    expect(onOpenChange).toHaveBeenCalledWith(false, 'dismiss');
  });

  it('closes with reason "dismiss" on Escape even when focus is outside the card', () => {
    const onOpenChange = rs.fn();
    render(
      <>
        <button type='button'>Elsewhere</button>
        <FeedbackPulse open onOpenChange={onOpenChange} onSubmit={noop} data-testid='fp' />
      </>,
    );
    screen.getByRole('button', { name: 'Elsewhere' }).focus();
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(onOpenChange).toHaveBeenCalledWith(false, 'dismiss');
  });

  it('leaves Escape to an open Dialog layer instead of also dismissing', async () => {
    const user = userEvent.setup();
    const onOpenChange = rs.fn();
    const onDialogOpenChange = rs.fn();
    render(
      <>
        <Dialog open onOpenChange={onDialogOpenChange}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Title</DialogTitle>
            </DialogHeader>
            <DialogBody>
              <button type='button'>Inside</button>
            </DialogBody>
          </DialogContent>
        </Dialog>
        <FeedbackPulse open onOpenChange={onOpenChange} onSubmit={noop} data-testid='fp' />
      </>,
    );
    (await screen.findByRole('button', { name: 'Inside' })).focus();
    await user.keyboard('{Escape}');
    expect(onDialogOpenChange).toHaveBeenCalled();
    expect(onOpenChange).not.toHaveBeenCalled();
  });

  it('closes with reason "submit" from the Submitted close button', async () => {
    const user = userEvent.setup();
    const onOpenChange = rs.fn();
    render(<FeedbackPulse open onOpenChange={onOpenChange} onSubmit={noop} data-testid='fp' />);
    await user.click(screen.getByRole('radio', { name: '3' }));
    await user.click(screen.getByRole('button', { name: 'Send' }));
    await user.click(screen.getByRole('button', { name: 'Close' }));
    expect(onOpenChange).toHaveBeenCalledWith(false, 'submit');
  });

  it('moves focus to the Submitted Close button on entering the Submitted phase', async () => {
    const user = userEvent.setup();
    render(<FeedbackPulse open onOpenChange={noop} onSubmit={noop} data-testid='fp' />);

    await user.click(screen.getByRole('radio', { name: '4' }));
    await user.click(screen.getByRole('button', { name: 'Send' }));

    expect(screen.getByRole('button', { name: 'Close' })).toHaveFocus();
  });

  it('auto-dismisses the Submitted phase with reason "submit" after dismissDuration', () => {
    rs.useFakeTimers();
    const onOpenChange = rs.fn();
    render(
      <FeedbackPulse
        open
        dismissDuration={4000}
        onOpenChange={onOpenChange}
        onSubmit={noop}
        data-testid='fp'
      />,
    );
    // Drive to Submitted with fireEvent (fake-timer friendly; avoids userEvent/timer clash).
    fireEvent.click(screen.getByRole('radio', { name: '3' }));
    fireEvent.click(screen.getByRole('button', { name: 'Send' }));
    act(() => rs.advanceTimersByTime(4200));
    expect(onOpenChange).toHaveBeenCalledWith(false, 'submit');
    rs.useRealTimers();
  });
});

describe('FeedbackPulse on behaviors', () => {
  it('keeps the DS props', () => {
    const same: Equals<FeedbackPulseProps, DsFeedbackPulseProps> = true;
    expect(same).toBe(true);
  });

  it('ArrowUp raises and ArrowDown lowers the score, and an arrow with no score starts from 1', async () => {
    const user = userEvent.setup();
    render(<FeedbackPulse open onOpenChange={noop} onSubmit={noop} />);
    screen.getByRole('radio', { name: '1' }).focus();
    await user.keyboard('{ArrowLeft}');
    expect(screen.getByRole('radio', { name: '1' })).toHaveAttribute('aria-checked', 'true');
    await user.keyboard('{ArrowUp}{ArrowUp}');
    expect(screen.getByRole('radio', { name: '3' })).toHaveAttribute('aria-checked', 'true');
    expect(screen.getByRole('radio', { name: '3' })).toHaveFocus();
    await user.keyboard('{ArrowDown}');
    expect(screen.getByRole('radio', { name: '2' })).toHaveAttribute('aria-checked', 'true');
    await user.keyboard('{ArrowRight}{ArrowRight}{ArrowRight}{ArrowRight}');
    expect(screen.getByRole('radio', { name: '5' })).toHaveAttribute('aria-checked', 'true');
  });

  it('Enter picks the focused score and a held Shift leaves arrows to DS, as on DS buttons', async () => {
    const user = userEvent.setup();
    render(<FeedbackPulse open onOpenChange={noop} onSubmit={noop} />);
    screen.getByRole('radio', { name: '3' }).focus();
    await user.keyboard('{Enter}');
    expect(screen.getByRole('radio', { name: '3' })).toHaveAttribute('aria-checked', 'true');
    await user.keyboard('{Shift>}{ArrowRight}{/Shift}');
    expect(screen.getByRole('radio', { name: '4' })).toHaveAttribute('aria-checked', 'true');
    expect(screen.getByRole('radio', { name: '4' })).toHaveFocus();
  });

  it('takes no focus on open, and Escape from outside the card still dismisses it', async () => {
    const user = userEvent.setup();
    const onOpenChange = rs.fn();
    render(
      <>
        <button type='button'>Elsewhere</button>
        <FeedbackPulse open onOpenChange={onOpenChange} onSubmit={noop} />
      </>,
    );
    expect(document.body).toHaveFocus();
    expect(onOpenChange).not.toHaveBeenCalled();
    await user.keyboard('{Escape}');
    expect(onOpenChange).toHaveBeenCalledWith(false, 'dismiss');
  });

  it('the submitted countdown pauses while the pointer rests on the card', () => {
    rs.useFakeTimers();
    const onOpenChange = rs.fn();
    render(
      <FeedbackPulse open dismissDuration={1000} onOpenChange={onOpenChange} onSubmit={noop} />,
    );
    fireEvent.click(screen.getByRole('radio', { name: '3' }));
    fireEvent.click(screen.getByRole('button', { name: 'Send' }));
    fireEvent.mouseEnter(screen.getByRole('dialog'));
    act(() => rs.advanceTimersByTime(3000));
    expect(onOpenChange).not.toHaveBeenCalled();
    fireEvent.mouseLeave(screen.getByRole('dialog'));
    act(() => rs.advanceTimersByTime(1100));
    expect(onOpenChange).toHaveBeenCalledWith(false, 'submit');
    rs.useRealTimers();
  });

  it('is a closed target: consumer analytics attributes land nowhere (ANALYTICS_GAPS.md CG-1)', () => {
    const props = { 'data-analytics-id': 'PULSE' } as unknown as FeedbackPulseProps;
    render(<FeedbackPulse {...props} open onOpenChange={noop} onSubmit={noop} data-testid='fp' />);
    expect(screen.getByTestId('fp')).not.toHaveAttribute('data-analytics-id');
    expect(screen.getByTestId('fp--scale')).toBeInTheDocument();
  });

  it('unmounts once closed', () => {
    const { rerender } = render(<FeedbackPulse open onOpenChange={noop} onSubmit={noop} />);
    rerender(<FeedbackPulse open={false} onOpenChange={noop} onSubmit={noop} />);
    expect(screen.queryByRole('dialog')).toBeNull();
  });
});

describe('FeedbackPulse look parity', () => {
  const Pulse = ({
    Use,
    phase,
  }: {
    Use: typeof FeedbackPulse;
    phase: 'rating' | 'feedback' | 'submitted';
  }) => {
    const [open] = useState(true);
    return <Use open={open} onOpenChange={noop} onSubmit={noop} data-testid={phase} />;
  };
  const drive = async (phase: string) => {
    if (phase === 'rating') return;
    fireEvent.click(screen.getByRole('radio', { name: '4' }));
    if (phase === 'submitted') fireEvent.click(screen.getByRole('button', { name: 'Send' }));
  };
  // The buttons, textarea and tooltip are other twins' looks (their own parity tests; the lab
  // Tooltip opens on the submitted phase's programmatic focus, Ark's doesn't); the scale's radios
  // carry no data-slot in DS, so their classes are compared one by one below.
  const OTHER_TWINS = [
    'button',
    'textarea-control',
    'tooltip-trigger',
    'tooltip-positioner',
    'tooltip-content',
    'rating',
    'rating-radio',
  ];
  it.each(['rating', 'feedback', 'submitted'] as const)(
    'the %s phase looks as in DS',
    async phase => {
      const lab: ReactElement = <Pulse Use={FeedbackPulse} phase={phase} />;
      const ds: ReactElement = (
        <Pulse Use={DsFeedbackPulse as typeof FeedbackPulse} phase={phase} />
      );
      const result = await lookParity(lab, ds, {
        prepare: () => drive(phase),
        ignoreSlots: OTHER_TWINS,
      });
      expect(result).toBe('');
    },
  );

  it('the scale and its scores have the DS classes, the picked one pressed', () => {
    const look = (Use: typeof FeedbackPulse) => {
      const { unmount } = render(<Use open onOpenChange={noop} onSubmit={noop} />);
      fireEvent.click(screen.getByRole('radio', { name: '2' }));
      const classes = (el: Element) => [...el.classList].sort().join(' ');
      const seen = [
        classes(screen.getByRole('radiogroup')),
        ...screen
          .getAllByRole('radio')
          .map(el => `${classes(el)} ${el.getAttribute('aria-checked')}`),
      ];
      unmount();
      return seen;
    };
    expect(look(FeedbackPulse)).toEqual(look(DsFeedbackPulse as typeof FeedbackPulse));
  });
});
