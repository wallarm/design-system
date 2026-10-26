// Landing prototype: what follows the first screen. A bento of cards, each one a way into the
// site, with a small live piece of the design system inside. Copy is placeholder.
import { type ReactNode, useState } from 'react';
import { BrowserOnly, withBase } from '@rspress/core/runtime';
import { Link } from '@rspress/core/theme-original';
import { Badge } from '@wallarm-org/design-system/Badge';
import {
  BarList,
  BarListBar,
  BarListItem,
  BarListLabel,
  BarListPercent,
  BarListValue,
} from '@wallarm-org/design-system/BarList';
import { Button } from '@wallarm-org/design-system/Button';
import { Chart, ChartHeader, ChartTitle } from '@wallarm-org/design-system/Chart';
import {
  CodeSnippetCode,
  CodeSnippetContent,
  CodeSnippetRoot,
} from '@wallarm-org/design-system/CodeSnippet';
import { HttpMethod } from '@wallarm-org/design-system/HttpMethod';
import { Check } from '@wallarm-org/design-system/icons/Check';
import { FileText } from '@wallarm-org/design-system/icons/FileText';
import { Loader } from '@wallarm-org/design-system/Loader';
import { Logo } from '@wallarm-org/design-system/Logo';
import {
  LegendDot,
  PieChart,
  PieChartCenter,
  PieChartCenterLabel,
  PieChartCenterValue,
  PieChartDonut,
  PieChartLegend,
  PieChartLegendItem,
  PieChartLegendPercent,
  PieChartLegendValue,
} from '@wallarm-org/design-system/PieChart';
import {
  SegmentedControl,
  SegmentedControlItem,
} from '@wallarm-org/design-system/SegmentedControl';
import { Switch, SwitchControl, SwitchLabel } from '@wallarm-org/design-system/Switch';
import { FILL_APP_SHELL, FULLSCREEN_FRAME, LoadedStory } from '../components/StoryPreview';
import { TEMPLATES } from '../components/TemplateGallery';
import { LandingBoard } from './LandingBoard';
import { LandingPictureBoard } from './LandingPictureBoard';
import {
  AgentsHeading,
  CardLink,
  Categories,
  Closing,
  ComponentSpecimens,
  CreditTicker,
  Doors,
  InsideHeading,
  InstallBlock,
} from './LandingSections';
import { LandingStatement } from './LandingStatement';
import { useQuietScene } from './storyboard';

interface CardProps {
  className?: string;
  title: string;
  text?: string;
  /** Where the card leads. A card without it is a placeholder: no link, no Explore. */
  href?: string;
  /** Starts a section of the page: the name the anchor rail shows for it. */
  anchor?: string;
  children?: ReactNode;
}

function Card({ className = '', title, text, href, anchor, children }: CardProps) {
  // The card is a still surface: it has no hover of its own and is not a link. What can be
  // pressed inside it (the Explore link, the live components) reacts on its own.
  return (
    <div
      data-anchor={anchor}
      className={`flex flex-col justify-between gap-24 overflow-hidden landing-round border border-border-primary-light bg-bg-light-primary p-32 max-sm:p-24 ${children ? '' : 'justify-end'} ${className}`}
    >
      {children && (
        <div className='rp-not-doc flex min-h-0 flex-1 items-center justify-center'>{children}</div>
      )}
      <div className='flex flex-col items-start gap-8'>
        <span className='font-sans-display text-2xl font-medium tracking-tight text-text-primary'>
          {title}
        </span>
        {text && <span className='max-w-[440px] text-base text-text-primary'>{text}</span>}
        {href && <CardLink href={href}>Explore</CardLink>}
      </div>
    </div>
  );
}

/** Token names as they are written in code, each with the color it resolves to. */
const TOKEN_ROWS: string[][] = [
  ['color-text-primary', 'color-bg-fill-brand', 'color-border-primary', 'color-blue-600'],
  ['color-text-secondary', 'color-emerald-600', 'color-bg-surface-1', 'color-violet-600'],
  ['color-border-strong-primary', 'color-pink-600', 'color-text-primary', 'color-amber-600'],
  ['color-w-orange-600', 'color-border-primary-light', 'color-sky-600', 'color-neutral-950'],
];

