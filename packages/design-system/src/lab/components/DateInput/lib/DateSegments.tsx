import {
  type DateInputApi,
  type DateInputFormat,
  type DateInputSegmentData,
  type DateInputState,
  dateInput,
  type EditableType,
  timeInput,
} from '@wallarm-org/behaviors';
import { createParts } from '@wallarm-org/behaviors/react';
import type { DateOrder } from '../../../../components/DateFormatProvider/context';
import { literalClass, segmentClass } from './classes';
import { dsLayouts } from './dsLayout';

// The segment group keeps the DS slot (`input`), which InputGroup's focus, error, disabled and hover
// looks key on; segments and literals keep the kernel slots (react-aria's carry none).
const elements = {
  root: { as: 'div', slot: 'input' },
  segment: 'span',
  literal: 'span',
  // The DS draws its own Clear (no data-slot, hidden while empty); this one is never rendered.
  clear: 'button',
  description: 'span',
  'hidden-input': 'input',
} as const;

const dateParts = createParts(dateInput, elements);
const timeParts = createParts(timeInput, elements);

/** The kernel roots, as the DS segment group (`data-slot=input`). */
export const DateRoot = dateParts.Root;
export const TimeRoot = timeParts.Root;

/**
 * `select(state, api)` of the enclosing DateRoot or TimeRoot. Both hooks run, so the calls stay
 * static; only the enclosing root's answers.
 */
export function useSegmentRoot<T>(
  select: (state: DateInputState, api: DateInputApi) => T,
): T | undefined {
  const date = dateParts.useRoot(select);
  const time = timeParts.useRoot(select);
  return date ?? time;
}

export type SegmentKind = 'date' | 'time';

interface View {
  segments: DateInputSegmentData[];
  description: string;
  readOnly: boolean;
  disabled: boolean;
  format: DateInputFormat;
}

const select = (state: View): View => state;

const kebab = (type: string) => type.replace(/[A-Z]/g, letter => `-${letter.toLowerCase()}`);

export interface DateSegmentsProps {
  kind: SegmentKind;
  order: DateOrder;
  /** The root's test id: segments get `--segment-<type>`. */
  testId: string | undefined;
  /** Extra ARIA per segment: the TimeDropdown's on the focused one. */
  segmentAria?: (type: EditableType) => Record<string, string | boolean | undefined>;
}

/**
 * The kernel segments, literals, description and hidden input of the enclosing root, drawn with the
 * DS `TemporalSegment` / `TemporalSegmentGroup` classes.
 */
export function DateSegments({ kind, order, testId, segmentAria }: DateSegmentsProps) {
  const view = useSegmentRoot(select);
  if (!view) return null;
  const parts = kind === 'date' ? dateParts : timeParts;
  const { segments, description, readOnly, disabled, format } = view;
  // The layout the kernel was given, for each literal's origin (DS-inserted or the locale's).
  const types = segments.filter(item => item.editable).map(item => item.type as EditableType);
  const layout = dsLayouts[order](types, format);
  return (
    <>
      {segments.map((segment, index) =>
        segment.editable ? (
          <parts.Segment
            key={segment.type}
            {...segmentAria?.(segment.type as EditableType)}
            type={segment.type as EditableType}
            suppressContentEditableWarning
            data-testid={testId && `${testId}--segment-${kebab(segment.type)}`}
            className={segmentClass(segment.placeholder, disabled, readOnly)}
          >
            {segment.text}
          </parts.Segment>
        ) : (
          <parts.Literal
            // biome-ignore lint/suspicious/noArrayIndexKey: literals are positional
            key={`literal-${index}`}
            index={index}
            className={literalClass(layout[index]?.origin ?? 'locale', disabled)}
          >
            {segment.text}
          </parts.Literal>
        ),
      )}
      <parts.Description>{description}</parts.Description>
      <parts.HiddenInput />
    </>
  );
}
