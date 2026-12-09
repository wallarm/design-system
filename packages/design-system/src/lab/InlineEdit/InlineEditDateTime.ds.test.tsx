// The DS oracle: components/InlineEdit/InlineEditDateTime.test.tsx, run on the lab twin. Changed besides
// the imports: the value literal `new CalendarDate(2026, 6, 15)` → `'2026-06-15'` and the trigger
// DateInput's `value={toReactAriaDateValue(…)} onChange={v => setValue(toCalendarDateValue(v))}` →
// `value={value ?? null} onValueChange={v => setValue(v)}` (lab dates are ISO strings, one type:
// MIGRATION.md `date-values`, `date-input-api` 1–2; the `dateValueCast` helpers have nothing to cast),
// and the open popover is found by its test id (`ie--content`), not Ark's
// `[data-scope=date-picker][data-part=content]` (`calendar-api` 12). Here also: the lab
// CalendarInputHeader's DateInput takes `{id}--input` from the cascade (DS's has no test id), so it
// shares `ie--input` with the trigger; the trigger's is read inside the control (`inControl`), as
// the header is portaled out of it (API.md, Differences).
import { describe, expect, it } from '@rstest/core';
import { render, screen, within } from '@testing-library/react';
import { useTestId } from '../../utils/testId';
import {
  CalendarBody,
  CalendarContent,
  CalendarGrids,
  CalendarInputHeader,
  CalendarTrigger,
} from '../Calendar';
import { DateInput } from '../DateInput';
import { InlineEdit } from './InlineEdit';
import { useInlineEdit } from './InlineEditContext';
import { InlineEditControl } from './InlineEditControl';
import { InlineEditDateTime } from './InlineEditDateTime';

function DateInputTrigger({ analyticsId }: { analyticsId?: string }) {
  const testId = useTestId('input');
  const { value, setValue } = useInlineEdit<string | null>();
  return (
    <DateInput
      data-testid={testId}
      data-analytics-id={analyticsId}
      value={value ?? null}
      onValueChange={v => setValue(v)}
      granularity='minute'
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
        <InlineEditDateTime>
          <CalendarTrigger>
            <DateInputTrigger analyticsId={analyticsId} />
          </CalendarTrigger>
          <CalendarContent>
            <CalendarBody>
              <CalendarInputHeader />
              <CalendarGrids />
            </CalendarBody>
          </CalendarContent>
        </InlineEditDateTime>
      </InlineEditControl>
    </InlineEdit>
  );
}

const inControl = () => within(screen.getByTestId('ie--control'));

describe('InlineEditDateTime', () => {
  it('renders the calendar open with the time-aware header', () => {
    render(<Harness />);
    const content = screen.queryByTestId('ie--content');
    expect(content).toBeTruthy();
    // CalendarInputHeader renders a minute-granularity DateInput in the popover
    // header — its segments carry `data-segment` (see TemporalSegment.tsx), so
    // hour/minute segments prove the time-aware header rendered.
    expect(content?.querySelector('[data-segment="hour"]')).toBeTruthy();
    expect(content?.querySelector('[data-segment="minute"]')).toBeTruthy();
  });

  it('derives the shared input testId slot from the ambient InlineEdit root, with no wiring in InlineEditDateTime itself', () => {
    render(<Harness />);
    expect(inControl().getByTestId('ie--input')).toBeInTheDocument();
  });

  it('forwards data-analytics-id to whatever node the consumer places it on', () => {
    render(<Harness analyticsId='date-edit' />);
    const target = document.querySelector('[data-analytics-id="date-edit"]');
    expect(target).toBe(inControl().getByTestId('ie--input'));
  });
});
