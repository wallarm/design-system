// Landing: the sections added after the reference sweep (.research/site-refs) and kept in the
// review of 2026-12-07: the four doors, the component families card, the agents heading, the
// install steps, the credit ticker and the closing card. The page before them is kept in
// .research/site-refs/landing-snapshots/. Copy is a draft.
import { type ReactNode, useEffect, useRef, useState } from 'react';
import { withBase } from '@rspress/core/runtime';
import { Link } from '@rspress/core/theme-original';
import { Badge } from '@wallarm-org/design-system/Badge';
import { Button } from '@wallarm-org/design-system/Button';
import { Checkbox, CheckboxIndicator, CheckboxLabel } from '@wallarm-org/design-system/Checkbox';
import {
  CodeSnippetActions,
  CodeSnippetCode,
  CodeSnippetContent,
  CodeSnippetCopyButton,
  CodeSnippetHeader,
  CodeSnippetRoot,
  CodeSnippetTab,
  CodeSnippetTabs,
} from '@wallarm-org/design-system/CodeSnippet';
import { OTPInput } from '@wallarm-org/design-system/InputOTP';
import { ArrowUpRight } from '@wallarm-org/design-system/icons/ArrowUpRight';
import { Bot } from '@wallarm-org/design-system/icons/Bot';
import { Code } from '@wallarm-org/design-system/icons/Code';
import { Lightbulb } from '@wallarm-org/design-system/icons/Lightbulb';
import { PenTool } from '@wallarm-org/design-system/icons/PenTool';
import { Kbd, KbdGroup } from '@wallarm-org/design-system/Kbd';
import {
  SegmentedControl,
  SegmentedControlItem,
} from '@wallarm-org/design-system/SegmentedControl';
import { Slider, SliderControl, SliderThumb } from '@wallarm-org/design-system/Slider';
import {
  Stepper,
  StepperContent,
  StepperIndicator,
  StepperItem,
  StepperList,
  StepperSeparator,
  StepperTitle,
  StepperTrigger,
} from '@wallarm-org/design-system/Stepper';
import { Switch, SwitchControl, SwitchLabel } from '@wallarm-org/design-system/Switch';
// Written by scripts/generate.ts before every dev run and build: the sidebar of the Components tab.
import componentGroups from '../../docs/components/_meta.json';

const TILE =
  'flex flex-col overflow-hidden landing-round border border-border-primary-light bg-bg-light-primary p-32 max-sm:p-24';
const TITLE = 'font-sans-display text-2xl font-medium tracking-tight text-text-primary';
/**
 * The loud line of a section: one sentence a line, sized to the window so the longest of them
 * still fits on one line of the page column.
 */
export const HEADLINE =
  'm-0 font-sans-display text-[clamp(32px,4.4vw,64px)] leading-[1.05] font-medium tracking-tight text-text-primary';
/** The paragraph under a loud line: large enough to stand next to it. */
export const LEAD =
  'm-0 max-w-[720px] text-2xl leading-[32px] text-text-primary max-md:text-lg max-md:leading-[28px]';

/** A row that leads somewhere: a name, an arrow that steps aside on hover. */
const QUICK_LINK =
  'group/link flex items-center justify-between rounded-8 px-12 py-8 font-mono text-sm text-text-primary no-underline transition-colors hover:bg-bg-primary';

/**
 * The same row between hairlines. The text stays flush with the lines, so the hover plate is drawn
 * behind the row and reaches 12px past it on both sides, as the plate of `QUICK_LINK` does. It
 * stops 4px short of the hairlines above and below, so it never sticks to them.
 */
const RULED_LINK =
  'group/link relative isolate flex items-center justify-between border-t border-border-primary-light py-8 font-mono text-sm text-text-primary no-underline first:border-t-0 before:absolute before:inset-y-4 before:-inset-x-12 before:-z-10 before:rounded-8 before:bg-bg-primary before:opacity-0 before:transition-opacity hover:before:opacity-100';

