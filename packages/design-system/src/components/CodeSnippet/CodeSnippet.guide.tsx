// Do / Don't instances for the docs site (CodeSnippet.guide.md). Not stories and not published.
import { CodeSnippetCode } from './CodeSnippetCode';
import { CodeSnippetContent } from './CodeSnippetContent';
import { CodeSnippetRoot } from './CodeSnippetRoot';

export const OneMarkedLine = () => (
  <div className='w-320'>
    <CodeSnippetRoot
      code={'GET /search?q=1 OR 1=1 HTTP/1.1\nHost: api.example.com\nAccept: application/json'}
      lines={{ 1: { color: 'danger' } }}
    >
      <CodeSnippetContent>
        <CodeSnippetCode />
      </CodeSnippetContent>
    </CodeSnippetRoot>
  </div>
);

export const EveryLineMarked = () => (
  <div className='w-320'>
    <CodeSnippetRoot
      code={'GET /search?q=1 OR 1=1 HTTP/1.1\nHost: api.example.com\nAccept: application/json'}
      lines={{ 1: { color: 'danger' }, 2: { color: 'danger' }, 3: { color: 'danger' } }}
    >
      <CodeSnippetContent>
        <CodeSnippetCode />
      </CodeSnippetContent>
    </CodeSnippetRoot>
  </div>
);
