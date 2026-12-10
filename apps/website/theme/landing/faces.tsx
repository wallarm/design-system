// Landing prototype: the sheets that ride the marquee. Each one is a live DS component.
import { type ReactNode, useEffect } from 'react';
import { CalendarDate } from '@internationalized/date';
import { AgentAvatar } from '@wallarm-org/design-system/AgentAvatar';
import { AgentGlyph } from '@wallarm-org/design-system/AgentGlyph';
import {
  ApprovalCard,
  ApprovalCardActions,
  ApprovalCardContent,
} from '@wallarm-org/design-system/ApprovalCard';
import {
  AssistantMessage,
  AssistantMessageContent,
} from '@wallarm-org/design-system/AssistantMessage';
import {
  AgentItem,
  Avatar,
  AvatarContent,
  AvatarFallback,
  AvatarName,
} from '@wallarm-org/design-system/Avatar';
import { Badge } from '@wallarm-org/design-system/Badge';
import { Button } from '@wallarm-org/design-system/Button';
import {
  Calendar,
  CalendarApplyButton,
  CalendarBody,
  CalendarFooter,
  CalendarFooterControls,
  CalendarGrids,
  CalendarKeyboardHints,
  CalendarPresets,
  CalendarResetButton,
  DEFAULT_RANGE_PRESETS,
} from '@wallarm-org/design-system/Calendar';
import { ChainOfThought, ChainOfThoughtStep } from '@wallarm-org/design-system/ChainOfThought';
import {
  CodeSnippetAdapterProvider,
  CodeSnippetCode,
  CodeSnippetContent,
  CodeSnippetLineNumbers,
  CodeSnippetRoot,
  InlineCodeSnippet,
  loadPrismAdapter,
} from '@wallarm-org/design-system/CodeSnippet';
import { Field, FieldDescription, FieldLabel } from '@wallarm-org/design-system/Field';
import { Input } from '@wallarm-org/design-system/Input';
import { Brain } from '@wallarm-org/design-system/icons/Brain';
import { ChevronDown } from '@wallarm-org/design-system/icons/ChevronDown';
import { FilePlus } from '@wallarm-org/design-system/icons/FilePlus';
import { ListChecks } from '@wallarm-org/design-system/icons/ListChecks';
import { Search } from '@wallarm-org/design-system/icons/Search';
import { Wrench } from '@wallarm-org/design-system/icons/Wrench';
import { Logo } from '@wallarm-org/design-system/Logo';
import { PasswordComplexity } from '@wallarm-org/design-system/PasswordComplexity';
import { PasswordInput } from '@wallarm-org/design-system/PasswordInput';
import {
  Radio,
  RadioDescription,
  RadioGroup,
  RadioIndicator,
  RadioLabel,
} from '@wallarm-org/design-system/Radio';
import {
  SegmentedControl,
  SegmentedControlItem,
} from '@wallarm-org/design-system/SegmentedControl';
import {
  Chart,
  ChartHeader,
  ChartTitle,
  Funnel,
  FunnelStep,
  LineChartHoverPopover,
  LineChartHoverPopoverRow,
  LineChartHoverPopoverTimestamp,
  Metric,
  MetricCaption,
  MetricDelta,
  MetricHeader,
  MetricSparkline,
  type MetricSparklinePoint,
  MetricValue,
} from '@wallarm-org/design-system/SimpleCharts';
import {
  Slider,
  SliderControl,
  SliderInput,
  SliderMarks,
  SliderThumb,
} from '@wallarm-org/design-system/Slider';
import { SplitButton } from '@wallarm-org/design-system/SplitButton';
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
import { CAST } from '../../../../packages/design-system/src/lib/agent-characters/data.gen';
import { type StoryLoader, useStory } from '../components/useStory';
import { LogoFlicker } from './LogoFlicker';

interface StoryFaceProps {
  load: StoryLoader;
  name: string;
  onReady: () => void;
  /** Shrinks a story that is drawn wider than a sheet should be (1 = as is). */
  zoom?: number;
  /** Fixed width in px for stories that would otherwise stretch or shrink to their content. */
  width?: number;
  /** Drawn over the story, in the story's own pixels: a hover caught in place. */
  overlay?: ReactNode;
}

