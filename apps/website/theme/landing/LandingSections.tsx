// Landing: the sections added after the reference sweep (.research/site-refs) and kept in the
// review of 2026-12-07: the three doors, the component families card, the agents heading, the
// install steps, the credit ticker and the closing card. The page before them is kept in
// .research/site-refs/landing-snapshots/. Copy is a draft.
import { type ReactNode, useState } from 'react';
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
import { ArrowRight } from '@wallarm-org/design-system/icons/ArrowRight';
import { Bot } from '@wallarm-org/design-system/icons/Bot';
import { Code } from '@wallarm-org/design-system/icons/Code';
import { PenTool } from '@wallarm-org/design-system/icons/PenTool';
import { Kbd, KbdGroup } from '@wallarm-org/design-system/Kbd';
import {
  SegmentedControl,
  SegmentedControlItem,
} from '@wallarm-org/design-system/SegmentedControl';
import { Slider, SliderControl, SliderThumb } from '@wallarm-org/design-system/Slider';
import { Switch, SwitchControl, SwitchLabel } from '@wallarm-org/design-system/Switch';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@wallarm-org/design-system/Tabs';
// Written by scripts/generate.ts before every dev run and build: the sidebar of the Components tab.
import componentGroups from '../../docs/components/_meta.json';

const TILE =
  'flex flex-col overflow-hidden rounded-24 border border-border-primary-light bg-bg-light-primary p-32 max-sm:p-24';
const TITLE = 'font-sans-display text-2xl font-medium tracking-tight text-text-primary';
/** A small label above a title. Never upper case. */
const EYEBROW = 'text-sm text-text-secondary';
/** A row that leads somewhere: a name, an arrow that steps aside on hover. */
const QUICK_LINK =
  'group/link flex items-center justify-between rounded-8 px-12 py-8 font-mono text-sm text-text-primary no-underline transition-colors hover:bg-bg-primary';

/** The one thing in a card that leads somewhere: a word and an arrow, with a hover of its own. */
export function CardLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link
      href={withBase(href)}
      className='rp-not-doc group/link -mx-8 mt-4 inline-flex items-center gap-4 rounded-8 px-8 py-4 text-sm font-medium text-text-primary no-underline transition-colors hover:bg-bg-primary'
    >
      {children}
      <ArrowRight size='sm' className='transition-transform group-hover/link:translate-x-4' />
    </Link>
  );
}

function QuickLinks({ links }: { links: readonly (readonly [string, string])[] }) {
  return (
    <div className='rp-not-doc -mx-12 flex flex-col'>
      {links.map(([name, href]) => (
        <Link key={href} href={withBase(href)} className={QUICK_LINK}>
          {name}
          <ArrowRight
            size='sm'
            className='text-text-secondary transition-transform group-hover/link:translate-x-4'
          />
        </Link>
      ))}
    </div>
  );
}

const DOORS = [
  {
    icon: PenTool,
    role: 'Designers',
    title: 'Design',
    text: 'The rules every screen follows, written down once: color, type, spacing and the patterns we repeat.',
    links: [
      ['Foundations', '/foundations/'],
      ['Patterns', '/patterns/'],
      ['Brand', '/brand/'],
    ],
  },
  {
    icon: Code,
    role: 'Engineers',
    title: 'Build',
    text: 'Install one package and stop rebuilding dropdowns. Typed components, and whole screens to copy.',
    links: [
      ['Installation', '/get-started/installation'],
      ['Components', '/components/'],
      ['Templates', '/templates/'],
    ],
  },
  {
    icon: Bot,
    role: 'Agents',
    title: 'Prompt',
    text: 'Describe the screen and let your agent build it. It knows the system, so the result looks like ours.',
    links: [
      ['MCP server', '/ai/mcp'],
      ['llms.txt', '/ai/llms'],
      ['Claude Design', '/ai/claude-design'],
    ],
  },
] as const;

