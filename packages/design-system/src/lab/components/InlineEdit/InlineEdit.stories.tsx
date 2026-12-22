import { useRef, useState } from 'react';
import type { TimeValue } from '@react-aria/datepicker';
import { format } from 'date-fns';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import { dateParts, monthNames, timeParts } from '@wallarm-org/behaviors';
import { Attribute, AttributeLabel, AttributeValue } from '../../../components/Attribute';
import { Button } from '../../../components/Button';
import { DateFormatProvider } from '../../../components/DateFormatProvider';
import * as DSOverflowList from '../../../components/OverflowList';
import { VStack } from '../../../components/Stack';
import { Tag } from '../../../components/Tag';
import { Text } from '../../../components/Text';
import { Calendar as CalendarIcon, ChevronDown, Clock } from '../../../icons';
import * as DS from '../../../index';
import {
  CalendarBody,
  CalendarContent,
  CalendarGrids,
  CalendarInputHeader,
  CalendarTrigger,
} from '../Calendar';
import { DateInput } from '../DateInput';
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogFooter,
  DialogFooterControls,
  DialogHeader,
  DialogTitle,
} from '../Dialog';
import { OverflowList } from '../OverflowList';
import {
  SelectButton,
  SelectContent,
  type SelectDataItem,
  SelectInput,
  SelectOption,
  SelectOptionIndicator,
  SelectOptionText,
  SelectPositioner,
} from '../Select';
import {
  InlineEdit,
  type InlineEditContextValue,
  InlineEditControl,
  InlineEditDate,
  InlineEditDateTime,
  InlineEditError,
  InlineEditInput,
  InlineEditNumber,
  InlineEditPreview,
  InlineEditPreviewIcon,
  InlineEditPreviewValue,
  InlineEditSelect,
  InlineEditTextarea,
  InlineEditTime,
} from './index';

const DESCRIPTION = [
  'The lab InlineEdit (the behaviors `createInlineEdit` through `useInlineEdit`, and the lab Input, Textarea, NumberInput and Tooltip) above, today’s `InlineEdit` below, in the same state.',
  'Look and behavior are meant to be the same: click or press Enter on the value, Enter or leaving commits, Escape reverts, and a Promise from `onValueCommit` shows loading, then saved or the error.',
  'The select, date, date-time and time editors are the lab Select, Calendar and TimeInput, and their values are the lab ones: ISO strings for dates and times.',
  'What differs: after Enter or Escape focus goes back to the value; the "Edit" tooltip sits under the value, not under the pointer.',
].join(' ');

const meta = {
  title: 'Behaviors/Components/InlineEdit',
  component: InlineEdit,
  parameters: { layout: 'centered', docs: { description: { component: DESCRIPTION } } },
} satisfies Meta<typeof InlineEdit>;

export default meta;

type Story = StoryFn<typeof meta>;
const label = 'text-xs text-text-secondary mb-8';

/** Click "Checkout API", type, press Enter: it commits, and focus is back on the value. */
export const TextEditor: Story = () => {
  const [text, setText] = useState('Checkout API');
  const handleCommit = (value: unknown) => setText(value as string);
  // DS: TextEditor (from components/InlineEdit/InlineEdit.stories.tsx)
  const [dsText, setDsText] = useState('Checkout API');
  return (
    <DS.VStack gap={32} align='start'>
      <div data-testid='lab' className='w-[320px]'>
        <p className={label}>Lab</p>
        <Attribute>
          <AttributeLabel>Name</AttributeLabel>
          <AttributeValue>
            <InlineEdit value={text} onValueCommit={handleCommit} data-testid='text'>
              <InlineEditPreview data-analytics-id='inline-edit-name'>{text}</InlineEditPreview>
              <InlineEditControl>
                <InlineEditInput data-analytics-id='inline-edit-name-input' aria-label='Name' />
              </InlineEditControl>
              <InlineEditError />
            </InlineEdit>
          </AttributeValue>
        </Attribute>
      </div>
      <div data-testid='ds'>
        <p className={label}>DS</p>
        <div className='w-[320px]'>
          <DS.Attribute>
            <DS.AttributeLabel>Name</DS.AttributeLabel>
            <DS.AttributeValue>
              <DS.InlineEdit
                value={dsText}
                onValueCommit={v => setDsText(v as string)}
                data-testid='text'
              >
                <DS.InlineEditPreview data-analytics-id='inline-edit-name'>
                  {dsText}
                </DS.InlineEditPreview>
                <DS.InlineEditControl>
                  <DS.InlineEditInput
                    data-analytics-id='inline-edit-name-input'
                    aria-label='Name'
                  />
                </DS.InlineEditControl>
                <DS.InlineEditError />
              </DS.InlineEdit>
            </DS.AttributeValue>
          </DS.Attribute>
        </div>
      </div>
    </DS.VStack>
  );
};