/** The arrow of every landing link: on hover it leaves up and to the right, its twin arrives. */
function SwapArrow({ className = '' }: { className?: string }) {
  const arrow =
    'absolute inset-0 transition-transform duration-300 ease-out motion-reduce:transition-none';
  return (
    <span aria-hidden className={`relative size-16 shrink-0 overflow-hidden ${className}`}>
      <ArrowUpRight
        size='md'
        className={`${arrow} group-hover/link:translate-x-full group-hover/link:-translate-y-full`}
      />
      <ArrowUpRight
        size='md'
        className={`${arrow} -translate-x-full translate-y-full group-hover/link:translate-x-0 group-hover/link:translate-y-0`}
      />
    </span>
  );
}

/** The one thing in a card that leads somewhere: a word and an arrow, with a hover of its own. */
export function CardLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link
      href={withBase(href)}
      className='rp-not-doc group/link -mx-8 mt-4 inline-flex items-center gap-4 rounded-8 px-8 py-4 text-sm font-medium text-text-primary no-underline transition-colors hover:bg-bg-primary'
    >
      {children}
      <SwapArrow />
    </Link>
  );
}

function QuickLinks({
  links,
  ruled = false,
}: {
  links: readonly (readonly [string, string])[];
  /** Rows parted by hairlines (between rows only) instead of a hover plate: the list reads as an index. */
  ruled?: boolean;
}) {
  if (ruled) {
    return (
      <div className='rp-not-doc flex flex-col'>
        {links.map(([name, href]) => (
          <Link key={href} href={withBase(href)} className={RULED_LINK}>
            {name}
            <SwapArrow />
          </Link>
        ))}
      </div>
    );
  }
  return (
    <div className='rp-not-doc -mx-12 flex flex-col'>
      {links.map(([name, href]) => (
        <Link key={href} href={withBase(href)} className={QUICK_LINK}>
          {name}
          <SwapArrow className='text-text-secondary' />
        </Link>
      ))}
    </div>
  );
}

const DOORS = [
  {
    icon: PenTool,
    role: 'for designers',
    title: 'Design the screen',
    text: 'The rules every screen follows, written down once: color, type, spacing and the patterns we repeat.',
    links: [
      ['Foundations', '/foundations/'],
      ['Patterns', '/patterns/'],
      ['Brand', '/brand/'],
    ],
  },
  {
    icon: Lightbulb,
    role: 'for product people',
    title: 'Prototype the idea',
    text: 'Show it as a real screen before anyone writes a ticket. Start from a template or ask for one in words.',
    links: [
      ['Templates', '/templates/'],
      ['Playground', '/playground/'],
      ['Claude Design', '/ai/claude-design'],
    ],
  },
  {
    icon: Code,
    role: 'for engineers',
    title: 'Build the product',
    text: 'Install one package and stop rebuilding dropdowns. Typed components, and whole screens to copy.',
    links: [
      ['Installation', '/get-started/installation'],
      ['Components', '/components/'],
      ['Guides', '/get-started/#guides'],
    ],
  },
  {
    icon: Bot,
    role: 'for anyone with an agent',
    title: 'Prompt the agent',
    text: 'Describe the screen and let your agent build it. It knows the system, so the result looks like ours.',
    links: [
      ['MCP server', '/ai/mcp'],
      ['llms.txt', '/ai/llms'],
      ['Generative UI', '/ai/generative-ui'],
    ],
  },
] as const;

/**
 * The mark of a door: its icon drawn as a dashed outline, a drafting sketch on the sheet in the
 * corner of the card (`.landing-door-sheet`). It sits centered in a square of three cells of that sheet by three, 4px in from each side, and the
 * sheet's guides run along its four sides. A light fill inside the dashes sets it apart from
 * those guides. A line of constant width, whatever the size.
 */
const DOOR_MARK =
  'pointer-events-none absolute top-[20px] right-[36px] size-[64px] text-text-secondary [&_path]:[fill:var(--color-states-primary-pressed)] [&_path]:[stroke:currentColor] [&_path]:[stroke-width:1px] [&_path]:[stroke-dasharray:5_3] [&_path]:[vector-effect:non-scaling-stroke]';