/** Three ways in, by what the reader came to do. The third one is the rare one. */
export function Doors() {
  return (
    <div data-anchor='Start here' className='col-span-12 grid grid-cols-12 gap-16'>
      {DOORS.map(door => (
        <div key={door.title} className={`${TILE} col-span-4 gap-32 max-lg:col-span-12`}>
          <div className='flex items-center gap-8 text-text-secondary'>
            <door.icon />
            <span className={EYEBROW}>{door.role}</span>
          </div>
          <div className='flex flex-col gap-8'>
            <span className={TITLE}>{door.title}</span>
            <span className='text-base text-text-secondary'>{door.text}</span>
          </div>
          <div className='mt-auto'>
            <QuickLinks links={door.links} />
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
            <span className='relative flex h-20 w-20 items-center justify-end self-center'>
              <span className='text-xs text-text-secondary transition-opacity duration-150 group-hover/link:opacity-0'>
                {group.items.length}
              </span>
              <ArrowRight
                size='sm'
                className='absolute right-0 -translate-x-4 text-text-primary opacity-0 transition-[opacity,transform] duration-150 group-hover/link:translate-x-0 group-hover/link:opacity-100'
              />
            </span>
          </Link>
        ))}
      </div>
      <div className='flex flex-col gap-8'>
        <span className={TITLE}>{GROUPS.length} families</span>
        <span className='text-base text-text-secondary'>
          From a button to a whole AI assistant. Each row opens its family.
        </span>
      </div>
    </div>
  );
}

/** Opens the part of the page about agents: one loud line and one that backs it up. */
export function AgentsHeading() {
  return (
    <div
      data-anchor='For agents'
      className='col-span-12 mt-64 flex flex-col gap-12 px-32 py-32 max-sm:mt-32 max-sm:px-8'
    >
      <h2 className='m-0 font-sans-display text-6xl leading-[1.05] font-medium tracking-tight text-text-primary max-md:text-4xl'>
        Your agent already knows the system.
        <br />
        <span className='text-text-secondary'>It read the docs before you did.</span>
      </h2>
      <p className='m-0 max-w-[560px] text-lg text-text-secondary'>
        The MCP server gives it every component, prop and token, and the guidance on when to use
        which. It looks things up instead of guessing.
      </p>
    </div>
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
    note: 'The agent looks things up in the system as it writes, so the screen is built from our components.',
  },
] as const;

/**
 * Looking turns into installing. Three steps as tabs, left to right, each with the thing you
 * type or get under it: a command, a config per tool, a session with the agent. The code is set
 * dark on the light card, as a terminal.
 */