/** Click the port: a number input with steppers; Enter commits. */
export const NumberEditor: Story = () => {
  const [port, setPort] = useState('8443');
  const handleCommit = (value: unknown) => setPort(value as string);
  // DS: NumberEditor (from components/InlineEdit/InlineEdit.stories.tsx)
  const [dsPort, setDsPort] = useState('8443');
  return (
    <DS.VStack gap={32} align='start'>
      <div data-testid='lab' className='w-[320px]'>
        <p className={label}>Lab</p>
        <Attribute>
          <AttributeLabel>Port</AttributeLabel>
          <AttributeValue>
            <InlineEdit value={port} onValueCommit={handleCommit} data-testid='number'>
              <InlineEditPreview>{port}</InlineEditPreview>
              <InlineEditControl>
                <InlineEditNumber aria-label='Port' />
              </InlineEditControl>
            </InlineEdit>
          </AttributeValue>
        </Attribute>
      </div>
      <div data-testid='ds'>
        <p className={label}>DS</p>
        <div className='w-[320px]'>
          <DS.Attribute>
            <DS.AttributeLabel>Port</DS.AttributeLabel>
            <DS.AttributeValue>
              <DS.InlineEdit
                value={dsPort}
                onValueCommit={v => setDsPort(v as string)}
                data-testid='number'
              >
                <DS.InlineEditPreview>{dsPort}</DS.InlineEditPreview>
                <DS.InlineEditControl>
                  <DS.InlineEditNumber />
                </DS.InlineEditControl>
              </DS.InlineEdit>
            </DS.AttributeValue>
          </DS.Attribute>
        </div>
      </div>
    </DS.VStack>
  );
};

const NOTE =
  'Displays a labeled value for a single object attribute. Used in detail panels, drawers and forms to present structured information.';

/** Click the note: Enter adds a line, Cmd/Ctrl+Enter commits. */
export const TextareaEditor: Story = () => {
  const [note, setNote] = useState(NOTE);
  const handleCommit = (value: unknown) => setNote(value as string);
  // DS: TextareaEditor (from components/InlineEdit/InlineEdit.stories.tsx)
  const [about, setAbout] = useState(
    'Displays a labeled value for a single object attribute. Used in detail panels, drawers and forms to present structured information.',
  );
  return (
    <DS.VStack gap={32} align='start'>
      <div data-testid='lab' className='w-[320px]'>
        <p className={label}>Lab</p>
        <Attribute>
          <AttributeLabel>About</AttributeLabel>
          <AttributeValue>
            <InlineEdit value={note} onValueCommit={handleCommit} data-testid='textarea'>
              <InlineEditPreview lineClamp={3}>{note}</InlineEditPreview>
              <InlineEditControl>
                <InlineEditTextarea minRows={2} maxRows={6} />
              </InlineEditControl>
              <InlineEditError />
            </InlineEdit>
          </AttributeValue>
        </Attribute>
      </div>
      <div data-testid='ds'>
        <p className={label}>DS</p>
        <div className='w-[320px]'>
          <DS.Attribute>
            <DS.AttributeLabel>About</DS.AttributeLabel>
            <DS.AttributeValue>
              <DS.InlineEdit
                value={about}
                onValueCommit={v => setAbout(v as string)}
                data-testid='textarea'
              >
                <DS.InlineEditPreview lineClamp={3}>{about}</DS.InlineEditPreview>
                <DS.InlineEditControl>
                  <DS.InlineEditTextarea minRows={2} maxRows={6} />
                </DS.InlineEditControl>
                <DS.InlineEditError />
              </DS.InlineEdit>
            </DS.AttributeValue>
          </DS.Attribute>
        </div>
      </div>
    </DS.VStack>
  );
};

const roleItems: SelectDataItem[] = [
  { label: 'Admin', value: 'admin' },
  { label: 'Editor', value: 'editor' },
  { label: 'Viewer', value: 'viewer' },
  { label: 'Auditor', value: 'auditor' },
];

const tagItems: SelectDataItem[] = [
  { label: 'production', value: 'production' },
  { label: 'us-east-1', value: 'us-east-1' },
  { label: 'critical', value: 'critical' },
  { label: 'tier-1', value: 'tier-1' },
  { label: 'public', value: 'public' },
  { label: 'monitored', value: 'monitored' },
];

const roleLabelOf = (value: string) => roleItems.find(item => item.value === value)?.label ?? value;

const MONTHS = monthNames('en-US', 'short');
// DS: `d MMM, yyyy` and `h:mm a` (date-fns), here from the ISO parts.
const dateLabelOf = (iso: string | null) => {
  const parts = iso ? dateParts(iso.slice(0, 10)) : undefined;
  return parts ? `${parts.day} ${MONTHS[parts.month - 1]}, ${parts.year}` : '—';
};
const timeLabelOf = (iso: string | null) => {
  const parts = iso ? timeParts(iso) : undefined;
  if (!parts) return '—';
  const minute = String(parts.minute).padStart(2, '0');
  return `${parts.hour % 12 || 12}:${minute} ${parts.hour < 12 ? 'AM' : 'PM'}`;
};