/** The rows are slightly uneven and mirrored: narrow then wide, wide then narrow. */
const DOOR_NARROW = 'col-span-11';
const DOOR_WIDE = 'col-span-13';

/**
 * Four ways in, by what the reader came to do: design, prototype, build, prompt. Two by two and
 * low: what to do as the title, a sentence under it, where to go on the right, and who it is for
 * as a note on the drawing in the corner.
 */
export function Doors() {
  return (
    <div
      data-anchor='Start here'
      className='col-span-12 grid grid-cols-24 gap-16 max-lg:grid-cols-1'
    >
      {DOORS.map((door, index) => (
        <div
          key={door.title}
          className={`${TILE} relative ${index === 0 || index === 3 ? DOOR_NARROW : DOOR_WIDE} flex-row gap-24 sm:min-h-[232px] max-lg:col-span-1 max-sm:flex-col max-sm:items-stretch max-sm:gap-24`}
        >
          <div aria-hidden className='landing-door-sheet' />
          <door.icon aria-hidden className={DOOR_MARK} />
          {/* Who the door is for, as a note on the drawing: it hangs under the top guide, beside the mark. */}
          <span className='absolute top-[20px] right-[112px] font-mono text-xs text-text-secondary'>
            {door.role}
          </span>
          <div className='flex min-w-0 flex-1 flex-col gap-8 pt-[54px] max-sm:pt-48'>
            <h3 className={`m-0 ${TITLE}`}>{door.title}</h3>
            <span className='text-base text-text-primary'>{door.text}</span>
          </div>
          <div className='relative w-[188px] shrink-0 self-end max-sm:w-full'>
            <QuickLinks ruled links={door.links} />
          </div>
        </div>
      ))}
    </div>
  );
}

interface Family {
  label: string;
  items: { link?: string }[];
}
const GROUPS = (componentGroups as Partial<Family>[]).filter((group): group is Family =>
  Boolean(group.label && group.items?.length),
);

/**
 * What "110 components" is made of, set as the index of a catalog: every family is a numbered row
 * to press, its name as code, a dotted leader, and its size at the far end. The rows read down
 * the first column, then down the second. Under the pointer the number at the end steps aside
 * for an arrow; the row opens the first component of the family.
 */
export function Categories({ className = '' }: { className?: string }) {
  const perColumn = Math.ceil(GROUPS.length / 2);
  return (
    <div className={`${TILE} justify-between gap-24 ${className}`}>
      <div
        className='rp-not-doc -mx-12 grid grid-flow-col grid-cols-2 gap-x-16'
        style={{ gridTemplateRows: `repeat(${perColumn}, auto)` }}
      >
        {GROUPS.map((group, i) => (
          <Link
            key={group.label}
            href={withBase(group.items[0]?.link ?? '/components/')}
            className='group/link flex items-baseline gap-8 rounded-8 px-12 py-6 font-mono text-sm text-text-primary no-underline transition-colors hover:bg-bg-primary'
          >
            <span className='text-xs text-text-secondary opacity-60'>
              {String(i + 1).padStart(2, '0')}
            </span>
            <span className='whitespace-nowrap'>{group.label}</span>
            <span
              aria-hidden
              className='min-w-16 flex-1 border-b border-dotted border-border-primary'
            />
            <span className='relative flex h-20 w-20 items-center justify-end self-center overflow-hidden'>
              <span className='text-xs text-text-secondary transition-opacity duration-150 group-hover/link:opacity-0'>
                {group.items.length}
              </span>
              <ArrowUpRight
                size='md'
                className='absolute right-0 -translate-x-full translate-y-full text-text-primary transition-transform duration-300 ease-out group-hover/link:translate-x-0 group-hover/link:translate-y-0 motion-reduce:transition-none'
              />
            </span>
          </Link>
        ))}
      </div>
      <div className='flex flex-col gap-8'>
        <span className={TITLE}>{GROUPS.length} families</span>
        <span className='text-base text-text-primary'>
          From a button to a whole AI assistant. Each row opens its family.
        </span>
      </div>
    </div>
  );
}

