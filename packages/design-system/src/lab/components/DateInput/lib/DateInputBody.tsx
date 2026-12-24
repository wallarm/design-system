import { type FC, type HTMLAttributes, type Ref, useEffect } from 'react';

import {
  type DateInputApi,
  type DateInputGranularity,
  type DateInputOptions,
  type DateInputSegmentData,
  type EditableType,
  isISODate,
  isISOTime,
} from '@wallarm-org/behaviors';
import { useMergedRef } from '@wallarm-org/behaviors/react';

import type { DateOrder } from '../../../../components/DateFormatProvider/context';
import { useDateFormat } from '../../../../components/DateFormatProvider/useDateFormat';
import { InputGroup } from '../../../../components/InputGroup/InputGroup';
import { InputGroupAddon } from '../../../../components/InputGroup/InputGroupAddon';
import { TemporalPlaceholder } from '../../../../components/TemporalCore/TemporalPlaceholder';
import { Calendar, Clock, type SvgIconProps, X } from '../../../../icons';
import { cn } from '../../../../utils/cn';
import { type TestableProps, TestIdProvider, useTestId } from '../../../../utils/testId';
import { useField, useFieldControl } from '../../Field/FieldContext';
import { clearClass } from './classes';
import { DateRoot, DateSegments, type SegmentKind, TimeRoot, useSegmentRoot } from './DateSegments';
import { dsLayouts, dsSegmentText, resolveHourCycle } from './dsLayout';
import { TimeDropdown } from './TimeDropdown';
import { pickedValue, useTimeDropdown } from './useTimeDropdown';

export type DateInputSize = 'default' | 'medium' | 'small' | 'inline-edit';

/** The props DateInput and TimeInput share; `kind` picks the primitive and the DS defaults. */
export interface DateInputBodyProps
  extends Omit<HTMLAttributes<HTMLDivElement>, 'onChange' | 'defaultValue'>, TestableProps {
  kind: SegmentKind;
  value?: string | null;
  defaultValue?: string | null;
  onValueChange?: DateInputOptions['onValueChange'];
  granularity?: DateInputGranularity;
  min?: string;
  max?: string;
  name?: string;
  form?: string;
  required?: boolean;
  readOnly?: boolean;
  disabled?: boolean;
  invalid?: boolean;
  autoFocus?: boolean;
  showIcon?: boolean;
  placeholder?: string;
  size?: DateInputSize;
  showTimeDropdown?: boolean;
  timeStep?: number;
  ref?: Ref<HTMLDivElement>;
}

/** A Field control attribute that holds text; the rest (a flag, nothing) gives `undefined`. */
const textOf = (value: unknown) => (typeof value === 'string' ? value : undefined);

const isDateTime = (value: string) => {
  const [date, time, extra] = value.split('T');
  return extra === undefined && time !== undefined && isISODate(date) && isISOTime(time);
};
const isValue = (kind: SegmentKind, value: string) =>
  isDateTime(value) || (kind === 'date' ? isISODate(value) : isISOTime(value));

const warned = new Set<string>();
/** One console warning per message (dev only): a bad consumer value is dropped, never thrown on. */
const warnOnce = (message: string) => {
  if (process.env.NODE_ENV === 'production' || warned.has(message)) return;
  warned.add(message);
  console.warn(`[DateInput] ${message}`);
};

// DS `getDefaultTemporalPlaceholder` (`TemporalCore/utils.ts:29-40`, a file that reaches Ark).
const defaultPlaceholder = (kind: SegmentKind, granularity: DateInputGranularity | undefined) => {
  if (kind === 'time') return 'Select time';
  return granularity === undefined || granularity === 'day'
    ? 'Select a date'
    : 'Select date and time';
};

interface GroupView {
  hasValue: boolean;
  hasTime: boolean;
  focused: EditableType | null;
  value: string | null;
  userLocale: string | null;
  api: DateInputApi;
}