const dsRoleItems: DS.SelectDataItem[] = [
  { label: 'Admin', value: 'admin' },
  { label: 'Editor', value: 'editor' },
  { label: 'Viewer', value: 'viewer' },
  { label: 'Auditor', value: 'auditor' },
];

/** Click the role: the list opens; a pick closes it and commits. */
export const SelectEditor: Story = () => {
  const [role, setRole] = useState<string[]>(['editor']);
  const handleCommit = (value: unknown) => setRole(value as string[]);
  // DS: SelectEditor (from components/InlineEdit/InlineEdit.stories.tsx)
  const [dsRole, setDsRole] = useState<string[]>(['editor']);
  const roleLabel = dsRoleItems.find(i => i.value === (dsRole[0] ?? ''))?.label ?? '';
  return (
    <DS.VStack gap={32} align='start'>
      <div data-testid='lab' className='w-[320px]'>
        <p className={label}>Lab</p>
        <Attribute>
          <AttributeLabel>Role</AttributeLabel>
          <AttributeValue>
            <InlineEdit value={role} onValueCommit={handleCommit} data-testid='select'>
              <InlineEditPreview>
                <InlineEditPreviewValue>{roleLabelOf(role[0] ?? '')}</InlineEditPreviewValue>
                <InlineEditPreviewIcon>
                  <ChevronDown size='md' />
                </InlineEditPreviewIcon>
              </InlineEditPreview>
              <InlineEditControl>
                <InlineEditSelect items={roleItems}>
                  <SelectButton size='inline-edit' />
                  <SelectPositioner>
                    <SelectContent>
                      {roleItems.map(item => (
                        <SelectOption key={item.value} item={item}>
                          <SelectOptionText>{item.label}</SelectOptionText>
                          <SelectOptionIndicator />
                        </SelectOption>
                      ))}
                    </SelectContent>
                  </SelectPositioner>
                </InlineEditSelect>
              </InlineEditControl>
            </InlineEdit>
          </AttributeValue>
        </Attribute>
      </div>
      <div data-testid='ds'>
        <p className={label}>DS</p>
        <div className='w-[320px]'>
          <DS.Attribute>
            <DS.AttributeLabel>Role</DS.AttributeLabel>
            <DS.AttributeValue>
              <DS.InlineEdit
                value={dsRole}
                onValueCommit={v => setDsRole(v as string[])}
                data-testid='select'
              >
                <DS.InlineEditPreview>
                  <DS.InlineEditPreviewValue>{roleLabel}</DS.InlineEditPreviewValue>
                  <DS.InlineEditPreviewIcon>
                    <ChevronDown size='md' />
                  </DS.InlineEditPreviewIcon>
                </DS.InlineEditPreview>
                <DS.InlineEditControl>
                  <DS.InlineEditSelect items={dsRoleItems}>
                    <DS.SelectButton size='inline-edit' />
                    <DS.SelectPositioner>
                      <DS.SelectContent>
                        {dsRoleItems.map(item => (
                          <DS.SelectOption key={item.value} item={item}>
                            <DS.SelectOptionText>{item.label}</DS.SelectOptionText>
                            <DS.SelectOptionIndicator />
                          </DS.SelectOption>
                        ))}
                      </DS.SelectContent>
                    </DS.SelectPositioner>
                  </DS.InlineEditSelect>
                </DS.InlineEditControl>
              </DS.InlineEdit>
            </DS.AttributeValue>
          </DS.Attribute>
        </div>
      </div>
    </DS.VStack>
  );
};