interface SectionHeadingProps {
  /** The name the anchor rail shows for the section. */
  anchor: string;
  /** The first line: a question, or a sentence with its full stop. */
  title: string;
  /** The second line, in brand orange: the answer. */
  accent: string;
  children: ReactNode;
}

/**
 * Opens a section the way a conversation moves on: a question or a claim, the answer in orange
 * under it, and one paragraph in the team's own voice. Air above it, no rule.
 */
export function SectionHeading({ anchor, title, accent, children }: SectionHeadingProps) {
  return (
    <div
      data-anchor={anchor}
      className='col-span-12 mt-64 flex flex-col gap-16 px-32 py-32 max-sm:mt-32 max-sm:px-8'
    >
      <h2 className={HEADLINE}>
        {title}
        <br />
        <span className='text-text-brand'>{accent}</span>
      </h2>
      <p className={LEAD}>{children}</p>
    </div>
  );
}

/** Opens the upper bento: what the system holds. */
export function InsideHeading() {
  return (
    <SectionHeading
      anchor='What is inside'
      title='So what is in the box?'
      accent='Everything a screen is made of.'
    >
      Over 110 components, the charts and patterns we build from them, and the tokens underneath. We
      ship our own product with all of it.
    </SectionHeading>
  );
}

/** Opens the part of the page about agents. */
export function AgentsHeading() {
  return (
    <SectionHeading
      anchor='For agents'
      title='Your agent already knows the system.'
      accent='It read the docs before you did.'
    >
      We gave it an MCP server with every component, prop and token, and the guidance on when to use
      which. It looks things up instead of guessing.
    </SectionHeading>
  );
}

const AGENTS: Record<string, { code: string; language: 'bash' | 'json'; file?: string }> = {
  claude: { code: 'claude mcp add @wallarm-org/mcp -- npx -y @wallarm-org/mcp', language: 'bash' },
  cursor: {
    file: '.cursor/mcp.json',
    code: `{
  "mcpServers": {
    "@wallarm-org/mcp": { "command": "npx", "args": ["-y", "@wallarm-org/mcp"] }
  }
}`,
    language: 'json',
  },
  vscode: {
    file: '.vscode/mcp.json',
    code: `{
  "servers": {
    "@wallarm-org/mcp": { "command": "npx", "args": ["-y", "@wallarm-org/mcp"] }
  }
}`,
    language: 'json',
  },
};

/** Step three as a session: the prompt, the MCP tools the agent calls, the file it writes. */
const SESSION = `> Build a page that lists API tokens

search_component  "table"
get_component     Table
get_example       Table / WithPagination
search_token      "spacing"

wrote src/pages/ApiTokens.tsx`;

const STEPS = [
  {
    value: 'install',
    title: 'Install',
    note: 'One package. React 19 and Tailwind 4 are its peers.',
  },
  {
    value: 'connect',
    title: 'Connect your agent',
    note: 'One command or one file gives the agent every component, token and guideline.',
  },
  {
    value: 'ask',
    title: 'Ask for a screen',
    note: 'The agent looks things up as it writes, so the screen is built from our components.',
  },
] as const;

/**
 * Looking turns into installing. Three steps on the design system's Stepper, spread over the full
 * width with the lines filling the gaps, each either current or not (there is no "done" here:
 * nothing is being completed). Under it the thing you type or get: a note of one line on every
 * step (two on narrow screens, the room is held either way), then a command, a config per tool
 * or a session with the agent. The code is set on black, as a terminal, and the body keeps one
 * height on every step, so nothing under it moves.
 */