/** Rows of token chips drifting past each other, cut by the card's edges. */
function TokenRows() {
  return (
    <div className='landing-tokens -mx-32 flex w-[calc(100%+64px)] flex-col gap-8 overflow-hidden max-sm:-mx-24 max-sm:w-[calc(100%+48px)]'>
      {TOKEN_ROWS.map((row, i) => (
        <div
          key={row[0]}
          className='landing-tokens-row flex w-max gap-8'
          data-reverse={i % 2 === 1}
        >
          {[...row, ...row, ...row, ...row].map((token, n) => (
            <Badge
              // oxlint-disable-next-line react/no-array-index-key -- the row repeats the same tokens to loop
              key={n}
              type='outline'
              size='large'
              textVariant='code'
              className='h-32 gap-8 rounded-[14px] border-border-primary bg-bg-surface-1 pr-12 pl-8'
            >
              <span
                className='size-16 rounded-6 border border-border-primary-light'
                style={{ background: `var(--${token})` }}
              />
              {token}
            </Badge>
          ))}
        </div>
      ))}
    </div>
  );
}

const ENTITIES = [
  { method: 'POST', path: '/api/v1/login', status: 'Blocked', color: 'emerald', attention: false },
  { method: 'GET', path: '/api/v2/payments', status: 'Critical', color: 'rose', attention: true },
  { method: 'PUT', path: '/api/v1/users/:id', status: 'Monitoring', color: 'sky', attention: true },
] as const;

const ENTITY_FILTERS = ['All', 'Needs attention'] as const;

/**
 * A pattern in miniature: a filter above a list of endpoints, each with its method and status.
 * The filter works: the rows it leaves out step back, so the card keeps its height.
 */
function EntityList() {
  const [filter, setFilter] = useState<string>('All');
  return (
    <div className='flex w-full max-w-[340px] flex-col gap-8'>
      <SegmentedControl value={filter} onChange={setFilter}>
        {ENTITY_FILTERS.map(name => (
          <SegmentedControlItem key={name} value={name}>
            {name}
          </SegmentedControlItem>
        ))}
      </SegmentedControl>
      <div className='flex flex-col rounded-12 border border-border-primary-light bg-bg-surface-1'>
        {ENTITIES.map(entity => (
          <div
            key={entity.path}
            className={`flex items-center gap-8 border-b border-border-primary-light px-12 py-8 transition-opacity last:border-b-0 ${filter === 'All' || entity.attention ? '' : 'opacity-30'}`}
          >
            <HttpMethod method={entity.method} />
            <span className='min-w-0 flex-1 truncate font-mono text-xs text-text-primary'>
              {entity.path}
            </span>
            <Badge type='secondary' color={entity.color}>
              {entity.status}
            </Badge>
          </div>
        ))}
      </div>
    </div>
  );
}

const AGENT_FILES = [
  { name: '/llms.txt', what: 'Index' },
  { name: '/llms-full.txt', what: 'Whole site' },
  { name: '/components/button.md', what: 'Page' },
  { name: '/components.json', what: 'Catalog' },
] as const;

/** No file read, then each file being read in turn, then all of them read. */
const FILE_FRAMES = AGENT_FILES.length + 2;

/**
 * What the site serves to an agent: the same docs as files it can read. It plays as a storyboard:
 * the agent takes the files one by one, the row it is on is lit and spins, and a read file gets a
 * tick. Once when the card scrolls into view, again while the pointer is on it; at rest every
 * file is read. A picture, hidden from assistive tech: the card's text says the same in words.
 */