/** The same editor with `multiple`: picks keep the list open; closing it commits. */
export const MultiSelectEditor: Story = () => {
  const [roles, setRoles] = useState<string[]>(['editor', 'viewer']);
  const handleCommit = (value: unknown) => setRoles(value as string[]);
  // DS: MultiSelectEditor (from components/InlineEdit/InlineEdit.stories.tsx)
  const [dsRoles, setDsRoles] = useState<string[]>(['editor', 'viewer']);
  const rolesLabel = dsRoles.map(v => dsRoleItems.find(i => i.value === v)?.label ?? v).join(', ');
  return (
    <DS.VStack gap={32} align='start'>
      <div data-testid='lab' className='w-[320px]'>
        <p className={label}>Lab</p>
        <Attribute>
          <AttributeLabel>Roles</AttributeLabel>
          <AttributeValue>
            <InlineEdit value={roles} onValueCommit={handleCommit} data-testid='multi-select'>
              <InlineEditPreview>
                <InlineEditPreviewValue>{roles.map(roleLabelOf).join(', ')}</InlineEditPreviewValue>
                <InlineEditPreviewIcon>
                  <ChevronDown size='md' />
                </InlineEditPreviewIcon>
              </InlineEditPreview>
              <InlineEditControl>
                <InlineEditSelect items={roleItems} multiple>
                  <SelectButton size='inline-edit' />
                  <SelectPositioner>
                    <SelectContent>
                      {roleItems.map(item => (
                        <SelectOption key={item.value} item={item}>
                          <SelectOptionText>{item.label}</SelectOptionText>
                          <SelectOptionIndicator />
                        </SelectOption>
                      ))}
                    </SelectContent>
                  </SelectPositioner>
                </InlineEditSelect>
              </InlineEditControl>
            </InlineEdit>
          </AttributeValue>
        </Attribute>
      </div>
      <div data-testid='ds'>
        <p className={label}>DS</p>
        <div className='w-[320px]'>
          <DS.Attribute>
            <DS.AttributeLabel>Roles</DS.AttributeLabel>
            <DS.AttributeValue>
              <DS.InlineEdit
                value={dsRoles}
                onValueCommit={v => setDsRoles(v as string[])}
                data-testid='multi-select'
              >
                <DS.InlineEditPreview>
                  <DS.InlineEditPreviewValue>{rolesLabel}</DS.InlineEditPreviewValue>
                  <DS.InlineEditPreviewIcon>
                    <ChevronDown size='md' />
                  </DS.InlineEditPreviewIcon>
                </DS.InlineEditPreview>
                <DS.InlineEditControl>
                  <DS.InlineEditSelect items={dsRoleItems} multiple>
                    <DS.SelectButton size='inline-edit' />
                    <DS.SelectPositioner>
                      <DS.SelectContent>
                        {dsRoleItems.map(item => (
                          <DS.SelectOption key={item.value} item={item}>
                            <DS.SelectOptionText>{item.label}</DS.SelectOptionText>
                            <DS.SelectOptionIndicator />
                          </DS.SelectOption>
                        ))}
                      </DS.SelectContent>
                    </DS.SelectPositioner>
                  </DS.InlineEditSelect>
                </DS.InlineEditControl>
              </DS.InlineEdit>
            </DS.AttributeValue>
          </DS.Attribute>
        </div>
      </div>
    </DS.VStack>
  );
};

const dsTagItems: DS.SelectDataItem[] = [
  { label: 'production', value: 'production' },
  { label: 'us-east-1', value: 'us-east-1' },
  { label: 'critical', value: 'critical' },
  { label: 'tier-1', value: 'tier-1' },
  { label: 'public', value: 'public' },
  { label: 'monitored', value: 'monitored' },
];

/** A multi-select whose value reads as tags, with the tags trigger. */
export const TagsEditor: Story = () => {
  const renderTag = (tag: string) => <Tag key={tag}>{tag}</Tag>;
  const [tags, setTags] = useState<string[]>(['production', 'critical']);
  const handleCommit = (value: unknown) => setTags(value as string[]);
  // DS: TagsEditor (from components/InlineEdit/InlineEdit.stories.tsx)
  const [dsTags, setDsTags] = useState<string[]>(['production', 'critical']);
  return (
    <DS.VStack gap={32} align='start'>
      <div data-testid='lab' className='w-[320px]'>
        <p className={label}>Lab</p>
        <Attribute>
          <AttributeLabel>Tags</AttributeLabel>
          <AttributeValue>
            <InlineEdit value={tags} onValueCommit={handleCommit} data-testid='tags'>
              <InlineEditPreview>
                <InlineEditPreviewValue>
                  <OverflowList className='gap-4' items={tags} itemRenderer={renderTag} />
                </InlineEditPreviewValue>
                <InlineEditPreviewIcon>
                  <ChevronDown size='md' />
                </InlineEditPreviewIcon>
              </InlineEditPreview>
              <InlineEditControl>
                <InlineEditSelect items={tagItems} multiple>
                  <SelectInput data-testid='tags--input' size='inline-edit' />
                  <SelectPositioner>
                    <SelectContent>
                      {tagItems.map(item => (
                        <SelectOption key={item.value} item={item}>
                          <SelectOptionText>{item.label}</SelectOptionText>
                          <SelectOptionIndicator />
                        </SelectOption>
                      ))}
                    </SelectContent>
                  </SelectPositioner>
                </InlineEditSelect>
              </InlineEditControl>
            </InlineEdit>
          </AttributeValue>
        </Attribute>
      </div>
      <div data-testid='ds'>
        <p className={label}>DS</p>
        <div className='w-[320px]'>
          <DS.Attribute>
            <DS.AttributeLabel>Tags</DS.AttributeLabel>
            <DS.AttributeValue>
              <DS.InlineEdit
                value={dsTags}
                onValueCommit={v => setDsTags(v as string[])}
                data-testid='tags'
              >
                <DS.InlineEditPreview>
                  <DS.InlineEditPreviewValue>
                    <DSOverflowList.OverflowList
                      className='gap-4'
                      items={dsTags}
                      itemRenderer={tag => <DS.Tag key={tag}>{tag}</DS.Tag>}
                    />
                  </DS.InlineEditPreviewValue>
                  <DS.InlineEditPreviewIcon>
                    <ChevronDown size='md' />
                  </DS.InlineEditPreviewIcon>
                </DS.InlineEditPreview>
                <DS.InlineEditControl>
                  <DS.InlineEditSelect items={dsTagItems} multiple>
                    <DS.SelectInput data-testid='tags--input' size='inline-edit' />
                    <DS.SelectPositioner>
                      <DS.SelectContent>
                        {dsTagItems.map(item => (
                          <DS.SelectOption key={item.value} item={item}>
                            <DS.SelectOptionText>{item.label}</DS.SelectOptionText>
                            <DS.SelectOptionIndicator />
                          </DS.SelectOption>
                        ))}
                      </DS.SelectContent>
                    </DS.SelectPositioner>
                  </DS.InlineEditSelect>
                </DS.InlineEditControl>
              </DS.InlineEdit>
            </DS.AttributeValue>
          </DS.Attribute>
        </div>
      </div>
    </DS.VStack>
  );
};

