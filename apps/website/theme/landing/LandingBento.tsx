// Landing prototype: what follows the first screen. A bento of cards, each one a way into the
// site, with a small live piece of the design system inside. Copy is placeholder.
import type { ReactNode } from 'react';
import { BrowserOnly, withBase } from '@rspress/core/runtime';
import { Link } from '@rspress/core/theme-original';
import { Badge } from '@wallarm-org/design-system/Badge';
import { Button } from '@wallarm-org/design-system/Button';
import {
  CodeSnippetCode,
  CodeSnippetContent,
  CodeSnippetRoot,
} from '@wallarm-org/design-system/CodeSnippet';
import { ArrowRight } from '@wallarm-org/design-system/icons/ArrowRight';
import { Logo } from '@wallarm-org/design-system/Logo';
import { Switch, SwitchControl, SwitchLabel } from '@wallarm-org/design-system/Switch';
import { UserMessage, UserMessageBubble } from '@wallarm-org/design-system/UserMessage';
import { LoadedStory } from '../components/StoryPreview';
import { LandingBoard } from './LandingBoard';
import { LandingStatement } from './LandingStatement';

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
  const shell = `landing-card group flex flex-col justify-between gap-24 overflow-hidden rounded-24 border border-border-primary-light bg-bg-light-primary p-32 no-underline max-sm:p-24 ${className}`;
  const body = (
    <>
      {children && (
        // Decorative: the card itself is the link.
        <div
          inert
          className='rp-not-doc pointer-events-none flex min-h-0 flex-1 items-center justify-center'
        >
          {children}
        </div>
      )}
      <div className='flex flex-col gap-8'>
        <span className='font-sans-display text-2xl font-medium tracking-tight text-text-primary'>
          {title}
        </span>
        {text && <span className='max-w-[440px] text-base text-text-secondary'>{text}</span>}
        {href && (
          <span className='mt-8 inline-flex items-center gap-4 text-sm font-medium text-text-primary'>
            Explore
            <ArrowRight size='sm' className='transition-transform group-hover:translate-x-4' />
          </span>
        )}
      </div>
    </>
  );
  if (!href) {
    return (
      <div data-anchor={anchor} className={`${shell} justify-end`}>
        {body}
      </div>
    );
  }
  return (
    <Link
      href={withBase(href)}
      data-anchor={anchor}
      className={`${shell} transition-colors hover:bg-bg-primary`}
    >
      {body}
    </Link>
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
              // biome-ignore lint/suspicious/noArrayIndexKey: the row repeats the same tokens to loop
              key={n}
              type='outline'
              size='large'
              textVariant='code'
              className='h-32 gap-8 rounded-full bg-bg-surface-1 px-12'
            >
              <span
                className='size-10 rounded-full border border-border-primary-light'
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
  { name: 'POST /api/v1/login', status: 'Blocked', color: 'green' },
  { name: 'GET /api/v2/payments', status: 'Critical', color: 'red' },
  { name: 'PUT /api/v1/users/:id', status: 'Monitoring', color: 'slate' },
] as const;

/** A pattern in miniature: filters above a list of entities, each with its status. */
function EntityList() {
  return (
    <div className='flex w-full max-w-[340px] flex-col gap-8'>
      <div className='flex items-center gap-8'>
        <Badge type='outline' size='large'>
          Status: any
        </Badge>
        <Badge type='outline' size='large'>
          Last 24 hours
        </Badge>
      </div>
      <div className='flex flex-col rounded-12 border border-border-primary-light bg-bg-surface-1'>
        {ENTITIES.map(entity => (
          <div
            key={entity.name}
            className='flex items-center justify-between gap-16 border-b border-border-primary-light px-12 py-8 last:border-b-0'
          >
            <span className='font-mono text-xs text-text-primary'>{entity.name}</span>
            <Badge color={entity.color}>{entity.status}</Badge>
          </div>
        ))}
      </div>
    </div>
  );
}

/** Generative UI in one exchange: a request in words, real components back. */
function GeneratedReply() {
  return (
    <div className='flex w-full max-w-[460px] flex-col gap-12'>
      <UserMessage>
        <UserMessageBubble>Block the IP behind the login attack</UserMessageBubble>
      </UserMessage>
      <div className='flex flex-col gap-12 rounded-12 border border-border-primary-light bg-bg-surface-1 p-16'>
        <div className='flex items-center gap-8'>
          <span className='text-sm font-medium text-text-primary'>Block 203.0.113.7</span>
          <Badge color='red'>3,400 requests</Badge>
        </div>
        <span className='text-sm text-text-secondary'>
          Credential stuffing on /api/v1/login in the last ten minutes.
        </span>
        <div className='flex gap-8'>
          <Button size='small'>Block for 1 hour</Button>
          <Button size='small' variant='secondary' color='neutral'>
            Dismiss
          </Button>
        </div>
      </div>
    </div>
  );
}

const live = (node: () => ReactNode) => <BrowserOnly fallback={null}>{node}</BrowserOnly>;

const TEMPLATE_NAMES = (import.meta.env.TEMPLATES ?? []).map(t => t.title);