function AgentFiles() {
  const { ref, frame, leaving, onPointerEnter, onPointerLeave } =
    useQuietScene<HTMLDivElement>(FILE_FRAMES);
  return (
    <div
      ref={ref}
      aria-hidden
      className='flex w-full max-w-[340px] flex-col rounded-12 border border-border-primary-light bg-bg-surface-1'
      onPointerEnter={onPointerEnter}
      onPointerLeave={onPointerLeave}
    >
      {AGENT_FILES.map((file, i) => {
        // Frame 1 reads the first file, frame 2 the second, and so on.
        const reading = frame === i + 1;
        const read = frame > i + 1;
        return (
          <div
            key={file.name}
            className={`flex items-center gap-8 border-b border-border-primary-light px-12 py-8 transition-colors duration-300 first:rounded-t-12 last:rounded-b-12 last:border-b-0 motion-reduce:transition-none ${reading ? 'bg-states-primary-hover' : ''}`}
          >
            <span
              data-leaving={leaving || undefined}
              className='landing-scene flex size-16 shrink-0 items-center justify-center'
            >
              {reading && <Loader size='sm' />}
              {read && <Check size='sm' className='landing-scene-in text-text-success' />}
              {!reading && !read && <FileText size='sm' className='text-text-secondary' />}
            </span>
            <span className='min-w-0 flex-1 truncate font-mono text-xs text-text-primary'>
              {file.name}
            </span>
            <Badge type='secondary' color='slate'>
              {file.what}
            </Badge>
          </div>
        );
      })}
    </div>
  );
}

/** What the agent sends for the reply below: names of components and paths to data, no markup. */
const GENERATED_SPEC = `{
  "component": "Card",
  "children": [
    { "component": "Heading",
      "text": "/attack/title" },
    { "component": "Badge",
      "color": "rose" },
    { "component": "HttpMethod",
      "method": "POST" },
    { "component": "Button",
      "label": "Block for 1 hour" }
  ]
}`;

/** The facts of the attack the reply lists, one ruled row each. */
const GENERATED_FACTS: { label: string; value: string; method?: 'POST' }[] = [
  { label: 'endpoint', value: '/api/v1/login', method: 'POST' },
  { label: 'source', value: '203.0.113.7' },
  { label: 'window', value: 'last 10 minutes' },
];

/** How many lines of the spec each frame shows: nothing, the card, then a component a frame. */
const SPEC_LINES = GENERATED_SPEC.split('\n');
const SPEC_FRAMES = [0, 3, 5, 7, 9, SPEC_LINES.length];

/** The spec up to `lines`, padded with blank lines so the block keeps its height. */
const specUpTo = (lines: number) =>
  SPEC_LINES.map((line, i) => (i < lines ? line : ' ')).join('\n');

/**
 * Generative UI in one exchange, both sides of it: on the left a white panel with the request in
 * words as its title bar and the interface that came back filling the rest; on the right what the
 * agent actually sent, in the dark of a terminal. It plays as a storyboard: the spec arrives a
 * component a frame, and each one eases into the panel as it is named. Once when the card scrolls
 * into view, again while the pointer is on it; at rest it is the finished exchange. A picture of
 * the idea, not a working exchange: the spec is a sketch, and nothing in it takes a focus or a
 * scroll.
 */