// Reads the InlineEdit draft through useInlineEdit(), so it must render below <DS.InlineEdit>:
// InlineEdit exposes the draft only through context (as in the DS story).
function DateInputTrigger({ granularity }: { granularity: 'day' | 'minute' }) {
  const testId = DS.useTestId('input');
  const { value, setValue } = DS.useInlineEdit<DS.DateValue | null>();
  const resolvedValue =
    granularity === 'minute' ? DS.withMinuteGranularity(value ?? null) : (value ?? null);
  return (
    <DS.DateInput
      data-testid={testId}
      value={DS.toReactAriaDateValue(resolvedValue)}
      onChange={v => setValue(DS.toCalendarDateValue(v))}
      granularity={granularity}
      size='inline-edit'
      showIcon={false}
    />
  );
}

/** Click the date: the calendar opens; a day closes it and commits. The value is `'YYYY-MM-DD'`. */
export const DateEditor: Story = () => {
  // The trigger DateInput takes the draft. A render function of InlineEditControl, not a component:
  // the draft comes in with the context. The test id is the DS one (`useTestId('input')`).
  const renderDateEditor = ({ value, setValue }: InlineEditContextValue) => (
    <InlineEditDate>
      <CalendarTrigger>
        <DateInput
          data-testid='date--input'
          value={value as string | null}
          onValueChange={setValue}
          granularity='day'
          size='inline-edit'
          showIcon={false}
        />
      </CalendarTrigger>
      <CalendarContent>
        <CalendarBody>
          <CalendarGrids />
        </CalendarBody>
      </CalendarContent>
    </InlineEditDate>
  );
  const [date, setDate] = useState<string | null>('2026-06-15');
  const handleCommit = (value: unknown) => setDate(value as string | null);
  // DS: DateEditor (from components/InlineEdit/InlineEdit.stories.tsx)
  const [dsDate, setDsDate] = useState<DS.DateValue | null>(new DS.CalendarDate(2026, 6, 15));
  const dateLabel = dsDate
    ? format(new Date(dsDate.year, dsDate.month - 1, dsDate.day), 'd MMM, yyyy')
    : '—';
  return (
    <DS.VStack gap={32} align='start'>
      <div data-testid='lab' className='w-[320px]'>
        <p className={label}>Lab</p>
        <DateFormatProvider order='day-first' hourCycle={24}>
          <Attribute>
            <AttributeLabel>Date</AttributeLabel>
            <AttributeValue>
              <InlineEdit value={date} onValueCommit={handleCommit} data-testid='date'>
                <InlineEditPreview>
                  <InlineEditPreviewValue>{dateLabelOf(date)}</InlineEditPreviewValue>
                  <InlineEditPreviewIcon>
                    <CalendarIcon size='md' />
                  </InlineEditPreviewIcon>
                </InlineEditPreview>
                <InlineEditControl>{renderDateEditor}</InlineEditControl>
              </InlineEdit>
            </AttributeValue>
          </Attribute>
        </DateFormatProvider>
      </div>
      <div data-testid='ds'>
        <p className={label}>DS</p>
        <div className='w-[320px]'>
          <DS.DateFormatProvider order='day-first' hourCycle={24}>
            <DS.Attribute>
              <DS.AttributeLabel>Date</DS.AttributeLabel>
              <DS.AttributeValue>
                <DS.InlineEdit
                  value={dsDate}
                  onValueCommit={v => setDsDate(v as DS.DateValue | null)}
                  data-testid='date'
                >
                  <DS.InlineEditPreview>
                    <DS.InlineEditPreviewValue>{dateLabel}</DS.InlineEditPreviewValue>
                    <DS.InlineEditPreviewIcon>
                      <CalendarIcon size='md' />
                    </DS.InlineEditPreviewIcon>
                  </DS.InlineEditPreview>
                  <DS.InlineEditControl>
                    <DS.InlineEditDate>
                      <DS.CalendarTrigger>
                        <DateInputTrigger granularity='day' />
                      </DS.CalendarTrigger>
                      <DS.CalendarContent>
                        <DS.CalendarBody>
                          <DS.CalendarGrids />
                        </DS.CalendarBody>
                      </DS.CalendarContent>
                    </DS.InlineEditDate>
                  </DS.InlineEditControl>
                </DS.InlineEdit>
              </DS.AttributeValue>
            </DS.Attribute>
          </DS.DateFormatProvider>
        </div>
      </div>
    </DS.VStack>
  );
};

