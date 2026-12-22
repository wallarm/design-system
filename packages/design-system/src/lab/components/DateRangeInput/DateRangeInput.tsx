import { type FC, type HTMLAttributes, type Ref, useEffect } from 'react';
import {
  type ChangeDetails,
  type DateInputFormat,
  type DateInputSegmentData,
  type DateRangeInputApi,
  type DateRangeInputOptions,
  type DateRangeInputState,
  dateRangeInput,
  type EditableType,
  isISODate,
  isISOTime,
} from '@wallarm-org/behaviors';
import { createParts, useMergedRef } from '@wallarm-org/behaviors/react';
import type { DateOrder } from '../../../components/DateFormatProvider/context';
import { useDateFormat } from '../../../components/DateFormatProvider/useDateFormat';
import { InputGroup } from '../../../components/InputGroup/InputGroup';
import { InputGroupAddon } from '../../../components/InputGroup/InputGroupAddon';
import { TemporalPlaceholder } from '../../../components/TemporalCore/TemporalPlaceholder';
import { Calendar, type SvgIconProps, X } from '../../../icons';
import { cn } from '../../../utils/cn';
import { type TestableProps, TestIdProvider, useTestId } from '../../../utils/testId';
import { clearClass, literalClass, segmentClass } from '../DateInput/lib/classes';
import { dsLayouts, dsSegmentText, resolveHourCycle } from '../DateInput/lib/dsLayout';
import { TimeDropdown } from '../DateInput/lib/TimeDropdown';
import { pickedValue, useTimeDropdown } from '../DateInput/lib/useTimeDropdown';
import { useField, useFieldControl } from '../Field/FieldContext';

/** A range as ISO dates, or dates and times by granularity; the start is not after the end. */
export type DateRangeInputValue = [start: string, end: string];

/**
 * Why the value changed: typing (`input-change`), arrows, Page and Home/End keys (`step-key`), a
 * paste, a time picked from a field's list (`item-press`), the Clear button, a form reset.
 */
export type DateRangeInputValueChangeReason =
  | 'input-change'
  | 'step-key'
  | 'paste'
  | 'item-press'
  | 'clear-press'
  | 'reset';

/** The kernel details as they are (R134), with `field`: the end that changed, `null` for a clear or reset. */
export type DateRangeInputValueChangeDetails = ChangeDetails<DateRangeInputValueChangeReason> & {
  field: 'start' | 'end' | null;
};

export interface DateRangeInputProps
  extends Omit<HTMLAttributes<HTMLDivElement>, 'onChange' | 'defaultValue'>,
    TestableProps {
  /** `[start, end]`; `null` while there is no complete range. */
  value?: DateRangeInputValue | null;
  defaultValue?: DateRangeInputValue | null;
  /**
   * Once a segment is finished and both ends are complete and in order; `null` when a complete
   * range loses a segment. A reversed range is invalid and not emitted. `details.cancel()` keeps
   * the value.
   */
  onValueChange?: (
    value: DateRangeInputValue | null,
    details: DateRangeInputValueChangeDetails,
  ) => void;
  /** Default `'day'`. */
  granularity?: 'day' | 'hour' | 'minute' | 'second';
  /** A list of times under each field with time segments (ignored for `'day'`). */
  showTimeDropdown?: boolean;
  /** Minutes between the listed times; default 30. */
  timeStep?: number;
  /** Default: the enclosing lab Field's; a reversed range is invalid too. */
  invalid?: boolean;
  disabled?: boolean;
  readOnly?: boolean;
  required?: boolean;
  /** The name both ends submit under (two entries), unless `startName` / `endName` are set. */
  name?: string;
  startName?: string;
  endName?: string;
  form?: string;
  /** The overlay text while empty; default "Select a date range" / "Select date and time range". */
  placeholder?: string;
  /** Default `true`. */
  showIcon?: boolean;
  size?: 'default' | 'medium' | 'small' | 'inline-edit';
  /** The `role=group` element (`data-slot=date-range-group`), as DS. */
  ref?: Ref<HTMLDivElement>;
}

// The group and the fields keep the DS slots InputGroup's focus, error, disabled and hover looks
// key on; segments, literals and the rest keep the kernel slots. The lab draws Clear (DS markup).
const parts = createParts(dateRangeInput, {
  root: { as: 'div', slot: 'date-range-group' },
  field: { as: 'div', slot: 'input' },
  segment: 'span',
  literal: 'span',
  separator: { as: 'span', slot: 'date-range-separator' },
  clear: null,
  description: 'span',
  'hidden-input': 'input',
} as const);