export function InstallBlock({ className = '' }: { className?: string }) {
  const [agent, setAgent] = useState('claude');
  const [step, setStep] = useState(0);
  const current = AGENTS[agent] ?? AGENTS.claude;
  return (
    <div className={`${TILE} gap-24 ${className}`}>
      <div className='flex items-end justify-between gap-24'>
        <span className={TITLE}>From zero to a first screen</span>
        <CardLink href='/get-started/installation'>Full setup</CardLink>
      </div>
      <Stepper
        count={STEPS.length}
        step={step}
        onStepChange={details => setStep(details.step)}
        className='rp-not-doc'
      >
        <StepperList aria-label='Setup steps' className='w-full px-0 pb-0'>
          {STEPS.map((item, i) => (
            <StepperItem
              key={item.value}
              index={i}
              status='upcoming'
              className={i < STEPS.length - 1 ? 'flex-1' : 'sm:shrink-0'}
            >
              <StepperTrigger className='sm:shrink-0'>
                <StepperIndicator />
                <StepperTitle>{item.title}</StepperTitle>
              </StepperTrigger>
              <StepperSeparator className='w-auto min-w-16 flex-1 px-4 sm:min-w-32 sm:px-8' />
            </StepperItem>
          ))}
        </StepperList>
        {STEPS.map((item, i) => (
          <StepperContent key={item.value} index={i}>
            <div className='flex h-[272px] flex-col gap-16 pt-24'>
              <span className='min-h-[72px] text-base text-text-primary sm:min-h-[48px] lg:min-h-[24px]'>
                {item.note}
              </span>
              <div data-theme='dark' className='landing-code min-h-0 min-w-0 flex-1'>
                {item.value === 'install' && (
                  <CodeSnippetRoot code='npm install @wallarm-org/design-system' language='bash'>
                    <CodeSnippetContent>
                      <CodeSnippetCode />
                    </CodeSnippetContent>
                    <CodeSnippetActions>
                      <CodeSnippetCopyButton />
                    </CodeSnippetActions>
                  </CodeSnippetRoot>
                )}
                {item.value === 'connect' && (
                  <CodeSnippetRoot
                    code={current?.code ?? ''}
                    language={current?.language ?? 'bash'}
                  >
                    <CodeSnippetHeader>
                      <CodeSnippetTabs value={agent} onValueChange={setAgent}>
                        <CodeSnippetTab value='claude'>Claude Code</CodeSnippetTab>
                        <CodeSnippetTab value='cursor'>Cursor</CodeSnippetTab>
                        <CodeSnippetTab value='vscode'>VS Code</CodeSnippetTab>
                      </CodeSnippetTabs>
                      <CodeSnippetActions>
                        <CodeSnippetCopyButton />
                      </CodeSnippetActions>
                    </CodeSnippetHeader>
                    <CodeSnippetContent>
                      <CodeSnippetCode />
                    </CodeSnippetContent>
                  </CodeSnippetRoot>
                )}
                {item.value === 'ask' && (
                  <CodeSnippetRoot code={SESSION} language='bash'>
                    <CodeSnippetContent>
                      <CodeSnippetCode />
                    </CodeSnippetContent>
                  </CodeSnippetRoot>
                )}
              </div>
            </div>
          </StepperContent>
        ))}
      </Stepper>
    </div>
  );
}

const CREDITS = [
  'this site is built from the system it documents',
  'by the wallarm design team and their agents',
  'every button on this page is a component you can install',
  'no pixels were hand-placed in the making of this site',
  'light and dark come from the same tokens',
  'written for people, readable by agents',
];

const PROMPT = '~/wads $';
const SEPARATOR = '  //  ';

/** Up to three phrases, starting at `start`, that fit a line of `capacity` characters. */
function creditBatch(start: number, capacity: number): string[] {
  const batch: string[] = [];
  let length = 0;
  for (let i = 0; i < 3; i++) {
    const text = CREDITS[(start + i) % CREDITS.length] ?? '';
    const next = length + (i ? SEPARATOR.length : 0) + text.length;
    if (i && next > capacity) break;
    batch.push(text);
    length = next;
  }
  return batch;
}

type TickerPhase = 'typing' | 'selected' | 'cleared';