/** Click the time: type or pick from the list; leaving commits. The value is `'HH:mm'`. */
export const TimeEditor: Story = () => {
  const [time, setTime] = useState<string | null>('14:30');
  const handleCommit = (value: unknown) => setTime(value as string | null);
  // DS: TimeEditor (from components/InlineEdit/InlineEdit.stories.tsx)
  const [dsTime, setDsTime] = useState<TimeValue | null>(new DS.Time(14, 30));
  const timeLabel = dsTime
    ? format(new Date(2000, 0, 1, dsTime.hour, dsTime.minute), 'h:mm a')
    : '—';
  return (
    <DS.VStack gap={32} align='start'>
      <div data-testid='lab' className='w-[320px]'>
        <p className={label}>Lab</p>
        <DateFormatProvider order='day-first' hourCycle={12}>
          <Attribute>
            <AttributeLabel>Time</AttributeLabel>
            <AttributeValue>
              <InlineEdit value={time} onValueCommit={handleCommit} data-testid='time'>
                <InlineEditPreview>
                  <InlineEditPreviewValue>{timeLabelOf(time)}</InlineEditPreviewValue>
                  <InlineEditPreviewIcon>
                    <Clock size='md' />
                  </InlineEditPreviewIcon>
                </InlineEditPreview>
                <InlineEditControl>
                  <InlineEditTime />
                </InlineEditControl>
              </InlineEdit>
            </AttributeValue>
          </Attribute>
        </DateFormatProvider>
      </div>
      <div data-testid='ds'>
        <p className={label}>DS</p>
        <div className='w-[320px]'>
          <DS.DateFormatProvider order='day-first' hourCycle={12}>
            <DS.Attribute>
              <DS.AttributeLabel>Time</DS.AttributeLabel>
              <DS.AttributeValue>
                <DS.InlineEdit
                  value={dsTime}
                  onValueCommit={v => setDsTime(v as TimeValue | null)}
                  data-testid='time'
                >
                  <DS.InlineEditPreview>
                    <DS.InlineEditPreviewValue>{timeLabel}</DS.InlineEditPreviewValue>
                    <DS.InlineEditPreviewIcon>
                      <Clock size='md' />
                    </DS.InlineEditPreviewIcon>
                  </DS.InlineEditPreview>
                  <DS.InlineEditControl>
                    <DS.InlineEditTime />
                  </DS.InlineEditControl>
                </DS.InlineEdit>
              </DS.AttributeValue>
            </DS.Attribute>
          </DS.DateFormatProvider>
        </div>
      </div>
    </DS.VStack>
  );
};

/** Date and time in one popover; closing it commits. The value is `'YYYY-MM-DDTHH:mm'`. */
export const DateTimeEditor: Story = () => {
  const renderDateTimeEditor = ({ value, setValue }: InlineEditContextValue) => (
    <InlineEditDateTime>
      <CalendarTrigger>
        <DateInput
          data-testid='datetime--input'
          value={value as string | null}
          onValueChange={setValue}
          granularity='minute'
          size='inline-edit'
          showIcon={false}
        />
      </CalendarTrigger>
      <CalendarContent>
        <CalendarBody>
          <CalendarInputHeader />
          <CalendarGrids />
        </CalendarBody>
      </CalendarContent>
    </InlineEditDateTime>
  );
  const [dateTime, setDateTime] = useState<string | null>('2026-06-15T14:30');
  const handleCommit = (value: unknown) => setDateTime(value as string | null);
  // DS: DateTimeEditor (from components/InlineEdit/InlineEdit.stories.tsx)
  const [dsDateTime, setDsDateTime] = useState<DS.CalendarDateTime | null>(
    new DS.CalendarDateTime(2026, 6, 15, 14, 30),
  );
  const dateTimeLabel = dsDateTime
    ? format(
        new Date(
          dsDateTime.year,
          dsDateTime.month - 1,
          dsDateTime.day,
          dsDateTime.hour,
          dsDateTime.minute,
        ),
        'd MMM, yyyy h:mm a',
      )
    : '—';
  return (
    <DS.VStack gap={32} align='start'>
      <div data-testid='lab' className='w-[320px]'>
        <p className={label}>Lab</p>
        <DateFormatProvider order='day-first' hourCycle={12}>
          <Attribute>
            <AttributeLabel>Date &amp; Time</AttributeLabel>
            <AttributeValue>
              <InlineEdit value={dateTime} onValueCommit={handleCommit} data-testid='datetime'>
                <InlineEditPreview>
                  <InlineEditPreviewValue>
                    {dateTime ? `${dateLabelOf(dateTime)} ${timeLabelOf(dateTime)}` : '—'}
                  </InlineEditPreviewValue>
                  <InlineEditPreviewIcon>
                    <CalendarIcon size='md' />
                  </InlineEditPreviewIcon>
                </InlineEditPreview>
                <InlineEditControl>{renderDateTimeEditor}</InlineEditControl>
              </InlineEdit>
            </AttributeValue>
          </Attribute>
        </DateFormatProvider>
      </div>
      <div data-testid='ds'>
        <p className={label}>DS</p>
        <div className='w-[320px]'>
          <DS.DateFormatProvider order='day-first' hourCycle={12}>
            <DS.Attribute>
              <DS.AttributeLabel>Date &amp; Time</DS.AttributeLabel>
              <DS.AttributeValue>
                <DS.InlineEdit
                  value={dsDateTime}
                  onValueCommit={v => setDsDateTime(v as DS.CalendarDateTime | null)}
                  data-testid='datetime'
                >
                  <DS.InlineEditPreview>
                    <DS.InlineEditPreviewValue>{dateTimeLabel}</DS.InlineEditPreviewValue>
                    <DS.InlineEditPreviewIcon>
                      <CalendarIcon size='md' />
                    </DS.InlineEditPreviewIcon>
                  </DS.InlineEditPreview>
                  <DS.InlineEditControl>
                    <DS.InlineEditDateTime>
                      <DS.CalendarTrigger>
                        <DateInputTrigger granularity='minute' />
                      </DS.CalendarTrigger>
                      <DS.CalendarContent>
                        <DS.CalendarBody>
                          <DS.CalendarInputHeader />
                          <DS.CalendarGrids />
                        </DS.CalendarBody>
                      </DS.CalendarContent>
                    </DS.InlineEditDateTime>
                  </DS.InlineEditControl>
                </DS.InlineEdit>
              </DS.AttributeValue>
            </DS.Attribute>
          </DS.DateFormatProvider>
        </div>
      </div>
    </DS.VStack>
  );
};