const isDateTime = (value: string) => {
  const [date, time, extra] = value.split('T');
  return extra === undefined && time !== undefined && isISODate(date) && isISOTime(time);
};
const isRange = (value: unknown): value is DateRangeInputValue =>
  Array.isArray(value) &&
  value.length === 2 &&
  value.every(end => typeof end === 'string' && (isISODate(end) || isDateTime(end)));

const warned = new Set<string>();
/** One console warning per message (dev only): a bad consumer value is dropped, never thrown on. */
const warnOnce = (message: string) => {
  if (process.env.NODE_ENV === 'production' || warned.has(message)) return;
  warned.add(message);
  // biome-ignore lint/suspicious/noConsole: dev-only guard for a consumer value the kernel would throw on
  console.warn(`[DateRangeInput] ${message}`);
};

// DS `getDefaultTemporalPlaceholder({ isRange: true })` (`TemporalCore/utils.ts`, which reaches Ark).
const defaultPlaceholder = (granularity: DateRangeInputProps['granularity']) =>
  granularity === undefined || granularity === 'day'
    ? 'Select a date range'
    : 'Select date and time range';

// Copied from DS `DateRangeGroup.tsx:6-12`.
const groupClass = cn(
  'relative group/temporal flex-1 h-full flex items-center gap-4',
  'focus-within:outline-none',
  'data-disabled:opacity-50 data-disabled:cursor-not-allowed',
);

const kebab = (type: string) => type.replace(/[A-Z]/g, letter => `-${letter.toLowerCase()}`);

interface FieldView {
  segments: DateInputSegmentData[];
  focused: EditableType | null;
  value: string | null;
  userLocale: string | null;
  format: DateInputFormat;
  readOnly: boolean;
  disabled: boolean;
  api: DateRangeInputApi;
}

const selectStart = (state: DateRangeInputState, api: DateRangeInputApi): FieldView => ({
  segments: state.segments.start,
  focused: state.focused && !state.focused.end ? state.focused.type : null,
  value: state.ends.start,
  userLocale: state.userLocale,
  format: state.format,
  readOnly: state.readOnly,
  disabled: state.disabled,
  api,
});
const selectEnd = (state: DateRangeInputState, api: DateRangeInputApi): FieldView => ({
  segments: state.segments.end,
  focused: state.focused?.end ? state.focused.type : null,
  value: state.ends.end,
  userLocale: state.userLocale,
  format: state.format,
  readOnly: state.readOnly,
  disabled: state.disabled,
  api,
});

interface RangeFieldProps {
  end: boolean;
  order: DateOrder;
  providerHourCycle: 12 | 24 | undefined;
  showTimeDropdown: boolean;
  timeStep: number;
  hasIcon: boolean;
}

/**
 * One end as DS `DateRangeSegmentGroup`: the `div.relative` wrapper (the TimeDropdown's anchor and
 * key capture), the `data-slot=input` field with its segments and literals, and its own list.
 */
function RangeField({
  end,
  order,
  providerHourCycle,
  showTimeDropdown,
  timeStep,
  hasIcon,
}: RangeFieldProps) {
  const testId = useTestId();
  const view = parts.useRoot(end ? selectEnd : selectStart);
  const segments = view?.segments ?? [];
  const focused = view?.focused ?? null;
  const value = view?.value ?? null;
  const handlePick = (time: string) =>
    view?.api.setEnd(end, pickedValue(true, value, time), 'item-press');
  const dropdown = useTimeDropdown({
    enabled: showTimeDropdown && segments.some(segment => segment.type === 'hour'),
    value,
    step: timeStep,
    hourCycle: resolveHourCycle(providerHourCycle, view?.userLocale ?? null),
    focused,
    onPick: handlePick,
  });
  const readOnly = view?.readOnly ?? false;
  const disabled = view?.disabled ?? false;
  // The layout the kernel was given, for each literal's origin (DS-inserted or the locale's).
  const types = segments.filter(item => item.editable).map(item => item.type as EditableType);
  const layout = view ? dsLayouts[order](types, view.format) : [];

  return (
    <div className={cn('relative h-full', !hasIcon && !end && 'pl-12')} {...dropdown.groupProps}>
      <parts.Field
        end={end}
        data-testid={testId}
        className={cn('flex items-center gap-0.5', 'h-full', readOnly && 'cursor-not-allowed')}
      >
        {segments.map((segment, index) =>
          segment.editable ? (
            <parts.Segment
              key={segment.type}
              {...dropdown.segmentAria(segment.type as EditableType)}
              type={segment.type as EditableType}
              end={end}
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
              end={end}
              className={literalClass(layout[index]?.origin ?? 'locale', disabled)}
            >
              {segment.text}
            </parts.Literal>
          ),
        )}
      </parts.Field>
      <TimeDropdown state={dropdown} data-testid={testId && `${testId}--time-dropdown`} />
    </div>
  );
}