export function InstallBlock({ className = '' }: { className?: string }) {
  const [agent, setAgent] = useState('claude');
  const current = AGENTS[agent] ?? AGENTS.claude;
  return (
    <div className={`${TILE} gap-24 ${className}`}>
      <div className='flex items-end justify-between gap-24'>
        <span className={TITLE}>From zero to a first screen</span>
        <CardLink href='/get-started/installation'>Full setup</CardLink>
      </div>
      <Tabs defaultValue='install' className='rp-not-doc'>
        <TabsList>
          {STEPS.map((step, i) => (
            <TabsTrigger key={step.value} value={step.value}>
              <span className='font-mono text-xs text-text-secondary'>{i + 1}</span>
              {step.title}
            </TabsTrigger>
          ))}
        </TabsList>
        {STEPS.map(step => (
          <TabsContent key={step.value} value={step.value}>
            <div className='flex min-h-[236px] flex-col gap-16 pt-16'>
              <span className='max-w-[520px] text-base text-text-secondary'>{step.note}</span>
              <div data-theme='dark' className='landing-code min-w-0'>
                {step.value === 'install' && (
                  <CodeSnippetRoot code='npm install @wallarm-org/design-system' language='bash'>
                    <CodeSnippetContent>
                      <CodeSnippetCode />
                    </CodeSnippetContent>
                    <CodeSnippetActions>
                      <CodeSnippetCopyButton />
                    </CodeSnippetActions>
                  </CodeSnippetRoot>
                )}
                {step.value === 'connect' && (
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
                {step.value === 'ask' && (
                  <CodeSnippetRoot code={SESSION} language='bash'>
                    <CodeSnippetContent>
                      <CodeSnippetCode />
                    </CodeSnippetContent>
                  </CodeSnippetRoot>
                )}
              </div>
            </div>
          </TabsContent>
        ))}
      </Tabs>
    </div>
  );
}

const CREDITS = [
  'This site is built from the system it documents',
  'By the Wallarm design team and their agents',
  'Every button on this page is a component you can install',
  'No pixels were hand-placed in the making of this site',
];

/**
 * Who made this, as one line running from edge to edge of the window and never stopping: mono,
 * upper case, an orange slash between the phrases. A divider before the closing card.
 */
export function CreditTicker() {
  const line = CREDITS.map(text => (
    <span key={text} className='flex items-center gap-32 pr-32'>
      {text}
      <span aria-hidden className='text-bg-fill-brand'>
        {'//'}
      </span>
    </span>
  ));
  return (
    // Breaks out of the page column: as wide as the window.
    <div className='relative left-1/2 mt-64 w-screen max-sm:mt-32 -translate-x-1/2 overflow-hidden border-y border-border-primary-light py-16'>
      <p className='sr-only'>{CREDITS.join('. ')}.</p>
      <div
        aria-hidden
        className='landing-tokens-row flex w-max font-mono text-sm tracking-[0.08em] whitespace-nowrap text-text-primary uppercase'
      >
        {line}
        {line}
        {line}
        {line}
      </div>
    </div>
  );
}

const WAYS_IN = [
  ['Start from a template', '/templates/'],
  ['Browse components', '/components/'],
  ['Connect your agent', '/ai/mcp'],
] as const;

/**
 * The closing card, a light drafting sheet above the black footer: the grid of the components
 * card running off its edges, strongest in the far corner and gone under the text. The headline sits large on
 * the left; the ways in are on the right as the quick rows the doors at the top use, so the page
 * ends the way it began.
 */
export function Closing() {
  return (
    <div
      data-anchor='Get started'
      className='relative mt-64 overflow-hidden rounded-24 border border-border-primary-light bg-bg-light-primary max-sm:mt-32'
    >
      <div aria-hidden className='landing-closing-sheet' />
      <div className='relative grid grid-cols-12 items-end gap-32 p-64 max-lg:p-32 max-sm:p-24'>
        <div className='col-span-7 flex flex-col gap-24 pt-96 max-lg:col-span-12 max-lg:pt-32'>
          <p className='m-0 font-sans-display text-6xl leading-[1.05] font-medium tracking-tight text-text-primary max-md:text-4xl'>
            Your next screen is already designed.
          </p>
          <p className='m-0 max-w-[440px] text-lg text-text-secondary'>
            Take a template, give it to your agent, and spend the day on the part that is new.
          </p>
          <div className='rp-not-doc flex flex-wrap gap-8'>
            <Button size='large' asChild>
              <Link href={withBase('/get-started/')}>Get started</Link>
            </Button>
          </div>
        </div>
        <div className='col-span-5 max-lg:col-span-12'>
          <QuickLinks links={WAYS_IN} />
        </div>
      </div>
    </div>
  );
}

const SPECIMENS: { name: string; node: ReactNode }[] = [
  { name: 'Button', node: <Button>Create rule</Button> },
  {
    name: 'Switch',
    node: (
      <Switch defaultChecked>
        <SwitchControl />
        <SwitchLabel>Blocking</SwitchLabel>
      </Switch>
    ),
  },
  {
    name: 'Badge',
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
    name: 'Kbd',
    node: (
      <KbdGroup>
        <Kbd>⌘</Kbd>
        <Kbd>K</Kbd>
      </KbdGroup>
    ),
  },
  {
    name: 'SegmentedControl',
    node: (
      <SegmentedControl defaultValue='day'>
        <SegmentedControlItem value='day'>Day</SegmentedControlItem>
        <SegmentedControlItem value='week'>Week</SegmentedControlItem>
      </SegmentedControl>
    ),
  },
  {
    name: 'Checkbox',
    node: (
      <Checkbox defaultChecked>
        <CheckboxIndicator />
        <CheckboxLabel>Notify me</CheckboxLabel>
      </Checkbox>
    ),
  },
  {
    name: 'Slider',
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
    name: 'OTPInput',
    node: <OTPInput count={4} groupSize={0} defaultValue={['4', '2', '7', '']} />,
  },
];

/**
 * The components card as a light drafting sheet: a grid that runs off the top and the sides of
 * the card and fades out above the title, with eight components at rest on it. The grid is cut
 * from the sheet itself (see `.landing-sheet-area`): every component has a cell three heavy lines
 * wide and one tall, stands in the middle of it, and its name sits right under the cell's bottom
 * line. No inner card, nothing moves.
 */
export function ComponentSpecimens() {
  return (
    <div className='landing-sheet-area'>
      <div aria-hidden className='landing-sheet' />
      <div className='landing-sheet-cells'>
        {SPECIMENS.map(({ name, node }) => (
          <div key={name} className='flex flex-col items-center'>
            <div className='landing-sheet-cell flex w-full items-center justify-center'>{node}</div>
            <span className='mt-8 font-mono text-xs text-text-secondary'>{name}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