const save = (value: unknown) =>
  new Promise<void>((resolve, reject) => {
    setTimeout(() => {
      if ((value as string).trim().length === 0) reject(new Error('Name is required.'));
      else resolve();
    }, 1200);
  });

/** Commit a name: a spinner, then a check. Commit an empty name: the error, still editing. */
export const Async: Story = () => {
  const [value, setValue] = useState('Checkout API');
  const handleCommit = (next: unknown) => save(next).then(() => setValue(next as string));
  // DS: Async (from components/InlineEdit/InlineEdit.stories.tsx)
  const [dsValue, setDsValue] = useState('Checkout API');
  const dsSave = (v: unknown) =>
    new Promise<void>((resolve, reject) => {
      setTimeout(() => {
        if ((v as string).trim().length === 0) reject(new Error('Name is required.'));
        else {
          setDsValue(v as string);
          resolve();
        }
      }, 1200);
    });
  return (
    <DS.VStack gap={32} align='start'>
      <div data-testid='lab' className='w-[320px]'>
        <p className={label}>Lab</p>
        <Attribute>
          <AttributeLabel>Name</AttributeLabel>
          <AttributeValue>
            <InlineEdit value={value} onValueCommit={handleCommit} data-testid='attr'>
              <InlineEditPreview>{value}</InlineEditPreview>
              <InlineEditControl>
                <InlineEditInput />
              </InlineEditControl>
              <InlineEditError />
            </InlineEdit>
          </AttributeValue>
        </Attribute>
      </div>
      <div data-testid='ds'>
        <p className={label}>DS</p>
        <div className='w-[320px]'>
          <DS.Attribute>
            <DS.AttributeLabel>Name</DS.AttributeLabel>
            <DS.AttributeValue>
              <DS.InlineEdit value={dsValue} onValueCommit={dsSave} data-testid='attr'>
                <DS.InlineEditPreview>{dsValue}</DS.InlineEditPreview>
                <DS.InlineEditControl>
                  <DS.InlineEditInput />
                </DS.InlineEditControl>
                <DS.InlineEditError />
              </DS.InlineEdit>
            </DS.AttributeValue>
          </DS.Attribute>
        </div>
      </div>
    </DS.VStack>
  );
};