function GeneratedReply() {
  const { ref, frame, leaving, onPointerEnter, onPointerLeave } = useQuietScene<HTMLDivElement>(
    SPEC_FRAMES.length,
  );
  return (
    <div
      ref={ref}
      className='w-full'
      onPointerEnter={onPointerEnter}
      onPointerLeave={onPointerLeave}
    >
      <div
        inert
        className='pointer-events-none grid w-full grid-cols-2 items-stretch gap-12 max-md:grid-cols-1'
      >
        <div className='flex flex-col overflow-hidden rounded-16 border border-border-primary-light bg-bg-surface-1'>
          {/* The request, as the title bar of the panel: what was asked, in words. */}
          <div className='flex items-baseline gap-12 border-b border-border-primary-light px-16 py-12'>
            <span className='font-mono text-xs text-text-secondary'>prompt</span>
            <span className='min-w-0 text-sm text-text-primary'>
              Block the IP behind the login attack
            </span>
          </div>
          {/* The answer fills the panel: a title, the facts as ruled rows, the actions at the foot.
              On one column the panel has no neighbor to take its height from, so it holds its own. */}
          <div
            data-leaving={leaving || undefined}
            className='landing-scene flex flex-1 flex-col gap-12 p-16 max-md:min-h-[212px]'
          >
            {frame >= 2 && (
              <div className='landing-scene-in flex flex-wrap items-center gap-8'>
                <span className='text-base font-medium text-text-primary'>Credential stuffing</span>
                {frame >= 3 && (
                  <span className='landing-scene-in flex'>
                    <Badge type='secondary' color='rose'>
                      3,400 requests
                    </Badge>
                  </span>
                )}
              </div>
            )}
            {frame >= 4 && (
              <div className='landing-scene-in flex flex-col'>
                {GENERATED_FACTS.map(fact => (
                  <div
                    key={fact.label}
                    className='flex items-center justify-between gap-12 border-t border-border-primary-light py-8 first:border-t-0'
                  >
                    <span className='font-mono text-xs text-text-secondary'>{fact.label}</span>
                    <span className='flex min-w-0 items-center gap-8 font-mono text-xs text-text-primary'>
                      {fact.method && <HttpMethod method={fact.method} />}
                      <span className='truncate'>{fact.value}</span>
                    </span>
                  </div>
                ))}
              </div>
            )}
            {frame >= 5 && (
              <div className='landing-scene-in mt-auto flex gap-8 pt-4'>
                <Button size='small'>Block for 1 hour</Button>
                <Button size='small' variant='secondary' color='neutral'>
                  Dismiss
                </Button>
              </div>
            )}
          </div>
        </div>
        <div
          data-theme='dark'
          data-leaving={leaving || undefined}
          className='landing-code landing-scene min-w-0'
        >
          <CodeSnippetRoot code={specUpTo(SPEC_FRAMES[frame] ?? SPEC_LINES.length)} language='json'>
            <CodeSnippetContent>
              <CodeSnippetCode />
            </CodeSnippetContent>
          </CodeSnippetRoot>
        </div>
      </div>
    </div>
  );
}

/**
 * A template seen through the card: the first screen of the gallery in a browser window, a still
 * picture (no pointer, no focus, no animation), drawn at under half its size. It starts at the card's padding and runs off the right edge and the
 * bottom of its area, where it fades out.
 */
function TemplatePeek() {
  const template = TEMPLATES[0];
  const story = template?.stories[0];
  if (!template || !story) return null;
  return (
    <div
      inert
      className='landing-peek @container pointer-events-none -mr-32 min-h-[220px] w-[calc(100%+32px)] self-stretch overflow-hidden max-sm:-mr-24 max-sm:w-[calc(100%+24px)]'
    >
      <div className='flex h-[900px] w-[1440px] flex-col overflow-hidden rounded-tl-[28px] border-t border-l border-border-primary bg-bg-page-bg [contain:layout_paint] [zoom:0.42]'>
        {/* The window's title bar: three quiet dots and an address, drawn at the frame's scale. The
            address sits a little right of the middle of the part of the window the card shows
            (119cqw is half of that width at this zoom), never over the dots. */}
        <div className='relative flex h-[56px] shrink-0 items-center border-b border-border-primary-light bg-bg-light-primary px-[28px]'>
          <div className='flex gap-[12px]'>
            <span className='size-[18px] rounded-full bg-border-primary' />
            <span className='size-[18px] rounded-full bg-border-primary' />
            <span className='size-[18px] rounded-full bg-border-primary' />
          </div>
          <div className='absolute left-[max(130px,calc(119cqw-160px))] flex h-[36px] w-[440px] items-center justify-center rounded-[12px] bg-states-primary-hover px-[20px] font-mono text-[20px] text-text-secondary'>
            localhost:3000/dashboard
          </div>
        </div>
        {/* Air between the bar and the page's title. */}
        <div className='min-h-0 flex-1 pt-[12px]'>
          <div className={`${FULLSCREEN_FRAME} ${FILL_APP_SHELL} size-full`}>
            <LoadedStory load={template.load} name={story} />
          </div>
        </div>
      </div>
    </div>
  );
}

const STATUS_CODES = [
  { name: '4XX', value: 35, color: 'amber' },
  { name: '2XX', value: 31, color: 'green' },
  { name: '5XX', value: 15, color: 'red' },
  { name: '3XX', value: 18, color: 'blue' },
  { name: '1XX', value: 1, color: 'slate' },
] as const;

