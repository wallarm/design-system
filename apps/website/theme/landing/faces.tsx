// Landing prototype: the sheets that ride the marquee. Each one is a live DS component.
import { type ReactNode, useEffect } from 'react';
import { CalendarDate } from '@internationalized/date';
import { Button } from '@wallarm-org/design-system/Button';
import { Calendar, CalendarBody, CalendarGrids } from '@wallarm-org/design-system/Calendar';
import {
  CodeSnippetAdapterProvider,
  CodeSnippetCode,
  CodeSnippetContent,
  CodeSnippetLineNumbers,
  CodeSnippetRoot,
  loadPrismAdapter,
} from '@wallarm-org/design-system/CodeSnippet';
import { Field, FieldDescription, FieldLabel } from '@wallarm-org/design-system/Field';
import { Input } from '@wallarm-org/design-system/Input';
import {
  Chart,
  ChartHeader,
  ChartTitle,
  Funnel,
  FunnelStep,
  MetricDelta,
} from '@wallarm-org/design-system/SimpleCharts';
import { Switch, SwitchControl, SwitchLabel } from '@wallarm-org/design-system/Switch';
import { Textarea } from '@wallarm-org/design-system/Textarea';
import {
  Timeline,
  TimelineConnector,
  TimelineContent,
  TimelineDescription,
  TimelineIndicator,
  TimelineItem,
  TimelineSeparator,
  TimelineTitle,
} from '@wallarm-org/design-system/Timeline';
import { type StoryLoader, useStory } from '../components/useStory';

interface StoryFaceProps {
  load: StoryLoader;
  name: string;
  onReady: () => void;
  /** Shrinks a story that is drawn wider than a sheet should be (1 = as is). */
  zoom?: number;
  /** Fixed width in px for stories that would otherwise stretch or shrink to their content. */
  width?: number;
}

function StoryFace({ load, name, onReady, zoom, width }: StoryFaceProps) {
  const { Story, error } = useStory(load, name);
  const settled = Story !== null || error !== null;
  useEffect(() => {
    if (settled) onReady();
  }, [settled, onReady]);
  if (!Story) return null;
  return zoom || width ? (
    <div style={{ zoom, width }}>
      <Story />
    </div>
  ) : (
    <Story />
  );
}

function Ready({ onReady, children }: { onReady: () => void; children: ReactNode }) {
  useEffect(() => {
    onReady();
  }, [onReady]);
  return <>{children}</>;
}

function CreateForm() {
  return (
    <div className='flex w-[380px] flex-col gap-16'>
      <div className='flex flex-col gap-4'>
        <span className='text-lg font-semibold text-text-primary'>Create rule</span>
        <span className='text-sm text-text-secondary'>Block or limit requests that match.</span>
      </div>
      <Field>
        <FieldLabel>Name</FieldLabel>
        <Input defaultValue='Rate limit /api/login' />
      </Field>
      <Field>
        <FieldLabel>Description</FieldLabel>
        <Textarea defaultValue='5 requests per minute per IP, then block for an hour.' />
        <FieldDescription>Shown in the rule list and the audit log.</FieldDescription>
      </Field>
      <Switch defaultChecked>
        <SwitchControl />
        <SwitchLabel>Enable right away</SwitchLabel>
      </Switch>
      <div className='flex justify-end gap-8'>
        <Button variant='secondary' color='neutral'>
          Cancel
        </Button>
        <Button>Create rule</Button>
      </div>
    </div>
  );
}

const RANGE = [new CalendarDate(2026, 12, 8), new CalendarDate(2026, 12, 19)];

function RangeCalendar() {
  return (
    <Calendar type='range' open closeOnSelect={false} defaultValue={RANGE}>
      <CalendarBody>
        <CalendarGrids />
      </CalendarBody>
    </Calendar>
  );
}

const JUDGE = `type Verdict = 'allow' | 'block' | 'roast';

// Decides the fate of every request.
export function judge(req: ApiRequest): Verdict {
  if (req.body.includes("' OR 1=1 --")) {
    return 'roast'; // nice try, Bobby Tables
  }
  if (req.promptsPerSecond > 9000) {
    return 'block'; // the agent is fine, it says
  }
  return 'allow';
}`;

function JudgeCode() {
  return (
    <div className='w-[540px]'>
      <CodeSnippetAdapterProvider adapter={loadPrismAdapter}>
        <CodeSnippetRoot
          code={JUDGE}
          language='typescript'
          lines={{ 5: { color: 'danger' }, 6: { color: 'danger' } }}
        >
          <CodeSnippetContent>
            <CodeSnippetLineNumbers />
            <CodeSnippetCode />
          </CodeSnippetContent>
        </CodeSnippetRoot>
      </CodeSnippetAdapterProvider>
    </div>
  );
}