/** Neither value starts editing: read-only shows no affordance, disabled says it can't. */
export const NonEditable: Story = () => (
  <DS.VStack gap={32} align='start'>
    <div data-testid='lab' className='flex w-[320px] flex-col gap-8'>
      <p className={label}>Lab</p>
      <Attribute>
        <AttributeLabel>Read only</AttributeLabel>
        <AttributeValue>
          <InlineEdit defaultValue='Locked value' readOnly data-testid='readonly'>
            <InlineEditPreview>Locked value</InlineEditPreview>
            <InlineEditControl>
              <InlineEditInput />
            </InlineEditControl>
          </InlineEdit>
        </AttributeValue>
      </Attribute>
      <Attribute>
        <AttributeLabel>Disabled</AttributeLabel>
        <AttributeValue>
          <InlineEdit defaultValue='Disabled value' disabled data-testid='disabled'>
            <InlineEditPreview>Disabled value</InlineEditPreview>
            <InlineEditControl>
              <InlineEditInput />
            </InlineEditControl>
          </InlineEdit>
        </AttributeValue>
      </Attribute>
    </div>
    {/* DS: NonEditable (from components/InlineEdit/InlineEdit.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <div className='flex w-[320px] flex-col gap-8'>
        <DS.Attribute>
          <DS.AttributeLabel>Read only</DS.AttributeLabel>
          <DS.AttributeValue>
            <DS.InlineEdit defaultValue='Locked value' readOnly data-testid='readonly'>
              <DS.InlineEditPreview>Locked value</DS.InlineEditPreview>
              <DS.InlineEditControl>
                <DS.InlineEditInput />
              </DS.InlineEditControl>
            </DS.InlineEdit>
          </DS.AttributeValue>
        </DS.Attribute>
        <DS.Attribute>
          <DS.AttributeLabel>Disabled</DS.AttributeLabel>
          <DS.AttributeValue>
            <DS.InlineEdit defaultValue='Disabled value' disabled data-testid='disabled'>
              <DS.InlineEditPreview>Disabled value</DS.InlineEditPreview>
              <DS.InlineEditControl>
                <DS.InlineEditInput />
              </DS.InlineEditControl>
            </DS.InlineEdit>
          </DS.AttributeValue>
        </DS.Attribute>
      </div>
    </div>
  </DS.VStack>
);

/**
 * Change the email and press Enter: a dialog asks first. Cancel keeps editing with your text,
 * Change commits. An unchanged email commits without asking.
 */
export const ConfirmCommit: Story = () => {
  const [email, setEmail] = useState('dev@wallarm.com');
  const [role, setRole] = useState<string[]>(['editor']);
  const [pending, setPending] = useState<string | null>(null);
  const resolverRef = useRef<((ok: boolean) => void) | null>(null);
  const confirmChange = (message: string) =>
    new Promise<boolean>(resolve => {
      resolverRef.current = resolve;
      setPending(message);
    });
  const settle = (ok: boolean) => {
    resolverRef.current?.(ok);
    resolverRef.current = null;
    setPending(null);
  };
  const handleBefore = (next: unknown, prev: unknown) =>
    next === prev || confirmChange(`Change email to ${next as string}?`);
  const handleCommit = (value: unknown) => setEmail(value as string);
  // The guard runs on every close of the list, a no-op one too.
  const handleBeforeRole = (next: unknown, prev: unknown) => {
    const nextRole = (next as string[]).join();
    if (nextRole === (prev as string[]).join()) return true;
    return confirmChange(`Change role to ${roleLabelOf((next as string[])[0] ?? '')}?`);
  };
  const handleRoleCommit = (value: unknown) => setRole(value as string[]);
  const handleOpenChange = (open: boolean) => {
    if (!open) settle(false);
  };
  const handleDecline = () => settle(false);
  const handleAccept = () => settle(true);
  return (
    <div data-testid='lab' className='flex w-[320px] flex-col gap-8'>
      <Attribute>
        <AttributeLabel>Email</AttributeLabel>
        <AttributeValue>
          <InlineEdit
            value={email}
            onBeforeValueCommit={handleBefore}
            onValueCommit={handleCommit}
            data-testid='confirm-email'
          >
            <InlineEditPreview>{email}</InlineEditPreview>
            <InlineEditControl>
              <InlineEditInput type='email' aria-label='Email' />
            </InlineEditControl>
          </InlineEdit>
        </AttributeValue>
      </Attribute>
      <Attribute>
        <AttributeLabel>Role</AttributeLabel>
        <AttributeValue>
          <InlineEdit
            value={role}
            onBeforeValueCommit={handleBeforeRole}
            onValueCommit={handleRoleCommit}
            data-testid='confirm-role'
          >
            <InlineEditPreview>
              <InlineEditPreviewValue>{roleLabelOf(role[0] ?? '')}</InlineEditPreviewValue>
              <InlineEditPreviewIcon>
                <ChevronDown size='md' />
              </InlineEditPreviewIcon>
            </InlineEditPreview>
            <InlineEditControl>
              <InlineEditSelect items={roleItems}>
                <SelectButton data-testid='confirm-role--input' size='inline-edit' />
                <SelectPositioner>
                  <SelectContent>
                    {roleItems.map(item => (
                      <SelectOption key={item.value} item={item}>
                        <SelectOptionText>{item.label}</SelectOptionText>
                        <SelectOptionIndicator />
                      </SelectOption>
                    ))}
                  </SelectContent>
                </SelectPositioner>
              </InlineEditSelect>
            </InlineEditControl>
          </InlineEdit>
        </AttributeValue>
      </Attribute>
      <Dialog open={pending !== null} onOpenChange={handleOpenChange} data-testid='confirm-dialog'>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Confirm change</DialogTitle>
          </DialogHeader>
          <DialogBody>
            <Text>{pending}</Text>
          </DialogBody>
          <DialogFooter>
            <DialogFooterControls>
              <Button
                variant='ghost'
                color='neutral'
                size='large'
                onClick={handleDecline}
                data-testid='confirm-decline'
              >
                Cancel
              </Button>
              <Button
                variant='primary'
                color='brand'
                size='large'
                onClick={handleAccept}
                data-testid='confirm-accept'
              >
                Change
              </Button>
            </DialogFooterControls>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};