export function LandingBento() {
  return (
    <div className='mx-auto flex w-full max-w-[1344px] flex-col gap-16 px-48 pb-32 max-sm:px-16'>
      <div className='grid grid-cols-12 gap-16'>
        <Card
          className='col-span-7 min-h-[420px] max-lg:col-span-12'
          anchor='Components and AI'
          title='Over 110 components'
          text='Accessible React components with dark mode, test ids and analytics hooks built in.'
          href='/components/'
        >
          <div className='flex flex-wrap items-center justify-center gap-12'>
            <Button>Create rule</Button>
            <Button variant='secondary' color='neutral'>
              Cancel
            </Button>
            <Badge color='red'>Critical</Badge>
            <Badge color='green'>Blocked</Badge>
            <Badge>Monitoring</Badge>
            <Switch defaultChecked>
              <SwitchControl />
              <SwitchLabel>Blocking mode</SwitchLabel>
            </Switch>
          </div>
        </Card>
        <Card
          className='col-span-5 min-h-[420px] max-lg:col-span-12'
          title='A design system your agent can use'
          text='An MCP server, llms.txt and a Claude Design export: components, tokens and guidelines as agent-ready context.'
          href='/ai/'
        >
          <div className='w-full max-w-[380px]'>
            <CodeSnippetRoot code='npx -y @wallarm-org/mcp' language='bash'>
              <CodeSnippetContent>
                <CodeSnippetCode />
              </CodeSnippetContent>
            </CodeSnippetRoot>
          </div>
        </Card>
        <LandingBoard />
        <LandingStatement />
      </div>
      {/* The bento proper. Twelve columns, rows at least 224px tall; a card takes its place by
          the order it is written in, so on a narrow screen they simply stack. */}
      <div className='grid grid-cols-12 gap-16 lg:auto-rows-[minmax(224px,auto)]'>
        <Card
          className='col-span-12 lg:col-span-4 lg:row-span-2'
          anchor='Charts and templates'
          title='Charts that read at a glance'
          text='Metric, line, area, bar, funnel and pie from one family, with the same hover, legend and loading states.'
          href='/components/simple-charts'
        >
          <div className='w-[400px] [zoom:0.84] max-sm:[zoom:0.7]'>
            {live(() => (
              <LoadedStory
                load={() =>
                  import(
                    '../../../../packages/design-system/src/components/SimpleCharts/Metric/Metric.stories'
                  )
                }
                name='Sparkline'
              />
            ))}
          </div>
        </Card>
        <Card
          className='col-span-12 lg:col-span-4'
          title='Templates ready to ship'
          text='Whole product screens assembled from the system. Copy one, swap the data, ship.'
          href='/templates/'
        >
          <div className='flex max-w-[520px] flex-wrap justify-center gap-6'>
            {TEMPLATE_NAMES.map(name => (
              <Badge key={name}>{name}</Badge>
            ))}
          </div>
        </Card>
        <Card
          className='col-span-12 lg:col-span-4 lg:row-span-2'
          title='Generative UI'
          text='A catalog an agent can render from: describe a screen, get real components.'
          href='/ai/generative-ui-playground'
        >
          <GeneratedReply />
        </Card>
        {/* The nameplate in the middle of the bento: the logo on a drafting sheet, in the black of
            the footer. The caption is set to the width of the logo; the guides show it. */}
        <div
          data-theme='dark'
          className='landing-nameplate col-span-12 min-h-[224px] rounded-24 lg:col-span-4'
        >
          <div aria-hidden className='landing-nameplate-sheet'>
            <span />
            <span />
            <span />
            <span />
          </div>
          <div className='landing-nameplate-clip'>
            <span aria-hidden className='landing-nameplate-note top-12 left-12'>
              WDS / sheet 01
            </span>
            <span aria-hidden className='landing-nameplate-note right-12 bottom-12'>
              scale 1:1
            </span>
            <div className='landing-nameplate-mark rp-not-doc'>
              <Logo type='full' size='lg' color='full-white' className='h-[28px]' />
              <span className='landing-nameplate-caption'>design system</span>
            </div>
          </div>
        </div>
        <Card
          className='col-span-12 lg:col-span-7'
          anchor='Patterns and foundations'
          title='Foundations'
          href='/foundations/'
        >
          <TokenRows />
        </Card>
        <Card className='col-span-12 lg:col-span-5' title='Patterns' href='/patterns/'>
          <EntityList />
        </Card>
        {/* Placeholders: cards kept empty on purpose, to be filled as the page finds its story. */}
        <Card
          className='col-span-12 lg:col-span-5'
          title='Lorem ipsum'
          text='Dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor.'
        />
        <Card
          className='col-span-12 lg:col-span-7'
          title='Lorem ipsum dolor'
          text='Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip.'
        />
      </div>
      {/* The closing card: one more way in before the footer, for whoever scrolled this far. */}
      <div
        data-anchor='Get started'
        className='mt-16 flex flex-col items-center gap-24 rounded-24 border border-border-primary-light bg-bg-light-primary px-32 py-96 text-center max-sm:px-24 max-sm:py-64'
      >
        <p className='m-0 max-w-[720px] font-sans-display text-5xl leading-[1.1] font-medium tracking-tight text-text-primary max-md:text-3xl'>
          Discover the full Wallarm design system
        </p>
        <p className='m-0 max-w-[520px] text-base text-text-secondary'>
          Browse 110+ components, start from a ready template and keep every screen in one language.
        </p>
        <div className='rp-not-doc flex flex-wrap justify-center gap-8'>
          <Button size='large' asChild>
            <Link href={withBase('/get-started/')}>Get started</Link>
          </Button>
          <Button variant='secondary' color='neutral' size='large' asChild>
            <Link href={withBase('/components/')}>Browse components</Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