const FUNNEL = [
  { name: 'API requests', value: 4_820_000, caption: 'Everything that hit the edge' },
  { name: 'Suspicious', value: 1_240_000, caption: 'Tripped at least one detector' },
  { name: 'Attacks', value: 610_000, caption: 'Confirmed malicious' },
  { name: 'Blocked', value: 588_000, caption: 'Stopped before the origin' },
  { name: 'Incidents', value: 42, caption: 'Reached a vulnerable API' },
];

function AttackFunnel() {
  return (
    <Chart className='w-[640px]'>
      <ChartHeader>
        <ChartTitle>From request to incident, last 30 days</ChartTitle>
      </ChartHeader>
      <Funnel>
        {FUNNEL.map((d, i) => (
          <FunnelStep
            key={d.name}
            name={d.name}
            value={d.value}
            caption={d.caption}
            delta={
              i === FUNNEL.length - 1 ? (
                <MetricDelta value={12} sentiment='positive' trend='down' />
              ) : undefined
            }
          />
        ))}
      </Funnel>
    </Chart>
  );
}

const INCIDENT = [
  ['Credential stuffing detected', '14:02 · 3,400 logins on /api/v1/auth/login from 212 IPs.'],
  ['Rate limit triggered', '14:03 · Five attempts per minute per IP, then a one-hour block.'],
  ['Wally proposed a rule', '14:05 · Block the source ASN on every application.'],
  ['Approved and deployed', '14:09 · Attack traffic dropped to zero within a minute.'],
] as const;

function IncidentTimeline() {
  return (
    <div className='w-[400px]'>
      <Timeline>
        {INCIDENT.map(([title, description], i) => (
          <TimelineItem key={title}>
            <TimelineConnector>
              <TimelineIndicator>{i + 1}</TimelineIndicator>
              {i < INCIDENT.length - 1 && <TimelineSeparator />}
            </TimelineConnector>
            <TimelineContent>
              <TimelineTitle>{title}</TimelineTitle>
              <TimelineDescription>{description}</TimelineDescription>
            </TimelineContent>
          </TimelineItem>
        ))}
      </Timeline>
    </div>
  );
}

export interface Face {
  key: string;
  /** Bare: the component already draws its own card, so the sheet adds no padding. */
  bare?: boolean;
  /** Written on the back of the sheet. */
  title: string;
  note: string;
  when: string[];
  render: (onReady: () => void) => ReactNode;
}

interface StoryOptions {
  bare?: boolean;
  zoom?: number;
  width?: number;
}

const story = (
  key: string,
  title: string,
  note: string,
  when: string[],
  load: StoryLoader,
  name: string,
  { bare = false, zoom, width }: StoryOptions = {},
): Face => ({
  key,
  bare,
  title,
  note,
  when,
  render: onReady => (
    <StoryFace load={load} name={name} onReady={onReady} zoom={zoom} width={width} />
  ),
});

const local = (
  key: string,
  title: string,
  note: string,
  when: string[],
  node: ReactNode,
  bare = false,
): Face => ({
  key,
  bare,
  title,
  note,
  when,
  render: onReady => <Ready onReady={onReady}>{node}</Ready>,
});