const ENDPOINTS = [
  { name: '/api/v1/users', value: 1240 },
  { name: '/api/v1/auth/login', value: 890 },
  { name: '/api/v1/orders', value: 612 },
  { name: '/api/v1/products', value: 358 },
  { name: '/api/v1/search', value: 174 },
] as const;

/** A chart drawn at a share of its size: `width` is what it is laid out at. */
function ChartThumb({
  width,
  scale,
  children,
}: {
  width: number;
  scale: number;
  children: ReactNode;
}) {
  return (
    <div className='shrink-0' style={{ width: width * scale }}>
      <div style={{ width, zoom: scale }}>{children}</div>
    </div>
  );
}

/**
 * The chart family on one sheet: a wide area chart above, a pie and a bar list side by side under
 * it, running off the card's right edge, where they fade out. The bar list is one hue.
 * A picture of the family, not a place to work: the charts take no pointer and no focus, and
 * nothing in them moves (the pie is told not to animate, and `.landing-charts` switches off
 * every CSS animation and transition inside it).
 */
function ChartGallery() {
  return (
    <div
      inert
      className='landing-charts pointer-events-none -mr-32 flex w-[calc(100%+32px)] flex-col items-start gap-8 overflow-hidden max-sm:-mr-24 max-sm:w-[calc(100%+24px)]'
    >
      <ChartThumb width={560} scale={0.64}>
        <LoadedStory
          load={() =>
            import('../../../../packages/design-system/src/components/AreaChart/AreaChart.stories')
          }
          name='Default'
        />
      </ChartThumb>
      <div className='flex items-start gap-8'>
        <ChartThumb width={400} scale={0.44}>
          <Chart className='min-h-[205px]'>
            <ChartHeader>
              <ChartTitle>Status codes</ChartTitle>
            </ChartHeader>
            <PieChart data={[...STATUS_CODES]} total={100}>
              <PieChartDonut disableAnimation>
                <PieChartCenter>
                  <PieChartCenterValue>100</PieChartCenterValue>
                  <PieChartCenterLabel
                    className='whitespace-nowrap'
                    pluralize={{ one: 'request', other: 'requests' }}
                  />
                </PieChartCenter>
              </PieChartDonut>
              <PieChartLegend>
                {STATUS_CODES.map(row => (
                  <PieChartLegendItem key={row.name} name={row.name}>
                    <Badge color={row.color} type='secondary' textVariant='code'>
                      {row.name}
                    </Badge>
                    <PieChartLegendValue>
                      {row.value}
                      <LegendDot />
                      <PieChartLegendPercent />
                    </PieChartLegendValue>
                  </PieChartLegendItem>
                ))}
              </PieChartLegend>
            </PieChart>
          </Chart>
        </ChartThumb>
        <ChartThumb width={400} scale={0.44}>
          <Chart className='min-h-[205px]'>
            <ChartHeader>
              <ChartTitle>Top 5 endpoints</ChartTitle>
            </ChartHeader>
            <BarList max={ENDPOINTS[0].value}>
              {ENDPOINTS.map(row => (
                <BarListItem key={row.name} value={row.value}>
                  <BarListBar color='blue' />
                  <BarListLabel>{row.name}</BarListLabel>
                  <BarListValue>
                    {row.value.toLocaleString('en-US')}
                    <BarListPercent variant='muted' />
                  </BarListValue>
                </BarListItem>
              ))}
            </BarList>
          </Chart>
        </ChartThumb>
      </div>
    </div>
  );
}

// Construction lines of the logo, in the units of its 118 x 20 drawing: the edges of the
// pictogram and of the wordmark, the top and the bottom.
const LOGO_GUIDES = [
  { axis: 'x', at: 0 },
  { axis: 'x', at: 34 },
  { axis: 'x', at: 44 },
  { axis: 'x', at: 118 },
  { axis: 'y', at: 0 },
  { axis: 'y', at: 20 },
] as const;

const live = (node: () => ReactNode) => <BrowserOnly fallback={null}>{node}</BrowserOnly>;

