// The DS oracle: components/InlineEdit/InlineEditDate.test.tsx, run on the lab twin. Changed besides
// the imports: the value literal `new CalendarDate(2026, 6, 15)` → `'2026-06-15'` and the trigger
// DateInput's `value={toReactAriaDateValue(…)} onChange={v => setValue(toCalendarDateValue(v))}` →
// `value={typeof value === 'string' ? value : null} onValueChange={v => setValue(v)}` (lab dates are ISO strings, one type:
// MIGRATION.md `date-values`, `date-input-api` 1–2; the `dateValueCast` helpers have nothing to cast),
// and the open popover is found by its test id (`ie--content`), not Ark's
// `[data-scope=date-picker][data-part=content]` (`calendar-api` 12).
import { describe, expect, it } from '@rstest/core';
import { render, screen } from '@testing-library/react';

import { useTestId } from '../../../utils/testId';
import { CalendarBody, CalendarContent, CalendarGrids, CalendarTrigger } from '../Calendar';
import { DateInput } from '../DateInput';
import { InlineEdit } from './InlineEdit';
import { useInlineEdit } from './InlineEditContext';
import { InlineEditControl } from './InlineEditControl';
import { InlineEditDate } from './InlineEditDate';

// `useTestId`/`useInlineEdit` only resolve correctly from a component
// rendered as a descendant of <InlineEdit> — must be its own component, not
// called at the top of the Harness (which renders <InlineEdit> itself).
function DateInputTrigger({ analyticsId }: { analyticsId?: string }) {
  const testId = useTestId('input');
  const { value, setValue } = useInlineEdit();
  return (
    <DateInput
      data-testid={testId}
      data-analytics-id={analyticsId}
      value={typeof value === 'string' ? value : null}
      onValueChange={v => setValue(v)}
      granularity='day'
    />
  );
}

function Harness({
  onCommit,
  analyticsId,
}: {
  onCommit?: (v: unknown) => void;
  analyticsId?: string;
}) {
  return (
    <InlineEdit defaultValue='2026-06-15' defaultEdit onValueCommit={onCommit} data-testid='ie'>
      <InlineEditControl>
        <InlineEditDate>
          <CalendarTrigger>
            <DateInputTrigger analyticsId={analyticsId} />
          </CalendarTrigger>
          <CalendarContent>
            <CalendarBody>
              <CalendarGrids />
            </CalendarBody>
          </CalendarContent>
        </InlineEditDate>
      </InlineEditControl>
    </InlineEdit>
  );
}

describe('InlineEditDate', () => {
  it('renders the calendar open with the segmented trigger input pre-filled', async () => {
    render(<Harness />);
    // Portaled content is present (defaultOpen) — grid day cells exist.
    expect(screen.queryByTestId('ie--content')).toBeTruthy();
    expect(screen.getByTestId('ie--input')).toBeInTheDocument();
  });

  it('derives the shared input testId slot from the ambient InlineEdit root, with no wiring in InlineEditDate itself', () => {
    render(<Harness />);
    expect(screen.getByTestId('ie--input')).toBeInTheDocument();
  });

  it('forwards data-analytics-id to whatever node the consumer places it on', () => {
    render(<Harness analyticsId='date-edit' />);
    const target = document.querySelector('[data-analytics-id="date-edit"]');
    expect(target).toBe(screen.getByTestId('ie--input'));
  });
});