// `hasValue`: some editable segment is not a placeholder (DS `DateInputInternal.tsx:76`), not the
// value: a half-typed field (value `null`, R169) keeps its segments and its Clear.
const selectGroup = (
  state: {
    segments: DateInputSegmentData[];
    focused: EditableType | null;
    userLocale: string | null;
  },
  api: DateInputApi,
): GroupView => ({
  hasValue: state.segments.some(segment => segment.editable && !segment.placeholder),
  hasTime: state.segments.some(segment => segment.type === 'hour'),
  focused: state.focused,
  value: api.value,
  userLocale: state.userLocale,
  api,
});

interface GroupLayoutProps extends HTMLAttributes<HTMLDivElement> {
  kind: SegmentKind;
  order: DateOrder;
  /** `DateFormatProvider.hourCycle`; the locale's when unset. */
  providerHourCycle: 12 | 24 | undefined;
  showTimeDropdown: boolean;
  timeStep: number;
  icon?: FC<SvgIconProps>;
  size: DateInputSize;
  placeholder: string;
  readOnly: boolean;
  disabled: boolean;
  /** The consumer's or the Field's description, joined with the kernel's value description. */
  describedBy: string | undefined;
  testId: string | undefined;
  ref?: Ref<HTMLDivElement>;
  'data-disabled'?: string;
}

/**
 * The DS `DateInputInternal` body around the kernel root's group (rendered `asChild` into the
 * group `div`): InputGroup, the icon addon, the un-slotted `div.relative` InlineEdit's
 * `[data-slot=input-group]>div:not([data-slot])` selector needs, the placeholder overlay, the group
 * and the Clear addon.
 */
function GroupLayout({
  kind,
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
  className,
  'aria-describedby': valueDescription,
  'data-disabled': _dataDisabled,
  ...group
}: GroupLayoutProps) {
  const inputGroupTestId = useTestId('input-group');
  const dropdownTestId = useTestId('time-dropdown');
  const view = useSegmentRoot(selectGroup);
  const hasValue = view?.hasValue ?? false;
  const showPlaceholder = !!placeholder && !hasValue && !view?.focused;
  const handlePick = (time: string) =>
    view?.api.setValue(pickedValue(kind === 'date', view.api.value, time), 'item-press');
  const dropdown = useTimeDropdown({
    enabled: showTimeDropdown && (view?.hasTime ?? false),
    value: view?.value ?? null,
    step: timeStep,
    hourCycle: resolveHourCycle(providerHourCycle, view?.userLocale ?? null),
    focused: view?.focused ?? null,
    onPick: handlePick,
  });
  const handleClear = () => view?.api.clear();
  const ariaDescribedBy = [describedBy, valueDescription].filter(Boolean).join(' ') || undefined;

  return (
    <InputGroup size={size} data-testid={inputGroupTestId}>
      {Icon && (
        <InputGroupAddon>
          <Icon />
        </InputGroupAddon>
      )}
      <div className={cn('relative h-full flex-1', !Icon && 'pl-12')} {...dropdown.groupProps}>
        {showPlaceholder && (
          <TemporalPlaceholder text={placeholder} className={cn(!Icon && 'pl-12')} />
        )}
        {/* DS `TemporalSegmentGroup` classes; `data-readonly="true"` as DS (InputGroup reads it). */}
        <div
          {...group}
          aria-describedby={ariaDescribedBy}
          data-readonly={readOnly || undefined}
          className={cn(
            'flex items-center gap-0.5',
            className,
            'h-full',
            showPlaceholder && 'opacity-0',
            readOnly && 'cursor-not-allowed',
          )}
        >
          <DateSegments
            kind={kind}
            order={order}
            testId={testId}
            segmentAria={dropdown.segmentAria}
          />
        </div>
        <TimeDropdown state={dropdown} data-testid={dropdownTestId} />
      </div>
      {hasValue && !readOnly && (
        <InputGroupAddon align='inline-end'>
          {/* DS `TemporalClear` markup; it takes no `data-testid`, so the lab draws it. */}
          <button
            type='button'
            onClick={handleClear}
            disabled={disabled}
            aria-label='Clear'
            className={clearClass}
            data-testid={testId && `${testId}--clear`}
          >
            <X size='md' />
          </button>
        </InputGroupAddon>
      )}
    </InputGroup>
  );
}