function StoryFace({ load, name, onReady, zoom, width, overlay }: StoryFaceProps) {
  const { Story, error } = useStory(load, name);
  const settled = Story !== null || error !== null;
  useEffect(() => {
    if (settled) onReady();
  }, [settled, onReady]);
  if (!Story) return null;
  return zoom || width || overlay ? (
    <div className='relative' style={{ zoom, width }}>
      <Story />
      {overlay}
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
        <span className='text-lg font-medium text-text-primary'>Create rule</span>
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

const MODES = [
  ['monitoring', 'Monitoring', 'Record attacks, block nothing. A safe place to start.'],
  ['safe', 'Safe blocking', 'Block only sources already on the denylist.'],
  ['block', 'Blocking', 'Block every request recognized as an attack.'],
] as const;

function ModeForm() {
  return (
    <div className='flex w-[380px] flex-col gap-16'>
      <div className='flex flex-col gap-4'>
        <span className='text-lg font-medium text-text-primary'>Filtration mode</span>
        <span className='text-sm text-text-secondary'>
          What happens to a request that looks hostile.
        </span>
      </div>
      <RadioGroup variant='card' name='mode' defaultValue='safe'>
        {MODES.map(([value, label, description]) => (
          <Radio key={value} value={value}>
            <RadioIndicator />
            <RadioLabel>{label}</RadioLabel>
            <RadioDescription>{description}</RadioDescription>
          </Radio>
        ))}
      </RadioGroup>
    </div>
  );
}

function TuneForm() {
  return (
    <div className='flex w-[400px] flex-col gap-24'>
      <div className='flex items-center justify-between gap-16'>
        <span className='text-lg font-medium text-text-primary'>Detection</span>
        <SegmentedControl defaultValue='api'>
          <SegmentedControlItem value='api'>API</SegmentedControlItem>
          <SegmentedControlItem value='web'>Web</SegmentedControlItem>
          <SegmentedControlItem value='ai'>AI agents</SegmentedControlItem>
        </SegmentedControl>
      </div>
      <Field>
        <FieldLabel>Sensitivity</FieldLabel>
        <Slider min={0} max={100} step={50} defaultValue={[50]}>
          <SliderControl>
            <SliderThumb aria-label='Sensitivity' />
            <SliderMarks
              marks={[
                { value: 0, label: 'Low' },
                { value: 50, label: 'Medium' },
                { value: 100, label: 'High' },
              ]}
            />
          </SliderControl>
        </Slider>
      </Field>
      <Field>
        <FieldLabel>Response time to flag, ms</FieldLabel>
        <Slider min={0} max={1000} step={10} defaultValue={[200, 800]}>
          <SliderInput index={0} />
          <SliderControl>
            <SliderThumb index={0} aria-label='From' />
            <SliderThumb index={1} aria-label='To' />
          </SliderControl>
          <SliderInput index={1} />
        </Slider>
      </Field>
    </div>
  );
}

type AgentId = (typeof CAST)[number]['id'];

const RANGE = [new CalendarDate(2026, 12, 8), new CalendarDate(2026, 12, 19)];

function RangeCalendar() {
  return (
    <Calendar type='range' open closeOnSelect={false} defaultValue={RANGE}>
      <div className='flex'>
        <CalendarPresets presets={DEFAULT_RANGE_PRESETS} />
        <CalendarBody>
          <CalendarGrids />
          <CalendarFooter>
            <CalendarKeyboardHints />
            <CalendarFooterControls>
              <CalendarResetButton />
              <CalendarApplyButton />
            </CalendarFooterControls>
          </CalendarFooter>
        </CalendarBody>
      </div>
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

type Actor = { agent: AgentId } | { person: string };

const INCIDENT: {
  title: string;
  time: string;
  badge: [label: string, color: 'red' | 'amber' | 'blue' | 'green'];
  text: string;
  verb: string;
  actor: Actor;
}[] = [
  {
    title: 'Credential stuffing detected',
    time: '14:02',
    badge: ['Attack', 'red'],
    text: '3,400 logins on /api/v1/auth/login from 212 IPs in ten minutes.',
    verb: 'Spotted by',
    actor: { agent: 'radar' },
  },
  {
    title: 'Rate limit triggered',
    time: '14:03',
    badge: ['Mitigated', 'amber'],
    text: 'Five attempts per minute per IP, then a one-hour block.',
    verb: 'Applied by',
    actor: { agent: 'wally' },
  },
  {
    title: 'Rule proposed',
    time: '14:05',
    badge: ['Needs review', 'blue'],
    text: 'Block the source ASN on every application.',
    verb: 'Proposed by',
    actor: { agent: 'trim' },
  },
  {
    title: 'Approved and deployed',
    time: '14:09',
    badge: ['Resolved', 'green'],
    text: 'Attack traffic dropped to zero within a minute.',
    verb: 'Approved by',
    actor: { person: 'Artem Miskevich' },
  },
];

function IncidentTimeline() {
  return (
    <div className='flex w-[440px] flex-col gap-16'>
      <div className='flex items-baseline justify-between'>
        <span className='text-lg font-medium text-text-primary'>Incident history</span>
        <span className='font-mono text-xs text-text-secondary'>INC-2041 · 3 Dec</span>
      </div>
      <Timeline>
        {INCIDENT.map(({ title, time, badge, text, verb, actor }, i) => (
          <TimelineItem key={title}>
            <TimelineConnector>
              <TimelineIndicator>{i + 1}</TimelineIndicator>
              {i < INCIDENT.length - 1 && <TimelineSeparator />}
            </TimelineConnector>
            <TimelineContent>
              <div className='flex items-center gap-8'>
                <TimelineTitle>{title}</TimelineTitle>
                <Badge type='secondary' color={badge[1]}>
                  {badge[0]}
                </Badge>
                <span className='ml-auto font-mono text-xs text-text-secondary'>{time}</span>
              </div>
              <TimelineDescription>{text}</TimelineDescription>
              <div className='flex items-center gap-4'>
                <TimelineDescription>{verb}</TimelineDescription>
                {'agent' in actor ? (
                  <AgentItem agent={actor.agent}>
                    <AvatarContent>
                      <AvatarName>
                        {CAST.find(preset => preset.id === actor.agent)?.name}
                      </AvatarName>
                    </AvatarContent>
                  </AgentItem>
                ) : (
                  <Avatar size='sm'>
                    <AvatarFallback name={actor.person} />
                    <AvatarContent>
                      <AvatarName>{actor.person}</AvatarName>
                    </AvatarContent>
                  </Avatar>
                )}
              </div>
            </TimelineContent>
          </TimelineItem>
        ))}
      </Timeline>
    </div>
  );
}

/** A run opened two levels deep: the reasoning as prose, a sub-agent, and a tool call's result. */
function ThoughtChain() {
  return (
    <div className='w-[480px]'>
      <ChainOfThought>
        <ChainOfThoughtStep icon={<Brain />} label='Thought for 12s' defaultOpen>
          <p>
            The user wants to know why requests to{' '}
            <InlineCodeSnippet
              code='/api/login'
              copyable={false}
              size='sm'
              className='text-text-secondary'
            />{' '}
            were blocked.
          </p>
          <ul>
            <li>Check recent attacks on that path.</li>
            <li>Compare them with the active rules.</li>
          </ul>
          <p>Then suggest the narrowest rule change.</p>
        </ChainOfThoughtStep>
        <ChainOfThoughtStep
          icon={<AgentGlyph agent='radar' size={16} />}
          label='Ran Radar, Anomaly Investigation Agent'
          metric='48s'
          defaultOpen
        >
          <ChainOfThought>
            <ChainOfThoughtStep
              icon={<Search />}
              label='Searched for anomalous requests'
              metric='3,412'
            />
            <ChainOfThoughtStep
              icon={<Wrench />}
              label='Called get_attacks'
              metric='42'
              defaultOpen
            >
              <p>
                42 attacks over the last 24 hours, 39 of them credential stuffing from one ASN. The
                peak was at 14:02, well above the usual level for this endpoint.
              </p>
            </ChainOfThoughtStep>
            <ChainOfThoughtStep icon={<ListChecks />} label='Made a plan' metric='3 steps' />
          </ChainOfThought>
        </ChainOfThoughtStep>
        <ChainOfThoughtStep icon={<FilePlus />} label='Created a rule draft' metric='1 rule' />
      </ChainOfThought>
    </div>
  );
}

/** The agent says what it found, then asks before it acts. */
function ApprovalAsk() {
  return (
    <div className='flex w-[440px] flex-col gap-12'>
      <AssistantMessage>
        <AssistantMessageContent>
          <p>
            The credential stuffing comes from one address:{' '}
            <InlineCodeSnippet code='203.0.113.42' size='sm' /> sent 3,400 logins to{' '}
            <InlineCodeSnippet code='/api/v1/auth/login' size='sm' /> in ten minutes.
          </p>
          <p>Nothing else from it looks legitimate. Blocking it stops the attack.</p>
        </AssistantMessageContent>
      </AssistantMessage>
      <ApprovalCard>
        <ApprovalCardContent>
          Add 203.0.113.42 to the denylist on all applications
        </ApprovalCardContent>
        <ApprovalCardActions>
          <SplitButton>
            <Button>Always allow in this session</Button>
            <Button aria-label='More approval options'>
              <ChevronDown />
            </Button>
          </SplitButton>
          <Button variant='secondary' color='neutral'>
            Reject
          </Button>
        </ApprovalCardActions>
      </ApprovalCard>
    </div>
  );
}

function PasswordForm() {
  return (
    <div className='flex w-[360px] flex-col gap-16'>
      <div className='flex flex-col gap-4'>
        <span className='text-lg font-medium text-text-primary'>Set a new password</span>
        <span className='text-sm text-text-secondary'>Two rules left to go.</span>
      </div>
      <Field>
        <FieldLabel>New password</FieldLabel>
        <PasswordInput defaultValue='Wallarmrocks' />
      </Field>
      <Field>
        <FieldLabel>Confirm password</FieldLabel>
        <PasswordInput defaultValue='Wallarmrocks' />
      </Field>
      <PasswordComplexity
        items={[
          { id: 'length', label: 'At least 8 characters', met: true },
          { id: 'uppercase', label: 'Contains an uppercase letter', met: true },
          { id: 'lowercase', label: 'Contains a lowercase letter', met: true },
          { id: 'number', label: 'Contains a number', met: false },
          { id: 'symbol', label: 'Contains a special character', met: false },
        ]}
      />
    </div>
  );
}

interface ChartHoverProps {
  /** Cursor position and plot span, in the story's own pixels. */
  x: number;
  top: number;
  height: number;
  /** Dots on the cursor: distance from the top of the plot, with the series color. */
  /** A column chart highlights the whole step: the width of that band. */
  band?: number;
  dots?: [y: number, color: string][];
  timestamp: string;
  rows: { key: string; label: string; color: string; value: number }[];
}

/**
 * A chart's hover, caught in place over a story: the dashed cursor, the points on it and the
 * popover. The real popover follows the pointer and is portalled to the page, which a turning
 * sheet cannot hold, so this one is laid out by hand from the same parts.
 */
function ChartHover({ x, band, top, height, dots = [], timestamp, rows }: ChartHoverProps) {
  return (
    <div
      aria-hidden='true'
      className='pointer-events-none absolute'
      style={{ left: x, top, height }}
    >
      {band ? (
        <div
          className='absolute inset-y-0 -translate-x-1/2 rounded-4 bg-states-primary-hover'
          style={{ width: band }}
        />
      ) : (
        <div className='absolute inset-y-0 border-l border-dashed border-border-strong-primary' />
      )}
      {dots.map(([y, color]) => (
        <div
          key={y}
          className='absolute size-8 -translate-x-1/2 -translate-y-1/2 rounded-full ring-2 ring-bg-surface-1'
          style={{ top: y, background: color }}
        />
      ))}
      <div className='absolute top-1/2 -translate-y-1/2' style={{ left: (band ?? 0) / 2 + 10 }}>
        <LineChartHoverPopover>
          <LineChartHoverPopoverTimestamp>{timestamp}</LineChartHoverPopoverTimestamp>
          {rows.map(({ key, label, color, value }) => (
            <LineChartHoverPopoverRow key={key} series={{ key, label, color }} value={value} />
          ))}
        </LineChartHoverPopover>
      </div>
    </div>
  );
}

// Blocked requests per day. The hovered day is the peak.
const BLOCKED: MetricSparklinePoint[] = [
  1840, 1910, 1760, 2050, 2240, 2180, 2460, 2910, 2720, 3380, 3120, 3540, 3310, 3620,
].map((value, i) => ({ x: new Date(2026, 10, 18 + i), value }));
const HOVERED = 11;
const BLOCKED_SERIES = { key: 'blocked', label: 'Blocked', color: 'brand' } as const;

/**
 * A metric with its sparkline, caught mid-hover: the ruler, the point and the popover. The real
 * popover follows the pointer and is portalled to the page, which a turning sheet cannot hold,
 * so this one is laid out by hand from the same parts. The point's place mirrors the sparkline's
 * own geometry: a 48px plot, 4px headroom, 8px under the lowest value.
 */
function MetricHover() {
  const values = BLOCKED.map(point => point.value);
  const min = Math.min(...values);
  const span = Math.max(...values) - min;
  const left = (HOVERED / (BLOCKED.length - 1)) * 100;
  const top = 4 + (1 - ((values[HOVERED] ?? min) - min) / span) * 36;
  return (
    <div className='relative w-[440px]'>
      <Chart>
        <ChartHeader>
          <ChartTitle>Blocked requests</ChartTitle>
        </ChartHeader>
        <Metric>
          <MetricHeader>
            <MetricValue>38.9k</MetricValue>
            <MetricDelta value={24} trend='up' sentiment='positive' />
          </MetricHeader>
          <MetricCaption>last 14 days</MetricCaption>
        </Metric>
        <MetricSparkline data={BLOCKED} curve='monotone' label='Blocked' />
      </Chart>
      <div aria-hidden='true' className='pointer-events-none absolute inset-x-0 bottom-0 h-48'>
        <div
          className='absolute inset-y-0 border-l border-dashed border-border-strong-primary'
          style={{ left: `${left}%` }}
        />
        <div
          className='absolute size-8 -translate-x-1/2 -translate-y-1/2 rounded-full bg-bg-fill-brand ring-2 ring-bg-surface-1'
          style={{ left: `${left}%`, top }}
        />
        <div className='absolute bottom-[40px]' style={{ right: `calc(${100 - left}% + 8px)` }}>
          <LineChartHoverPopover>
            <LineChartHoverPopoverTimestamp>29 Nov, 2026</LineChartHoverPopoverTimestamp>
            <LineChartHoverPopoverRow series={BLOCKED_SERIES} value={values[HOVERED]} />
          </LineChartHoverPopover>
        </div>
      </div>
    </div>
  );
}

const GUMDROP =
  'M60 16C72 16 106 82 106 97C106 105 100 108 91 108H29C20 108 14 105 14 97C14 82 48 16 60 16Z';

/**
 * The bare head, before it gets a visor: the character's own outline on its 120-unit grid, with
 * the same three-stop light as the finished character. `AgentAvatar` always draws the visor, so
 * the first two steps of the drawing sheet are drawn here.
 */
function BareHead({ id, stops }: { id: string; stops: [string, string, string] }) {
  return (
    <svg viewBox='-8 -14 136 128' width={120} height={113} aria-hidden='true'>
      <defs>
        <radialGradient id={id} cx='.36' cy='.26' r='.9'>
          <stop offset='0' stopColor={stops[0]} />
          <stop offset='.55' stopColor={stops[1]} />
          <stop offset='1' stopColor={stops[2]} />
        </radialGradient>
      </defs>
      <path d={GUMDROP} fill={`url(#${id})`} />
    </svg>
  );
}

const RADAR_LOOK = { v: 1, shape: 'gumdrop', color: 'cobalt', eyes: 'tall' } as const;

// Radar, put together one decision at a time: the four choices that make any agent's look.
const RADAR_STEPS: { part: string; choice: string; figure: ReactNode }[] = [
  {
    part: 'Shape',
    choice: 'gumdrop',
    figure: <BareHead id='landing-head-stone' stops={['#cbc9c4', '#A9A59D', '#7b7873']} />,
  },
  {
    part: 'Color',
    choice: 'cobalt',
    figure: <BareHead id='landing-head-cobalt' stops={['#8ca1e9', '#3F63DB', '#2e4595']} />,
  },
  {
    part: 'Visor',
    choice: 'tall eyes',
    figure: <AgentAvatar look={{ ...RADAR_LOOK, prop: 'none' }} seed='radar-visor' size={120} />,
  },
  {
    part: 'Prop',
    choice: 'dish',
    figure: <AgentAvatar look={{ ...RADAR_LOOK, prop: 'dish' }} seed='radar-prop' size={120} />,
  },
];

/** An agent as a drawing sheet: four cells on drafting paper, each adding one part of the look. */
function AgentBlueprint() {
  return (
    <div className='landing-blueprint grid w-[440px] grid-cols-2'>
      {RADAR_STEPS.map(({ part, choice, figure }, i) => (
        <div key={part} className='landing-blueprint-cell relative flex flex-col items-center'>
          <span className='self-start font-mono text-xs text-text-secondary'>
            {String(i + 1).padStart(2, '0')} {part}
          </span>
          <div className='py-8'>{figure}</div>
          <span className='self-end font-mono text-xs text-text-primary'>{choice}</span>
        </div>
      ))}
    </div>
  );
}

interface DimProps {
  ext: string;
  line: string;
  x: number;
  y: number;
  end?: boolean;
  children: ReactNode;
}

/** A dimension line with its two extension lines and the size, in the character's grid units. */
function Dim({ ext, line, x, y, end, children }: DimProps) {
  return (
    <g>
      <path className='sk-ext' d={ext} />
      <path className='sk-dim' d={line} />
      <text x={x} y={y} fontSize='11' textAnchor={end ? 'end' : 'middle'}>
        {children}
      </text>
    </g>
  );
}

// Radar taken apart as line drawings, after the "take it apart" sheet of the agent characters
// page: the head on its construction lines, the visor, the eyes and the prop, each with its size.
const RADAR_SKETCH: { part: string; note: string; width: number; drawing: ReactNode }[] = [
  {
    part: 'Head',
    note: 'gumdrop',
    width: 136,
    drawing: (
      <svg viewBox='0 0 244 234' aria-hidden='true'>
        <Dim ext='M44 34V18M234 34V18' line='M44 18H234M44 14V22M234 14V22' x={139} y={12}>
          92
        </Dim>
        <Dim ext='M44 34H28M44 224H28' line='M28 34V224M24 34H32M24 224H32' x={21} y={133} end>
          92
        </Dim>
        <g transform='translate(15.09 0.96) scale(2.07)'>
          <rect className='sk-guide' x='14' y='16' width='92' height='92' />
          <path className='sk-guide' d='M60 10V114' />
          <rect className='sk-guide' x='34' y='70' width='52' height='26' rx='11.96' />
          <rect className='sk-anchor' x='58.6' y='14.6' width='2.8' height='2.8' />
          <rect className='sk-anchor' x='12.6' y='60.6' width='2.8' height='2.8' />
          <rect className='sk-anchor' x='104.6' y='60.6' width='2.8' height='2.8' />
          <rect className='sk-anchor' x='58.6' y='106.6' width='2.8' height='2.8' />
          <path className='sk-line' d={GUMDROP} />
        </g>
      </svg>
    ),
  },
  {
    part: 'Visor',
    note: 'dark, recessed',
    width: 168,
    drawing: (
      <svg viewBox='0 0 210 122' aria-hidden='true'>
        <defs>
          <pattern
            id='landing-hatch'
            width='1.6'
            height='1.6'
            patternUnits='userSpaceOnUse'
            patternTransform='rotate(45)'
          >
            <path className='sk-hatch' d='M0 0V1.6' />
          </pattern>
        </defs>
        <Dim ext='M44 34V18M200 34V18' line='M44 18H200M44 14V22M200 14V22' x={122} y={12}>
          52
        </Dim>
        <Dim ext='M44 34H28M44 112H28' line='M28 34V112M24 34H32M24 112H32' x={21} y={77} end>
          26
        </Dim>
        <g transform='translate(-58 -176) scale(3)'>
          <path
            className='sk-fill'
            d='M45.96 70H74.04A11.96 11.96 0 0 1 86 81.96V84.04A11.96 11.96 0 0 1 74.04 96H45.96A11.96 11.96 0 0 1 34 84.04V81.96A11.96 11.96 0 0 1 45.96 70Z'
            fill='url(#landing-hatch)'
          />
        </g>
      </svg>
    ),
  },
  {
    part: 'Eyes',
    note: 'tall, made of light',
    width: 124,
    drawing: (
      <svg viewBox='0 0 135 84' aria-hidden='true'>
        <Dim
          ext='M44 34V18M124.94 34V18'
          line='M44 18H124.94M44 14V22M124.94 14V22'
          x={84.47}
          y={12}
        >
          27
        </Dim>
        <Dim
          ext='M44 34H28M44 73.78H28'
          line='M28 34V73.78M24 34H32M24 73.78H32'
          x={21}
          y={57.89}
          end
        >
          13
        </Dim>
        <g transform='translate(-95.53 -195.11) scale(3)'>
          <path
            className='sk-solid'
            d='M46.51 83C46.51 79.02 47.74 76.37 49.6 76.37C51.46 76.37 52.69 79.02 52.69 83C52.69 86.98 51.46 89.63 49.6 89.63C47.74 89.63 46.51 86.98 46.51 83ZM67.31 83C67.31 79.02 68.54 76.37 70.4 76.37C72.26 76.37 73.49 79.02 73.49 83C73.49 86.98 72.26 89.63 70.4 89.63C68.54 89.63 67.31 86.98 67.31 83Z'
          />
        </g>
      </svg>
    ),
  },
  {
    part: 'Prop',
    note: 'dish antenna',
    width: 112,
    drawing: (
      <svg viewBox='0 0 162 171' aria-hidden='true'>
        <Dim ext='M44 34V18M152 34V18' line='M44 18H152M44 14V22M152 14V22' x={98} y={12}>
          27
        </Dim>
        <Dim
          ext='M44 34H28M44 160.8H28'
          line='M28 34V160.8M24 34H32M24 160.8H32'
          x={21}
          y={101.4}
          end
        >
          32
        </Dim>
        <g transform='translate(-164 75.6) scale(4)'>
          <path
            className='sk-line'
            d='M60.73 19.71L63.73 6.71A1.3 1.3 0 0 1 66.27 7.29L63.27 20.29A1.3 1.3 0 0 1 60.73 19.71Z'
          />
          <path className='sk-line' d='M52 0Q65 15 79 2Z' />
          <path
            className='sk-line'
            d='M64.13 3.76L67.13 -7.24A0.9 0.9 0 0 1 68.87 -6.76L65.87 4.24A0.9 0.9 0 0 1 64.13 3.76ZM65.6 -8A2.4 2.4 0 1 1 70.4 -8A2.4 2.4 0 1 1 65.6 -8Z'
          />
        </g>
      </svg>
    ),
  },
];

/** Radar as a pencil drawing: the same four cells, in line, with sizes. */
function AgentSketch() {
  return (
    <div className='landing-blueprint landing-sketch grid w-[440px] grid-cols-2'>
      {RADAR_SKETCH.map(({ part, note, width, drawing }, i) => (
        <div key={part} className='landing-blueprint-cell relative flex h-[208px] flex-col'>
          <span className='font-mono text-xs text-text-secondary'>
            {String(i + 1).padStart(2, '0')} {part}
          </span>
          <div className='flex flex-1 items-center justify-center'>
            <div style={{ width }}>{drawing}</div>
          </div>
          <span className='self-end font-mono text-xs text-text-primary'>{note}</span>
        </div>
      ))}
    </div>
  );
}

/**
 * Agent characters on a sheet: one on its own, or a few side by side, each with its name under
 * it and nothing else. The character is drawn at its largest size and enlarged a little more, so
 * a sheet of one holds its own next to a chart.
 */
function Agents({ ids, zoom = 1 }: { ids: AgentId[]; zoom?: number }) {
  return (
    <div className='flex items-end gap-32 px-16 py-8'>
      {ids.map(id => (
        <div key={id} className='flex flex-col items-center gap-12'>
          <div style={{ zoom }}>
            <AgentAvatar agent={id} seed={id} size={128} shadow />
          </div>
          <span className='font-pixel text-2xl text-text-primary'>
            {CAST.find(preset => preset.id === id)?.name ?? id}
          </span>
        </div>
      ))}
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
  overlay?: ReactNode;
}

const story = (
  key: string,
  title: string,
  note: string,
  when: string[],
  load: StoryLoader,
  name: string,
  { bare = false, zoom, width, overlay }: StoryOptions = {},
): Face => ({
  key,
  bare,
  title,
  note,
  when,
  render: onReady => (
    <StoryFace
      load={load}
      name={name}
      onReady={onReady}
      zoom={zoom}
      width={width}
      overlay={overlay}
    />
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

/** The opening sheet: the first thing on screen when the site loads. Words, not a component. */
function IntroCard() {
  return (
    <div className='flex w-[520px] flex-col gap-56 p-8'>
      <div className='flex items-center justify-between'>
        <Logo type='full' size='lg' />
        <span className='font-mono text-xs text-text-secondary'>v{import.meta.env.DS_VERSION}</span>
      </div>
      <div className='flex flex-col gap-16'>
        <span className='font-sans-display text-[44px] leading-[48px] font-medium tracking-[-0.03em] text-text-primary'>
          <span className='block whitespace-nowrap'>One system for humans.</span>
          <span className='block whitespace-nowrap text-text-brand'>And their agents.</span>
        </span>
        <span className='text-lg text-text-primary'>AI-native. Your agent already speaks it.</span>
      </div>
      <div className='flex items-center justify-between font-mono text-xs text-text-secondary uppercase'>
        <span>Drag to spin</span>
        <span>Click to flip</span>
        <span>Scroll to explore</span>
      </div>
    </div>
  );
}

const INTRO_FACE = local(
  'intro',
  'Wallarm Design',
  'The design system behind Wallarm products, built for people and the agents they work with.',
  [
    'Prototype a screen in minutes',
    'Build with an agent through the MCP server',
    'Ship product UI that stays consistent',
  ],
  <IntroCard />,
);

const COMPONENT_FACES: Face[] = [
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
  local(
    'metric',
    'Metric',
    'One number, one change, one tiny trend. Hover the trend for the day behind it.',
    ['The headline number of a dashboard card', 'A change worth a glance, not a study'],
    <MetricHover />,
    true,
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
  local(
    'thought',
    'ChainOfThought',
    'The agent shows its work, one step at a time, as deep as it went.',
    ['Long agent runs you want to trust', 'Tool calls and findings, as they happen'],
    <ThoughtChain />,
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
  local(
    'approval',
    'ApprovalCard',
    'The agent asks before it acts. You get the last word.',
    ['Anything an agent should not do alone', 'Config changes, blocks, deletions'],
    <ApprovalAsk />,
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
    'spike',
    'LineChart range',
    'A stretch of the line called out: the spike, when it began and when it ended.',
    ['Anomalies and incidents on a trend', 'An attack window against the usual level'],
    () =>
      import(
        '../../../../packages/design-system/src/components/SimpleCharts/LineChart/LineChart.stories'
      ),
    'HighlightedRange',
    {
      bare: true,
      zoom: 0.72,
      overlay: (
        <ChartHover
          x={475}
          top={36}
          height={132}
          dots={[
            [2, 'var(--color-bg-fill-danger)'],
            [127, 'var(--color-border-strong-primary)'],
          ]}
          timestamp='11:30'
          rows={[
            { key: 'attacks', label: 'Attacks', color: 'red', value: 3250 },
            { key: 'usual', label: 'Usual', color: 'slate', value: 98 },
          ]}
        />
      ),
    },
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
    {
      bare: true,
      zoom: 0.72,
      overlay: (
        <ChartHover
          x={414}
          band={72}
          top={61}
          height={147}
          timestamp='4 Jan'
          rows={[
            { key: 'malicious', label: 'Malicious anomaly', color: 'red', value: 6 },
            { key: 'truePositive', label: 'True positive', color: 'brand', value: 14 },
            { key: 'falsePositive', label: 'False positive', color: 'amber', value: 72 },
            { key: 'benign', label: 'Benign anomaly', color: 'green', value: 4 },
          ]}
        />
      ),
    },
  ),
  local(
    'password',
    'PasswordComplexity',
    'Tells you what the password still lacks, as you type.',
    ['Sign-up and password change', 'Rules the user can tick off one by one'],
    <PasswordForm />,
  ),
  story(
    'chatinput',
    'ChatInput',
    'Where a question to the agent starts, with the context it will read.',
    ['Any chat with Wally or an agent', 'Attach what is on screen as context'],
    () => import('../../../../packages/design-system/src/components/ChatInput/ChatInput.stories'),
    'WithContext',
  ),
  story(
    'upload',
    'FileUpload',
    'Drop a file or pick one, then watch it land.',
    ['Rules, certificates, specs', 'Several files with progress per file'],
    () => import('../../../../packages/design-system/src/components/FileUpload/FileUpload.stories'),
    'Uploading',
  ),
  local(
    'mode',
    'Radio cards',
    'One choice out of a few, each with enough to say to deserve a card.',
    ['Modes and plans that need a line of explanation', 'Two to four options, all visible'],
    <ModeForm />,
  ),
  local(
    'tune',
    'Slider + SegmentedControl',
    'Dial a magnitude, flip a view. Settings that read at a glance.',
    ['Thresholds, ranges and levels', 'Switching scope without leaving the form'],
    <TuneForm />,
  ),
];

const agentIds = CAST.map(preset => preset.id);
const pick = (...indexes: number[]): AgentId[] =>
  indexes.flatMap(i => agentIds[i % agentIds.length] ?? []);

const agents = (key: string, ids: AgentId[], zoom?: number): Face =>
  local(
    key,
    ids.length === 1 ? (CAST.find(preset => preset.id === ids[0])?.name ?? 'Agent') : 'The agents',
    ids.length === 1
      ? 'One of the agents: a character you can tell from the others at a glance.'
      : 'Agents as characters, told apart by shape, colour and the prop each one carries.',
    ['Wherever an agent acts or speaks'],
    <Agents ids={ids} zoom={zoom} />,
  );

/** The agent sheets, an assortment: solos, a pair, a trio and two drawing sheets. */
const AGENT_FACES: Face[] = [
  agents('agent-solo-a', pick(0), 1.5),
  local(
    'agent-blueprint',
    'Radar, by parts',
    'Every agent is four choices: a shape, a color, a visor with eyes and one prop.',
    ['Giving a new agent its own look', 'Telling agents apart at any size'],
    <AgentBlueprint />,
    true,
  ),
  agents('agent-pair', pick(2, 8), 1.15),
  agents('agent-solo-b', pick(3), 1.5),
  // Half a lap away from the color sheet above, so the two never ride side by side.
  local(
    'agent-sketch',
    'Radar, on paper',
    'Before the color: every head is drawn on one 120-unit grid, part by part.',
    ['Drawing a new shape or prop for the kit', 'Checking a part against its size'],
    <AgentSketch />,
    true,
  ),
  agents('agent-trio', pick(4, 5, 6)),
];

/** How many component sheets pass between two agent sheets: present, but not every other one. */
const AGENT_EVERY = 4;

/** The wordmark that builds itself, as the agents launch film ends (see LogoFlicker). */
const WORDMARK_FACE = local(
  'wordmark',
  'Wallarm',
  'The wordmark, built the way the agents launch film ends: every letter tries on a face, an outline and a color before it locks.',
  ['Closing a film, a talk or a demo', 'A loading moment that can afford a smile'],
  <LogoFlicker />,
);
/** Where the wordmark sheet sits in the row: early, one sheet away from the intro card's logo. */
const WORDMARK_AT = 2;

/** The row: component sheets, with an agent sheet after every few of them. */
// The intro sheet leads: the row starts with its first sheet in the middle of the screen.
const ROW: Face[] = [
  INTRO_FACE,
  ...COMPONENT_FACES.flatMap((face, i) => {
    const agent = (i + 1) % AGENT_EVERY === 0 ? AGENT_FACES[(i + 1) / AGENT_EVERY - 1] : undefined;
    return agent ? [face, agent] : [face];
  }),
];
export const FACES: Face[] = [
  ...ROW.slice(0, WORDMARK_AT),
  WORDMARK_FACE,
  ...ROW.slice(WORDMARK_AT),
];
