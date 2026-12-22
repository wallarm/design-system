import {
  CodeSnippetAdapterProvider,
  CodeSnippetCode,
  CodeSnippetContent,
  CodeSnippetRoot,
  InlineCodeSnippet,
  loadPrismAdapter,
} from '@wallarm-org/design-system/CodeSnippet';

import { FoundationPairs, type Pair } from './FoundationPairs';

const RULE = `{
  "action": "block",
  "attack": "sqli",
  "enabled": true
}`;

const TEXT = 'm-0 w-[248px] text-sm text-text-primary';

function Block({ code, language }: { code: string; language: string }) {
  return (
    <div className='w-[248px]'>
      <CodeSnippetRoot code={code} language={language}>
        <CodeSnippetContent>
          <CodeSnippetCode />
        </CodeSnippetContent>
      </CodeSnippetRoot>
    </div>
  );
}

const PAIRS: Pair[] = [
  {
    title: 'Name the language',
    do: {
      caption: 'With a language set, keys, strings and values are told apart at a glance.',
      example: (
        <CodeSnippetAdapterProvider adapter={loadPrismAdapter}>
          <Block code={RULE} language='json' />
        </CodeSnippetAdapterProvider>
      ),
    },
    dont: {
      caption: 'Without one the block is plain text: the reader parses it alone.',
      example: <Block code={RULE} language='text' />,
    },
  },
  {
    title: 'A name in a sentence stays in the sentence',
    do: {
      caption: 'Inline code keeps the line: the name reads as part of the instruction.',
      example: (
        <p className={TEXT}>
          Set <InlineCodeSnippet code='mode' size='sm' copyable={false} /> to{' '}
          <InlineCodeSnippet code='block' size='sm' copyable={false} /> to stop the attack.
        </p>
      ),
    },
    dont: {
      caption: 'A block for one word breaks the sentence in three.',
      example: (
        <div className='flex flex-col gap-8'>
          <p className={TEXT}>Set</p>
          <Block code='mode' language='text' />
          <p className={TEXT}>to block to stop the attack.</p>
        </div>
      ),
    },
  },
];

/** The code rules that are easier to see than to read, as Do / Don't pairs. */
export function CodePairs() {
  return <FoundationPairs slot='code-pairs' pairs={PAIRS} />;
}

CodePairs.displayName = 'CodePairs';

// Rspress injects markdown.globalComponents as default imports.
export default CodePairs;
