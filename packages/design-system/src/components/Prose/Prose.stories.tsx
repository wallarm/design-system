import type { Meta, StoryFn } from 'storybook-react-rsbuild';

import { Alert, AlertContent, AlertDescription, AlertTitle } from '../Alert';
import { InlineCodeSnippet } from '../CodeSnippet/InlineCodeSnippet';
import { proseCopy, proseEndpoints } from './mocks';
import { Prose } from './Prose';
import { ProseScroll } from './ProseScroll';

const meta = {
  title: 'Typography/Prose',
  component: Prose,
  subcomponents: { ProseScroll },
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component:
          'Typography for markup that cannot carry classes, such as rendered Markdown or CMS HTML. Wrap it once and headings, paragraphs, lists, tables, quotes and inline code are styled by element. Components inside keep their own styles. Sanitize untrusted HTML before rendering it.',
      },
    },
  },
  argTypes: {
    size: { control: 'inline-radio', options: ['default', 'compact'] },
    asChild: { control: false },
  },
} satisfies Meta<typeof Prose>;

export default meta;

/** Bare headings, paragraphs and native lists share a readable rhythm. */
export const Basic: StoryFn = () => (
  <Prose data-testid='prose'>
    <h1>{proseCopy.title}</h1>
    <p>{proseCopy.intro}</p>
    <h2>Start with a question</h2>
    <p>{proseCopy.detail}</p>
    <p>Review the following signals:</p>
    <ul className='list-disc' data-testid='prose-list'>
      <li>Traffic volume and response codes</li>
      <li>Endpoints that handle sensitive data</li>
      <li>Changes after a deployment</li>
    </ul>
    <h3>Share the evidence</h3>
    <p>
      Read the{' '}
      <a href='#report' data-testid='prose-link'>
        report checklist
      </a>{' '}
      before sharing.
    </p>
    <blockquote>
      <p>{proseCopy.quote}</p>
    </blockquote>
  </Prose>
);

/** The compact size tightens the gaps and flattens the headings for a narrow reading column. */
export const Compact: StoryFn = () => (
  <Prose size='compact' className='max-w-444' data-testid='prose'>
    <h1>{proseCopy.title}</h1>
    <p>{proseCopy.intro}</p>
    <h2>Start with a question</h2>
    <p>{proseCopy.detail}</p>
    <p>Review the following signals:</p>
    <ul>
      <li>Traffic volume and response codes</li>
      <li>Endpoints that handle sensitive data</li>
      <li>Changes after a deployment</li>
    </ul>
    <h3>Share the evidence</h3>
    <p>
      Read the <a href='#report'>report checklist</a> before sharing.
    </p>
    <blockquote>
      <p>{proseCopy.quote}</p>
    </blockquote>
  </Prose>
);

/** Fallback styling for semantic HTML, including inline code and a plain table. */
export const Elements: StoryFn = () => (
  <Prose data-testid='prose'>
    <h1>HTML reference</h1>
    <h2>Text and lists</h2>
    <h3>Inline formatting</h3>
    <p>
      <strong>Important</strong> and <b>emphasized weight</b>, <em>emphasis</em>,{' '}
      <small>small print</small>, H<sub>2</sub>O and x<sup>2</sup>.
    </p>
    <p>
      Inspect <code>/api/v1/accounts</code> with <kbd>Enter</kbd>.
    </p>
    <h4>Ordered steps</h4>
    <ol>
      <li>
        Choose an endpoint
        <ul>
          <li>Include related endpoints</li>
        </ul>
      </li>
      <li>Review requests</li>
    </ol>
    <h5>Definitions</h5>
    <dl>
      <dt>Endpoint</dt>
      <dd>
        <p>A path and HTTP method.</p>
      </dd>
    </dl>
    <h6>Source</h6>
    <pre>
      <code>{'GET /api/v1/accounts\nAccept: application/json'}</code>
    </pre>
    <hr />
    <figure>
      <blockquote>
        <p>{proseCopy.quote}</p>
      </blockquote>
      <figcaption>Investigation notes</figcaption>
    </figure>
    <table data-testid='prose-table'>
      <caption>Requests by endpoint</caption>
      <thead>
        <tr>
          <th>Endpoint</th>
          <th align='right'>Requests</th>
        </tr>
      </thead>
      <tbody>
        {proseEndpoints.map(row => (
          <tr key={row.path}>
            <td>{row.path}</td>
            <td align='right'>{row.requests}</td>
          </tr>
        ))}
      </tbody>
    </table>
  </Prose>
);

/** Components keep their own styles; data-not-prose excludes a custom subtree. A nested Prose styles its own text, here on a section through asChild. */
export const WithComponents: StoryFn = () => (
  <Prose data-testid='prose'>
    <h2>Investigation summary</h2>
    <p>{proseCopy.intro}</p>
    <Alert data-testid='prose-alert'>
      <AlertContent>
        <AlertTitle>New endpoints found</AlertTitle>
        <AlertDescription>Review ownership before changing the policy.</AlertDescription>
      </AlertContent>
    </Alert>
    <p>
      Inspect <InlineCodeSnippet code='/api/v1/accounts' /> for more details.
    </p>
    <div
      data-not-prose
      className='rounded-8 border border-border-primary p-16 text-xs leading-xs'
      data-testid='prose-opt-out'
    >
      <p data-testid='prose-opt-out-text'>This custom block keeps its own rhythm.</p>
    </div>
    <Prose asChild size='compact' data-testid='prose-nested'>
      <section>
        <h3 data-testid='prose-nested-heading'>Related evidence</h3>
        <p>Nested running text remains styled.</p>
      </section>
    </Prose>
    <p className='mt-0 text-xs' data-testid='prose-override'>
      Element utilities override the Prose defaults.
    </p>
  </Prose>
);
WithComponents.storyName = 'With Components';

/** ProseScroll is a keyboard-focusable region with the shared edge fade; name it with aria-label. The table keeps its semantics. */
export const ScrollingTable: StoryFn = () => (
  <Prose className='max-w-444' data-testid='prose'>
    <h2>Endpoint inventory</h2>
    <p>Scroll horizontally to compare ownership and response times.</p>
    <ProseScroll aria-label='Endpoint inventory'>
      <table data-testid='prose-table'>
        <thead>
          <tr>
            <th>Endpoint</th>
            <th>Method</th>
            <th>Requests</th>
            <th>Latency</th>
            <th>Owner</th>
            <th>Status</th>
          </tr>
        </thead>
        <tbody>
          {proseEndpoints.map(row => (
            <tr key={row.path}>
              <td>{row.path}</td>
              <td>{row.method}</td>
              <td>{row.requests}</td>
              <td>{row.latency}</td>
              <td>{row.owner}</td>
              <td>{row.status}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </ProseScroll>
  </Prose>
);
ScrollingTable.storyName = 'Scrolling Table';