export function LandingBento() {
  // The page as a story, each part answering the question the one before it raises:
  // who is it for (doors) -> what is it (statement) -> a breath (the board) -> what is inside
  // -> who made it (the ticker) -> how an agent uses it -> start.
  return (
    <div className='mx-auto flex w-full max-w-[1344px] flex-col gap-16 px-48 pb-32 max-sm:px-16'>
      <div className='grid grid-cols-12 gap-16'>
        <Doors />
        <LandingStatement />
        {/* A breath after the statement: the board says the same things, lighter. */}
        <LandingBoard />
        <InsideHeading />

        <div className='col-span-12 grid grid-cols-12 gap-16 lg:auto-rows-[minmax(224px,auto)]'>
          <Card
            className='col-span-7 min-h-[420px] max-lg:col-span-12'
            title='Over 110 components'
            href='/components/'
          >
            {live(() => (
              <ComponentSpecimens />
            ))}
          </Card>
          <Categories className='col-span-5 max-lg:col-span-12' />
          <Card
            className='col-span-12 lg:col-span-4'
            title='Charts that read at a glance'
            href='/components/#charts'
          >
            {live(() => (
              <ChartGallery />
            ))}
          </Card>
          {/* The nameplate in the middle of the bento: the logo on a drafting sheet, in the black of
              the footer, drawn as an outline with its construction lines. */}
          <div
            data-theme='dark'
            className='landing-nameplate col-span-12 min-h-[224px] landing-round lg:col-span-4'
          >
            <div className='landing-nameplate-clip'>
              <span aria-hidden className='landing-nameplate-note top-24 left-24'>
                WADS / sheet 01
              </span>
              <span aria-hidden className='landing-nameplate-note right-24 bottom-24'>
                scale 1:1
              </span>
              <div className='landing-nameplate-mark rp-not-doc'>
                <div className='landing-nameplate-logo'>
                  {LOGO_GUIDES.map(line => (
                    <span
                      key={`${line.axis}${line.at}`}
                      aria-hidden
                      className='landing-nameplate-guide'
                      data-axis={line.axis}
                      style={
                        line.axis === 'x'
                          ? { left: `${(line.at / 118) * 100}%` }
                          : { top: `${(line.at / 20) * 100}%` }
                      }
                    />
                  ))}
                  <Logo type='full' size='lg' color='full-white' className='h-[52px]' />
                </div>
              </div>
            </div>
          </div>
          <Card
            className='col-span-12 lg:col-span-4'
            title='Patterns'
            text='How the parts go together: filtering, tables, drawers, forms and empty states.'
            href='/patterns/'
          >
            <EntityList />
          </Card>
          <Card className='col-span-12 lg:col-span-5' title='Foundations' href='/foundations/'>
            <TokenRows />
          </Card>
          {/* The picture board fills its whole cell: no title, the flaps are the content. */}
          {live(() => (
            <LandingPictureBoard className='col-span-12 min-h-[300px] max-sm:min-h-[168px] lg:col-span-7' />
          ))}
        </div>

        {/* The strip is a break between the two halves: what is inside, then how an agent uses it. */}
        <div className='col-span-12'>
          <CreditTicker />
        </div>
        <AgentsHeading />
        <Card
          className='col-span-7 min-h-[420px] max-lg:col-span-12'
          title='Generative UI'
          text='The agent names components and points at your data. The app draws the interface.'
          href='/playground/'
        >
          <GeneratedReply />
        </Card>
        <Card
          className='col-span-5 min-h-[420px] max-lg:col-span-12'
          title='Templates'
          text='Whole product screens built from the system. Copy one and put your data in.'
          href='/templates/'
        >
          {live(() => (
            <TemplatePeek />
          ))}
        </Card>
        <Card
          className='col-span-12 lg:col-span-4'
          title='Readable by agents'
          text='Every page is also a Markdown file, and llms.txt lists them all.'
          href='/ai/llms'
        >
          <AgentFiles />
        </Card>
        <InstallBlock className='col-span-12 lg:col-span-8' />
      </div>
      <Closing />
    </div>
  );
}