/**
 * Who made this, typed into a command line: a black strip as wide as the window, mono, lower
 * case. Someone types a phrase, two spaces, an orange `//`, the next phrase, up to three (fewer
 * on a narrow window); then the whole line is selected as a block, deleted, and the next phrases
 * are typed. It types only while on screen, and with reduced motion the line just stands there.
 * A break between sections, before the closing block.
 */
export function CreditTicker() {
  const strip = useRef<HTMLDivElement>(null);
  const probe = useRef<HTMLSpanElement>(null);
  const [capacity, setCapacity] = useState(120);
  const [running, setRunning] = useState(false);
  const [start, setStart] = useState(0);
  const [shown, setShown] = useState(0);
  const [phase, setPhase] = useState<TickerPhase>('typing');

  const batch = creditBatch(start, capacity);
  const line = batch.join(SEPARATOR);
  const typed = line.length > 0 && shown >= line.length;

  useEffect(() => {
    const el = strip.current;
    const one = probe.current;
    if (!el || !one) return;
    const measure = () => {
      const ch = one.getBoundingClientRect().width;
      const style = getComputedStyle(el);
      const room = el.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
      // The prompt, a space after it and the cursor take their own cells.
      if (ch) setCapacity(Math.max(20, Math.floor(room / ch) - PROMPT.length - 2));
    };
    measure();
    const resize = new ResizeObserver(measure);
    resize.observe(el);
    const still = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (still.matches) setShown(Number.MAX_SAFE_INTEGER);
    const seen = new IntersectionObserver(([entry]) =>
      setRunning(Boolean(entry?.isIntersecting) && !still.matches),
    );
    seen.observe(el);
    return () => {
      resize.disconnect();
      seen.disconnect();
    };
  }, []);

  useEffect(() => {
    if (!running) return;
    let delay = 500;
    let step = () => {
      setStart(from => (from + batch.length) % CREDITS.length);
      setShown(0);
      setPhase('typing');
    };
    if (phase === 'selected') {
      delay = 800;
      step = () => setPhase('cleared');
    } else if (phase === 'typing' && typed) {
      delay = 1800;
      step = () => setPhase('selected');
    } else if (phase === 'typing') {
      // A breath before the separator and after it, uneven keys in between.
      const atBreak = line.startsWith(SEPARATOR, shown) || line.endsWith(SEPARATOR, shown);
      delay = atBreak ? 420 : 26 + Math.random() * 52;
      step = () => setShown(count => count + 1);
    }
    const timer = window.setTimeout(step, delay);
    return () => window.clearTimeout(timer);
  }, [running, phase, shown, typed, line, batch.length]);

  const visible = phase === 'cleared' ? '' : line.slice(0, shown);
  const selected = phase === 'selected';

  return (
    // Breaks out of the page column: as wide as the window. A fixed height and `contain: strict`
    // make the strip a world of its own: a typed letter is laid out inside it and nowhere else.
    <div
      ref={strip}
      className='landing-ticker relative left-1/2 mt-64 h-[88px] w-screen -translate-x-1/2 overflow-hidden px-32 py-32 [contain:strict] max-sm:mt-32 max-sm:px-16'
    >
      <p className='sr-only'>{CREDITS.join('. ')}.</p>
      <div
        aria-hidden
        className='flex h-24 items-center font-mono text-[14px] leading-[24px] whitespace-pre text-white'
      >
        <span ref={probe} className='text-white/60'>
          {PROMPT.slice(0, 1)}
        </span>
        <span className='text-white/60'>{`${PROMPT.slice(1)} `}</span>
        <span className={selected ? 'bg-white text-neutral-950' : undefined}>
          {visible.split(/(\/+)/).map((part, i) => (
            <span
              key={i}
              className={part.startsWith('/') && !selected ? 'text-bg-fill-brand' : undefined}
            >
              {part}
            </span>
          ))}
        </span>
        <span className='landing-ticker-cursor' data-blink={phase !== 'typing' || typed} />
      </div>
    </div>
  );
}

