import type { Meta, StoryFn } from 'storybook-react-rsbuild';

import { Alert, AlertContent, AlertDescription, AlertTitle } from '../components/Alert';
import { InlineCodeSnippet } from '../components/CodeSnippet/InlineCodeSnippet';
import { typesetCopy, typesetEndpoints } from './typesetFixture';

const meta = {
  title: 'Typography/Typeset',
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component:
          'Running-text utilities for bare HTML from Markdown or a CMS. Components keep their own styles. Sanitize untrusted HTML before rendering it.',
      },
    },
  },
} satisfies Meta;

export default meta;

/** Bare headings, paragraphs and native lists share a readable rhythm. */
export const Basic: StoryFn = () => (
  <article className='typeset' data-testid='typeset'>
    <h1>{typesetCopy.title}</h1>
    <p>{typesetCopy.intro}</p>
    <h2>Start with a question</h2>
    <p>{typesetCopy.detail}</p>
    <p>Review the following signals:</p>
    <ul className='list-disc' data-testid='typeset-list'>
      <li>Traffic volume and response codes</li>
      <li>Endpoints that handle sensitive data</li>
      <li>Changes after a deployment</li>
    </ul>
    <h3>Share the evidence</h3>
    <p>
      Read the{' '}
      <a href='#report' data-testid='typeset-link'>
        report checklist
      </a>{' '}
      before sharing.
    </p>
    <blockquote>
      <p>{typesetCopy.quote}</p>
    </blockquote>
  </article>
);

/** The compact preset changes variables only, for a narrow reading column. */
export const Compact: StoryFn = () => (
  <article className='typeset max-w-444 typeset-compact' data-testid='typeset'>
    <h1>{typesetCopy.title}</h1>
    <p>{typesetCopy.intro}</p>
    <h2>Start with a question</h2>
    <p>{typesetCopy.detail}</p>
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
      <p>{typesetCopy.quote}</p>
    </blockquote>
  </article>
);

/** Fallback styling for semantic HTML, including inline code and a plain table. */
export const Elements: StoryFn = () => (
  <article className='typeset' data-testid='typeset'>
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
        <p>{typesetCopy.quote}</p>
      </blockquote>
      <figcaption>Investigation notes</figcaption>
    </figure>
    <table data-testid='typeset-table'>
      <caption>Requests by endpoint</caption>
      <thead>
        <tr>
          <th>Endpoint</th>
          <th align='right'>Requests</th>
        </tr>
      </thead>
      <tbody>
        {typesetEndpoints.map(row => (
          <tr key={row.path}>
            <td>{row.path}</td>
            <td align='right'>{row.requests}</td>
          </tr>
        ))}
      </tbody>
    </table>
  </article>
);

/** Components opt out via data-slot; data-not-typeset excludes a custom subtree. A nested typeset root can opt back in. */
export const WithComponents: StoryFn = () => (
  <article className='typeset' data-testid='typeset'>
    <h2>Investigation summary</h2>
    <p>{typesetCopy.intro}</p>
    <Alert data-testid='typeset-alert'>
      <AlertContent>
        <AlertTitle>New endpoints found</AlertTitle>
        <AlertDescription>Review ownership before changing the policy.</AlertDescription>
      </AlertContent>
    </Alert>
    <p>
      Inspect <InlineCodeSnippet code='/api/v1/accounts' /> for more details.
    </p>
    <div
      data-not-typeset
      className='rounded-8 border border-border-primary p-16 text-xs leading-xs'
      data-testid='typeset-opt-out'
    >
      <p data-testid='typeset-opt-out-text'>This custom block keeps its own rhythm.</p>
    </div>
    <section data-slot='article' className='typeset typeset-compact' data-testid='typeset-nested'>
      <h3 data-testid='typeset-nested-heading'>Related evidence</h3>
      <p>Nested running text remains styled.</p>
    </section>
    <p className='mt-0 text-xs' data-testid='typeset-override'>
      Element utilities override the article defaults.
    </p>
  </article>
);
WithComponents.storyName = 'With Components';

/** A named, keyboard-focusable region preserves table semantics. Add scroll-fade-x for the shared edge fade. */
export const ScrollingTable: StoryFn = () => (
  <article className='typeset max-w-444' data-testid='typeset'>
    <h2>Endpoint inventory</h2>
    <p>Scroll horizontally to compare ownership and response times.</p>
    <div
      className='scroll-fade-x typeset-scroll'
      role='region'
      aria-label='Endpoint inventory'
      // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- Native overflow regions need a keyboard focus stop to scroll in Safari.
      tabIndex={0}
      data-testid='typeset-scroll'
    >
      <table data-testid='typeset-table'>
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
          {typesetEndpoints.map(row => (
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
    </div>
  </article>
);
ScrollingTable.storyName = 'Scrolling Table';