export const FACES: Face[] = [
  story(
    'area',
    'AreaChart',
    'Volume over time. Stack it when the total matters more than any one line.',
    [
      'Traffic, attacks or errors across a period',
      'Two or three series that add up to a whole',
      'Not for exact values: use a Table',
    ],
    () =>
      import(
        '../../../../packages/design-system/src/components/SimpleCharts/AreaChart/AreaChart.stories'
      ),
    'Default',
    { bare: true },
  ),
  local(
    'code',
    'CodeSnippet',
    'Code to read and copy, never to edit. Paint a line when it deserves a look.',
    [
      'Requests, responses, configs, payloads',
      'Point at the exact line that tripped a rule',
      'Editing? That is CodeEditor',
    ],
    <JudgeCode />,
  ),
  story(
    'metric',
    'Metric',
    'One number, one change, one tiny trend. If it needs a legend, it is not a metric.',
    ['The headline number of a dashboard card', 'A change worth a glance, not a study'],
    () =>
      import(
        '../../../../packages/design-system/src/components/SimpleCharts/Metric/Metric.stories'
      ),
    'Sparkline',
    { bare: true },
  ),
  local(
    'timeline',
    'Timeline',
    'What happened, in the order it happened.',
    ['The story of an incident or an attack', 'Audit trails and activity feeds'],
    <IncidentTimeline />,
  ),
  local(
    'calendar',
    'Calendar',
    'Pick a day or a range. Two months side by side, so a range never needs a scroll.',
    [
      'Any "show me the last N days" filter',
      'Ranges that cross a month boundary',
      'A single known date types faster in DateInput',
    ],
    <RangeCalendar />,
  ),
  local(
    'funnel',
    'Funnel',
    'A flow that narrows step by step. Read it left to right, worry at the right.',
    [
      'Stages that follow one another',
      'Finding where the drop-off happens',
      'Independent categories belong in a BarList',
    ],
    <AttackFunnel />,
    true,
  ),
  story(
    'thought',
    'ChainOfThought',
    'The agent shows its work, one step at a time.',
    ['Long agent runs you want to trust', 'Tool calls and findings, as they happen'],
    () =>
      import(
        '../../../../packages/design-system/src/components/ChainOfThought/ChainOfThought.stories'
      ),
    'Nested',
    { width: 460 },
  ),
  story(
    'barlist',
    'BarList',
    'Ranked rows with a bar behind each. The honest answer to "top five what?"',
    ['Top endpoints, hosts, attack types', 'Comparing a handful of named things'],
    () =>
      import(
        '../../../../packages/design-system/src/components/SimpleCharts/BarList/BarList.stories'
      ),
    'Default',
    { bare: true },
  ),
  local(
    'form',
    'Field + Input',
    'A label, a control, a hint. Stack a few and you have a form.',
    [
      'Create and edit flows',
      'Every input that needs a name and a hint',
      'One label per control, always',
    ],
    <CreateForm />,
  ),
  story(
    'approval',
    'ApprovalCard',
    'The agent asks before it acts. You get the last word.',
    ['Anything an agent should not do alone', 'Config changes, blocks, deletions'],
    () =>
      import('../../../../packages/design-system/src/components/ApprovalCard/ApprovalCard.stories'),
    'Pending',
  ),
  story(
    'line',
    'LineChart',
    'How a number moves over time. A few lines at most, each with a name.',
    ['Latency, requests, error rate', 'Spotting the moment something changed'],
    () =>
      import(
        '../../../../packages/design-system/src/components/SimpleCharts/LineChart/LineChart.stories'
      ),
    'DefaultMulti',
    { bare: true },
  ),
  story(
    'stack',
    'HorizontalBarStack',
    'One total split into named parts, on a single line.',
    ['Severity or status breakdown of one number', 'When a pie would be too much chart'],
    () =>
      import(
        '../../../../packages/design-system/src/components/SimpleCharts/HorizontalBarStack/HorizontalBarStack.stories'
      ),
    'Default',
    { bare: true },
  ),
  story(
    'empty',
    'EmptyState',
    'Nothing here yet, said kindly, with a way forward.',
    [
      'First run, before any data exists',
      'Filters that matched nothing',
      'No results never gets a "create" button',
    ],
    () => import('../../../../packages/design-system/src/components/EmptyState/EmptyState.stories'),
    'CollectionEmpty',
    { width: 480 },
  ),
  story(
    'pie',
    'PieChart',
    'Parts of a whole. Past five slices, reach for a BarList.',
    ['Shares that add up to 100%', 'Two to five slices, no more'],
    () =>
      import(
        '../../../../packages/design-system/src/components/SimpleCharts/PieChart/PieChart.stories'
      ),
    'Default',
    { bare: true },
  ),
  story(
    'bar',
    'BarChart',
    'Named rows, each split into parts. Long labels welcome.',
    ['Attack types by severity', 'Categories with names too long for columns'],
    () =>
      import(
        '../../../../packages/design-system/src/components/SimpleCharts/BarChart/BarChart.stories'
      ),
    'Default',
    { bare: true },
  ),
  story(
    'linemetric',
    'LineChart + Metric',
    'The headline number on top, the story of how it got there below.',
    ['Dashboard cards that need both', 'One KPI and its trend'],
    () =>
      import(
        '../../../../packages/design-system/src/components/SimpleCharts/LineChart/LineChart.stories'
      ),
    'WithMetric',
    { bare: true },
  ),
  story(
    'assistant',
    'AssistantMessage',
    'What the assistant says back, with room for reasoning and actions.',
    ['Chat answers from Wally or an agent', 'Prose, code and follow-up actions together'],
    () =>
      import(
        '../../../../packages/design-system/src/components/AssistantMessage/AssistantMessage.stories'
      ),
    'AnswerProse',
    { width: 480 },
  ),
  story(
    'column',
    'ColumnChart',
    'Counts per period, side by side. Time goes left to right, as it should.',
    ['Findings or events per day', 'Comparing periods at a glance'],
    () =>
      import(
        '../../../../packages/design-system/src/components/SimpleCharts/ColumnChart/ColumnChart.stories'
      ),
    'Default',
    { bare: true, zoom: 0.72 },
  ),
  story(
    'password',
    'PasswordComplexity',
    'Tells you what the password still lacks, as you type.',
    ['Sign-up and password change', 'Rules the user can tick off one by one'],
    () =>
      import(
        '../../../../packages/design-system/src/components/PasswordComplexity/PasswordComplexity.stories'
      ),
    'PartiallyMet',
    { width: 340 },
  ),
];