interface RangeView {
  filled: boolean;
  editing: boolean;
  description: string;
  api: DateRangeInputApi;
}

const selectRange = (state: DateRangeInputState, api: DateRangeInputApi): RangeView => ({
  filled: state.filled,
  editing: state.editing,
  description: state.description,
  api,
});

interface RangeLayoutProps extends HTMLAttributes<HTMLDivElement> {
  order: DateOrder;
  providerHourCycle: 12 | 24 | undefined;
  showTimeDropdown: boolean;
  timeStep: number;
  icon?: FC<SvgIconProps>;
  size: NonNullable<DateRangeInputProps['size']>;
  placeholder: string;
  readOnly: boolean;
  disabled: boolean;
  /** The consumer's or the Field's description, joined with the kernel's value description. */
  describedBy: string | undefined;
  testId: string | undefined;
  ref?: Ref<HTMLDivElement>;
  'data-disabled'?: string;
  'data-readonly'?: string;
}

/**
 * The DS `DateRangeInputInternal` body around the kernel root (rendered `asChild` into the
 * `date-range-group` div): InputGroup, the icon, the group with the placeholder overlay, both
 * fields and the `→` separator, and the Clear addon (always there unless read-only, `invisible`
 * while nothing is filled, so the width never shifts).
 */
function RangeLayout({
  order,
  providerHourCycle,
  showTimeDropdown,
  timeStep,
  icon: Icon,
  size,
  placeholder,
  readOnly,
  disabled,
  describedBy,
  testId,
  'aria-describedby': valueDescription,
  'data-disabled': _dataDisabled,
  'data-readonly': _dataReadOnly,
  ...group
}: RangeLayoutProps) {
  const inputGroupTestId = useTestId('input-group');
  const view = parts.useRoot(selectRange);
  const filled = view?.filled ?? false;
  const showPlaceholder = !!placeholder && !filled && !view?.editing;
  const handleClear = () => view?.api.clear();
  const ariaDescribedBy = [describedBy, valueDescription].filter(Boolean).join(' ') || undefined;
  const field = { order, providerHourCycle, showTimeDropdown, timeStep, hasIcon: !!Icon };

  return (
    <div className='**:data-[slot=input]:first:pr-0 **:data-[slot=input]:last:pl-0'>
      <InputGroup size={size} data-testid={inputGroupTestId}>
        {Icon && (
          <InputGroupAddon>
            <Icon />
          </InputGroupAddon>
        )}
        <div
          {...group}
          aria-describedby={ariaDescribedBy}
          // `"true"`, as DS (the kernel writes `""`); the group's own `data-readonly` is dropped,
          // DS has none there (the fields carry it).
          data-disabled={disabled || undefined}
          className={groupClass}
        >
          {showPlaceholder && (
            <TemporalPlaceholder text={placeholder} className={cn(!Icon && 'pl-12')} />
          )}
          <div className={cn('contents', showPlaceholder && '[&>*]:opacity-0')}>
            <TestIdProvider value={testId && `${testId}--start`}>
              <RangeField end={false} {...field} />
            </TestIdProvider>
            <parts.Separator
              data-testid={inputGroupTestId && `${inputGroupTestId}--separator`}
              className='text-sm text-text-secondary select-none'
            >
              →
            </parts.Separator>
            <TestIdProvider value={testId && `${testId}--end`}>
              <RangeField end {...field} />
            </TestIdProvider>
          </div>
          <parts.Description>{view?.description}</parts.Description>
          <parts.HiddenInput />
          <parts.HiddenInput end />
        </div>
        {!readOnly && (
          <InputGroupAddon align='inline-end'>
            <div className={cn(!filled && 'invisible')}>
              {/* DS `TemporalClear` markup; it takes no `data-testid`, so the lab draws it. */}
              <button
                type='button'
                onClick={handleClear}
                disabled={disabled || !filled}
                aria-label='Clear'
                className={clearClass}
                data-testid={testId && `${testId}--clear`}
              >
                <X size='md' />
              </button>
            </div>
          </InputGroupAddon>
        )}
      </InputGroup>
    </div>
  );
}

