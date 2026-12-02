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
import { Switch, SwitchControl, SwitchLabel } from '@wallarm-org/design-system/Switch';
import { LoadedStory } from '../components/StoryPreview';

interface CardProps {
  className?: string;
  title: string;
  text: string;
  href: string;
  children?: ReactNode;
}

function Card({ className = '', title, text, href, children }: CardProps) {
  return (
    <Link
      href={withBase(href)}
      className={`landing-card group flex flex-col justify-between gap-24 overflow-hidden rounded-24 bg-bg-light-primary p-32 no-underline transition-colors hover:bg-bg-primary max-sm:p-24 ${className}`}
    >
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
        <span className='max-w-[440px] text-base text-text-secondary'>{text}</span>
        <span className='mt-8 inline-flex items-center gap-4 text-sm font-medium text-text-primary'>
          Explore
          <ArrowRight size='sm' className='transition-transform group-hover:translate-x-4' />
        </span>
      </div>
    </Link>
  );
}

const live = (node: () => ReactNode) => <BrowserOnly fallback={null}>{node}</BrowserOnly>;

const TEMPLATE_NAMES = (import.meta.env.TEMPLATES ?? []).map(t => t.title);

export function LandingBento() {
  return (
    <div className='mx-auto flex w-full max-w-[1344px] flex-col gap-16 px-48 pb-96 max-sm:px-16'>
      <div className='grid grid-cols-12 gap-16'>
        <Card
          className='col-span-7 min-h-[420px] max-lg:col-span-12'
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
        <div className='col-span-12 flex flex-col gap-24 px-32 py-96 max-sm:px-8 max-sm:py-48'>
          <p className='m-0 font-sans-display text-6xl leading-[1.05] font-medium tracking-tight text-text-primary max-md:text-4xl'>
            Start anywhere.
            <br />
            Change anything.
            <br />
            <span className='text-text-secondary'>Ship it secure.</span>
          </p>
          <p className='m-0 max-w-[560px] text-lg text-text-secondary'>
            The React components, tokens and AI tooling behind every Wallarm product. Built for
            dense security screens, readable at a glance, ready for agents.
          </p>
        </div>
        <Card
          className='col-span-5 min-h-[380px] max-lg:col-span-12'
          title='Charts that read at a glance'
          text='Metric, line, area, bar, funnel and pie from one family, with the same hover, legend and loading states.'
          href='/components/simple-charts'
        >
          <div className='w-[400px] max-sm:[zoom:0.7]'>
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
          className='col-span-7 min-h-[380px] max-lg:col-span-12'
          title='Templates ready to ship'
          text='Whole product screens assembled from the system. Copy one, swap the data, ship.'
          href='/templates/'
        >
          <div className='flex max-w-[520px] flex-wrap justify-center gap-8'>
            {TEMPLATE_NAMES.map(name => (
              <Badge key={name}>{name}</Badge>
            ))}
          </div>
        </Card>
        <Card
          className='col-span-4 max-lg:col-span-12'
          title='Patterns'
          text='How components combine into screens: tables, drawers, forms, filters, feedback.'
          href='/patterns/'
        />
        <Card
          className='col-span-4 max-lg:col-span-12'
          title='Foundations'
          text='Tokens for color, type, spacing, radius, elevation and focus.'
          href='/foundations/'
        />
        <Card
          className='col-span-4 max-lg:col-span-12'
          title='Generative UI'
          text='A catalog an agent can render from: describe a screen, get real components.'
          href='/ai/generative-ui-playground'
        />
      </div>
    </div>
  );
}