const WAYS_IN = [
  ['Get started', '/get-started/'],
  ['Start from a template', '/templates/'],
  ['Browse components', '/components/'],
  ['Connect your agent', '/ai/mcp'],
] as const;

/**
 * The closing block, open on the page like the other section headings: no card, no border. The
 * headline with its orange second line, a sentence under it, then the ways in as the quick rows
 * the doors at the top use, so the page ends the way it began. No button: the rows are the action.
 */
export function Closing() {
  return (
    <div
      data-anchor='Get started'
      className='mt-64 flex flex-col gap-32 px-32 pt-32 pb-96 max-sm:mt-32 max-sm:px-8 max-sm:pb-64'
    >
      <div className='flex flex-col gap-16'>
        {/* The headline runs the full width, one sentence a line, as the agents heading does. */}
        <h2 className={HEADLINE}>
          Your next screen is already designed.
          <br />
          <span className='text-text-brand'>The hard part is done.</span>
        </h2>
        <p className={LEAD}>
          Take a template, give it to your agent, and spend the day on the part that is new.
        </p>
      </div>
      <div className='w-full max-w-[440px]'>
        <QuickLinks ruled links={WAYS_IN} />
      </div>
    </div>
  );
}

const SPECIMENS: { name: string; node: ReactNode }[] = [
  { name: 'button', node: <Button>Create rule</Button> },
  {
    name: 'switch',
    node: (
      <Switch defaultChecked>
        <SwitchControl />
        <SwitchLabel>Blocking</SwitchLabel>
      </Switch>
    ),
  },
  {
    name: 'badge',
    node: (
      <div className='flex gap-6'>
        <Badge type='secondary' color='rose'>
          Critical
        </Badge>
        <Badge type='secondary' color='emerald'>
          Blocked
        </Badge>
      </div>
    ),
  },
  {
    name: 'kbd',
    node: (
      <KbdGroup>
        <Kbd>⌘</Kbd>
        <Kbd>K</Kbd>
      </KbdGroup>
    ),
  },
  {
    name: 'segmented control',
    node: (
      <SegmentedControl defaultValue='day'>
        <SegmentedControlItem value='day'>Day</SegmentedControlItem>
        <SegmentedControlItem value='week'>Week</SegmentedControlItem>
      </SegmentedControl>
    ),
  },
  {
    name: 'checkbox',
    node: (
      <Checkbox defaultChecked>
        <CheckboxIndicator />
        <CheckboxLabel>Notify me</CheckboxLabel>
      </Checkbox>
    ),
  },
  {
    name: 'slider',
    node: (
      <div className='w-[112px]'>
        <Slider defaultValue={[60]}>
          <SliderControl>
            <SliderThumb aria-label='Threshold' />
          </SliderControl>
        </Slider>
      </div>
    ),
  },
  {
    name: 'otp input',
    node: <OTPInput count={4} groupSize={0} defaultValue={['4', '2', '7', '']} />,
  },
];

/**
 * The components card as a light drafting sheet: a grid that runs off the top and the sides of
 * the card and fades out above the title, with eight components at rest on it. The grid is cut
 * from the sheet itself (see `.landing-sheet-area`): every component has a cell three heavy lines
 * wide and one tall, stands in the middle of it, and its name sits right under the cell's bottom
 * line. No inner card, nothing moves. A picture of the components, not a place to work: they
 * take no pointer and no focus (`inert`), and their transitions are switched off in CSS.
 */
export function ComponentSpecimens() {
  return (
    <div className='landing-sheet-area'>
      <div aria-hidden className='landing-sheet' />
      <div className='landing-sheet-cells'>
        {SPECIMENS.map(({ name, node }) => (
          <div key={name} className='flex flex-col items-center'>
            <div
              inert
              className='landing-sheet-cell pointer-events-none flex w-full items-center justify-center'
            >
              {node}
            </div>
            <span className='mt-8 font-mono text-xs text-text-secondary'>{name}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