/**
 * DS DateRangeInput on the behaviors `dateRangeInput` primitive: two segmented fields with one
 * focus order, values `[start, end]` ISO tuples. Consumer `className`, `style`, `data-testid`,
 * `data-*` and events stay on the wrapper (wrapper-level analytics); `id` and `aria-label` /
 * `-labelledby` / `-describedby` go to the group, which joins a lab `Field`.
 */
export function DateRangeInput({
  'data-testid': testId,
  value,
  defaultValue,
  onValueChange,
  granularity,
  showTimeDropdown = false,
  timeStep = 30,
  invalid,
  disabled,
  readOnly,
  required,
  name,
  startName,
  endName,
  form,
  placeholder,
  showIcon = true,
  size = 'default',
  ref,
  id,
  'aria-label': ariaLabel,
  'aria-labelledby': ariaLabelledBy,
  'aria-describedby': ariaDescribedBy,
  className,
  ...wrapperProps
}: DateRangeInputProps) {
  const { order, hourCycle } = useDateFormat();
  const field = useField();
  const control = useFieldControl();
  const groupRef = useMergedRef<HTMLDivElement>(control?.ref, ref);

  // The value boundary: kernel arithmetic throws on garbage, so a bad value is dropped (R166).
  const problems: string[] = [];
  const checkValue = (prop: string, given: DateRangeInputValue | null | undefined) => {
    if (given === undefined || given === null || isRange(given)) return given;
    problems.push(
      `${prop} ${JSON.stringify(given)} is not an [ISO, ISO] range; it is treated as null.`,
    );
    return null;
  };
  const safeValue = checkValue('value', value);
  const safeDefault = checkValue('defaultValue', defaultValue);
  const validStep = Number.isInteger(timeStep) && timeStep > 0;
  if (!validStep) {
    problems.push(`timeStep ${timeStep} is not a positive whole number of minutes; 30 is used.`);
  }
  const problemKey = problems.join('\n');
  useEffect(() => {
    if (problemKey) for (const problem of problemKey.split('\n')) warnOnce(problem);
  }, [problemKey]);

  const isInvalid = invalid ?? field?.invalid;
  const isDisabled = disabled ?? field?.disabled ?? false;
  const isReadOnly = readOnly ?? field?.readOnly ?? false;

  return (
    <div
      {...wrapperProps}
      data-slot='date-range-input'
      data-testid={testId}
      className={cn('min-w-284', className)}
    >
      <TestIdProvider value={testId}>
        <parts.Root
          asChild
          value={safeValue}
          defaultValue={safeDefault}
          // The kernel reports a wider reason union (`imperative`), which the lab never triggers (R134).
          onValueChange={onValueChange as DateRangeInputOptions['onValueChange']}
          granularity={granularity}
          hourCycle={hourCycle}
          layout={dsLayouts[order]}
          segmentText={dsSegmentText}
          name={name}
          startName={startName}
          endName={endName}
          form={form}
          required={required ?? field?.required}
          readOnly={isReadOnly}
          disabled={isDisabled}
          invalid={isInvalid}
          id={id ?? (control?.attrs.id as string | undefined)}
          aria-label={ariaLabel}
          aria-labelledby={ariaLabelledBy ?? (control ? field?.ariaLabelledby : undefined)}
          aria-errormessage={
            isInvalid ? (control?.attrs['aria-errormessage'] as string | undefined) : undefined
          }
          ref={groupRef}
        >
          <RangeLayout
            order={order}
            providerHourCycle={hourCycle}
            showTimeDropdown={showTimeDropdown}
            timeStep={validStep ? timeStep : 30}
            icon={showIcon ? Calendar : undefined}
            size={size}
            placeholder={placeholder ?? defaultPlaceholder(granularity)}
            readOnly={isReadOnly}
            disabled={isDisabled}
            describedBy={
              ariaDescribedBy ?? (control?.attrs['aria-describedby'] as string | undefined)
            }
            testId={testId}
          />
        </parts.Root>
      </TestIdProvider>
    </div>
  );
}

DateRangeInput.displayName = 'DateRangeInput';