/**
 * The DS DateInput / TimeInput body on the kernel `dateInput` / `timeInput` primitive. Consumer
 * `className`, `style`, `data-testid`, `data-*` and events stay on the wrapper (wrapper-level
 * analytics); `id` and `aria-label` / `-labelledby` / `-describedby` go to the segment group, which
 * joins a lab `Field` (OB-DI9).
 */
export function DateInputBody({
  kind,
  'data-testid': testId,
  value,
  defaultValue,
  onValueChange,
  granularity,
  min,
  max,
  name,
  form,
  required,
  readOnly,
  disabled,
  invalid,
  autoFocus,
  showIcon = true,
  placeholder,
  size = 'default',
  showTimeDropdown = false,
  timeStep = 30,
  ref,
  id,
  'aria-label': ariaLabel,
  'aria-labelledby': ariaLabelledBy,
  'aria-describedby': ariaDescribedBy,
  className,
  ...wrapperProps
}: DateInputBodyProps) {
  const { order, hourCycle } = useDateFormat();
  const field = useField();
  const control = useFieldControl();
  const groupRef = useMergedRef<HTMLDivElement>(control?.ref, ref);

  // The value boundary: kernel arithmetic throws on garbage, so a bad value is dropped (R166).
  const problems: string[] = [];
  const checkValue = (prop: string, given: string | null | undefined) => {
    if (given === undefined || given === null || isValue(kind, given)) return given;
    problems.push(
      `${prop} "${given}" is not an ISO ${kind === 'date' ? 'date' : 'time'}; it is treated as null.`,
    );
    return null;
  };
  const checkBound = (prop: string, given: string | undefined) => {
    const valid = given === undefined || isValue(kind, given);
    if (!valid) {
      problems.push(
        `${prop} "${given}" is not an ISO ${kind === 'date' ? 'date' : 'time'}; it is ignored.`,
      );
    }
    return valid ? given : undefined;
  };
  const safeValue = checkValue('value', value);
  const safeDefault = checkValue('defaultValue', defaultValue);
  const safeMin = checkBound('min', min);
  const safeMax = checkBound('max', max);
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
  const Root = kind === 'date' ? DateRoot : TimeRoot;

  return (
    <div
      {...wrapperProps}
      data-slot={kind === 'date' ? 'date-input' : 'time-input'}
      data-testid={testId}
      className={cn(kind === 'date' ? 'min-w-256 flex-1' : 'min-w-156', className)}
    >
      <TestIdProvider value={testId}>
        <Root
          asChild
          value={safeValue}
          defaultValue={safeDefault}
          onValueChange={onValueChange}
          granularity={granularity}
          hourCycle={hourCycle}
          layout={dsLayouts[order]}
          segmentText={dsSegmentText}
          min={safeMin}
          max={safeMax}
          name={name}
          form={form}
          required={required ?? field?.required}
          readOnly={isReadOnly}
          disabled={isDisabled}
          invalid={isInvalid}
          // oxlint-disable-next-line jsx-a11y/no-autofocus -- forwards the consumer's own autoFocus prop (DS DateInput API)
          autoFocus={autoFocus}
          id={id ?? textOf(control?.attrs.id)}
          aria-label={ariaLabel}
          aria-labelledby={ariaLabelledBy ?? (control ? field?.ariaLabelledby : undefined)}
          aria-errormessage={isInvalid ? textOf(control?.attrs['aria-errormessage']) : undefined}
          ref={groupRef}
        >
          <GroupLayout
            kind={kind}
            order={order}
            providerHourCycle={hourCycle}
            showTimeDropdown={showTimeDropdown}
            timeStep={validStep ? timeStep : 30}
            icon={showIcon ? (kind === 'date' ? Calendar : Clock) : undefined}
            size={size}
            placeholder={placeholder ?? defaultPlaceholder(kind, granularity)}
            readOnly={isReadOnly}
            disabled={isDisabled}
            describedBy={ariaDescribedBy ?? textOf(control?.attrs['aria-describedby'])}
            testId={testId}
          />
        </Root>
      </TestIdProvider>
    </div>
  );
}
