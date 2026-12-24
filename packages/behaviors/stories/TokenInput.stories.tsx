import { type ChangeEvent, type SubmitEvent, useState } from 'react';

import {
  createController,
  type FilterField,
  filterCodec,
  filterToken,
  filterTokenParts,
  type Token,
  type TokenDeletion,
  type TokenInputApi,
  type TokenInputValue,
  type TokenInputValueChangeDetails,
  toText,
} from '@wallarm-org/behaviors';
import {
  TokenInputEditor,
  TokenInputFormInput,
  TokenInputRoot,
  TokenInputToken,
  TokenInputTokenRemove,
} from '@wallarm-org/behaviors/react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';

import { X } from './icons';

const meta = {
  title: 'Behaviors/Primitives/TokenInput',
  component: TokenInputRoot,
  parameters: { layout: 'centered' },
} satisfies Meta<typeof TokenInputRoot>;

export default meta;

const MENTIONS: TokenInputValue = [
  'Ask ',
  { type: 'mention', value: 'ada', label: 'Ada' },
  ' to review ',
  { type: 'file', value: 'rules/waf.yaml', label: 'waf.yaml' },
];

/** Click at the end of the prompt and press Left Arrow: the caret steps over waf.yaml in one press. Click at the end again and press Backspace: waf.yaml goes whole, and Ctrl+Z (Cmd+Z on a Mac) brings it back. Click a token's × to remove it with the mouse. */
export const Mentions: StoryFn<typeof meta> = () => (
  <TokenInputRoot
    data-testid='token-input'
    defaultValue={MENTIONS}
    renderToken={token => (
      <TokenInputToken>
        {token.type === 'mention' ? '@' : ''}
        {token.label}
        <TokenInputTokenRemove>
          <X />
        </TokenInputTokenRemove>
      </TokenInputToken>
    )}
  >
    <TokenInputEditor aria-label='Prompt' placeholder='Ask anything…' />
  </TokenInputRoot>
);

/** Type a message and press Enter: it adds a line. Press Ctrl+Enter (Cmd+Enter on a Mac): `onSubmit` gets the value and the line below shows it as codec text. */
export const Submit: StoryFn<typeof meta> = () => {
  const [sent, setSent] = useState('');

  const handleSubmit = (value: TokenInputValue) => setSent(toText(value));

  return (
    <TokenInputRoot
      data-testid='token-input'
      submitShortcut='mod+enter'
      onSubmit={handleSubmit}
      renderToken={token => (
        <TokenInputToken>
          {token.type === 'mention' ? '@' : ''}
          {token.label}
          <TokenInputTokenRemove>
            <X />
          </TokenInputTokenRemove>
        </TokenInputToken>
      )}
    >
      <TokenInputEditor aria-label='Message' placeholder='Write a message…' />
      <output data-testid='token-input-sent'>{sent ? `Sent: ${sent}` : 'Nothing sent yet'}</output>
    </TokenInputRoot>
  );
};

const FILTER_FIELDS: FilterField[] = [
  { name: 'status', label: 'Status', type: 'enum', options: ['active', 'blocked'] },
  { name: 'code', label: 'Code', type: 'integer', operators: ['=', '!=', '>', '<'] },
  { name: 'method', label: 'Method', type: 'string', operators: ['=', '!='] },
];
const FILTER_CODEC = filterCodec(FILTER_FIELDS);
const FILTERS: TokenInputValue = [
  filterToken({ field: 'status', operator: '=', value: 'active' }, FILTER_FIELDS),
  ' ',
  filterToken({ field: 'code', operator: '>', value: 'abc' }, FILTER_FIELDS),
  ' ',
];
const fieldLabel = (name: string) => FILTER_FIELDS.find(field => field.name === name)?.label;

/** Code > abc is unresolved, since a code is a whole number, so it shows in red. Paste `status:blocked method!=GET code>400` into the bar: each filter becomes a chip, and the line below prints the query as filter text. */
export const Filters: StoryFn<typeof meta> = () => {
  const [query, setQuery] = useState(toText(FILTERS, FILTER_CODEC));

  const handleValueChange = (value: TokenInputValue) => setQuery(toText(value, FILTER_CODEC));

  return (
    <TokenInputRoot
      data-testid='token-input'
      defaultValue={FILTERS}
      codec={FILTER_CODEC}
      onValueChange={handleValueChange}
      renderToken={token => {
        // A filter chip: its field, operator and value apart. The theme colours an unresolved one.
        const parts = filterTokenParts(token);
        return (
          <TokenInputToken>
            {parts ? (
              <>
                <span>{fieldLabel(parts.field) ?? parts.field}</span>
                <span>{parts.operator}</span>
                <strong>{parts.value}</strong>
              </>
            ) : (
              token.label
            )}
            <TokenInputTokenRemove>
              <X />
            </TokenInputTokenRemove>
          </TokenInputToken>
        );
      }}
    >
      <TokenInputEditor aria-label='Filters' placeholder='field:value' />
      <output data-testid='token-input-query'>{query}</output>
    </TokenInputRoot>
  );
};

const DELETIONS: TokenDeletion[] = ['whole', 'select', 'revert'];

/** Pick how Backspace treats a token, click at the end of the prompt and press Backspace: `whole` removes waf.yaml at once, `select` selects it first and removes it on the second press, `revert` turns it back into its text. The line names the removed tokens. */
export const Deletion: StoryFn<typeof meta> = () => {
  const [deletion, setDeletion] = useState<TokenDeletion>('whole');
  const [removed, setRemoved] = useState('nothing');

  const handlePick = (event: ChangeEvent<HTMLFieldSetElement>) => {
    const { target } = event;
    const picked = DELETIONS.find(
      option => target instanceof HTMLInputElement && option === target.value,
    );
    if (picked) setDeletion(picked);
  };
  const handleValueChange = (_value: TokenInputValue, details: TokenInputValueChangeDetails) => {
    if (details.removed.length) setRemoved(details.removed.map(token => token.label).join(', '));
  };

  return (
    <>
      <fieldset onChange={handlePick}>
        <legend>Backspace on a token</legend>
        {DELETIONS.map(mode => (
          <label key={mode}>
            <input type='radio' name='deletion' value={mode} defaultChecked={mode === 'whole'} />
            {mode}
          </label>
        ))}
      </fieldset>
      <TokenInputRoot
        key={deletion}
        data-testid='token-input-deletion'
        defaultValue={MENTIONS}
        tokenDeletion={deletion}
        onValueChange={handleValueChange}
        renderToken={token => (
          <TokenInputToken>
            {token.type === 'mention' ? '@' : ''}
            {token.label}
            <TokenInputTokenRemove>
              <X />
            </TokenInputTokenRemove>
          </TokenInputToken>
        )}
      >
        <TokenInputEditor aria-label='Prompt' />
      </TokenInputRoot>
      <output data-testid='token-input-removed'>Removed: {removed}</output>
    </>
  );
};

const describeToken = (token: Token) =>
  token.type === 'mention' ? 'person, gets a notification' : 'file in the repository';

/** Select the whole prompt and copy it, then paste it into a plain text field: you get what people read, `Ask Ada to review waf.yaml` (`copy='label'`). A screen reader reads each token with your description (`getTokenDescription`). */
export const CopyLabel: StoryFn<typeof meta> = () => (
  <>
    <TokenInputRoot
      data-testid='token-input-copy'
      defaultValue={MENTIONS}
      copy='label'
      getTokenDescription={describeToken}
      renderToken={token => (
        <TokenInputToken>
          {token.type === 'mention' ? '@' : ''}
          {token.label}
          <TokenInputTokenRemove>
            <X />
          </TokenInputTokenRemove>
        </TokenInputToken>
      )}
    >
      <TokenInputEditor aria-label='Prompt' />
    </TokenInputRoot>
    <input aria-label='Paste here' placeholder='Paste here' />
  </>
);

/** The page owns the value: Add Ada inserts a mention at the end, Clear empties it, and the line counts the tokens. The array goes back as it came, so tokens keep their ids. */
export const Controlled: StoryFn<typeof meta> = () => {
  const [value, setValue] = useState<TokenInputValue>(MENTIONS);
  const [reason, setReason] = useState('—');

  const handleValueChange = (next: TokenInputValue, details: TokenInputValueChangeDetails) => {
    setValue(next);
    setReason(details.reason);
  };
  const handleAdd = () =>
    setValue(current => [...current, ' ', { type: 'mention', value: 'ada', label: 'Ada' }]);
  const handleClear = () => setValue([]);

  const tokens = value.filter(part => typeof part !== 'string').length;

  return (
    <>
      <TokenInputRoot
        data-testid='token-input-controlled'
        value={value}
        onValueChange={handleValueChange}
        renderToken={token => (
          <TokenInputToken>
            {token.type === 'mention' ? '@' : ''}
            {token.label}
            <TokenInputTokenRemove>
              <X />
            </TokenInputTokenRemove>
          </TokenInputToken>
        )}
      >
        <TokenInputEditor aria-label='Prompt' placeholder='Ask anything…' />
      </TokenInputRoot>
      <div>
        <button type='button' onClick={handleAdd}>
          Add Ada
        </button>
        <button type='button' onClick={handleClear}>
          Clear
        </button>
      </div>
      <output data-testid='token-input-count'>
        {tokens} tokens, last change: {reason}
      </output>
    </>
  );
};

const prompt = createController<TokenInputApi>();
const later = (ms: number) => new Promise<void>(resolve => setTimeout(resolve, ms));

/** Press Attach log: a file token joins at the end, pending (`data-pending`) for two seconds while it loads, then ready. Attach broken file: it loads, fails and goes, and a screen reader hears that it couldn't be added. */
export const Loading: StoryFn<typeof meta> = () => {
  const handleAttach = () =>
    prompt.insert(
      { type: 'file', value: 'logs/today.log', label: 'today.log' },
      undefined,
      undefined,
      {
        at: 'end',
        resolve: later(2000),
      },
    );
  const handleBroken = () =>
    prompt.insert(
      { type: 'file', value: 'logs/broken.log', label: 'broken.log' },
      undefined,
      undefined,
      {
        at: 'end',
        resolve: later(1000).then(() => Promise.reject(new Error('Not found'))),
      },
    );

  return (
    <>
      <TokenInputRoot
        data-testid='token-input-loading'
        controller={prompt}
        renderToken={token => (
          <TokenInputToken>
            {token.type === 'mention' ? '@' : ''}
            {token.label}
            <TokenInputTokenRemove>
              <X />
            </TokenInputTokenRemove>
          </TokenInputToken>
        )}
      >
        <TokenInputEditor aria-label='Prompt' placeholder='Attach a file…' />
      </TokenInputRoot>
      <div>
        <button type='button' onClick={handleAttach}>
          Attach log
        </button>
        <button type='button' onClick={handleBroken}>
          Attach broken file
        </button>
      </div>
    </>
  );
};

/** Press Send with the prompt empty: `required` stops the submit. Type something and press Send: the form gets the prompt as codec text from the hidden `TokenInputFormInput`, under `name`. Reset brings back the first value. */
export const InForm: StoryFn<typeof meta> = () => {
  const [sent, setSent] = useState('nothing yet');

  const handleSubmit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    const value = new FormData(event.currentTarget).get('prompt');
    setSent(typeof value === 'string' ? value : '');
  };

  return (
    <form onSubmit={handleSubmit} data-testid='token-input-form'>
      <TokenInputRoot
        name='prompt'
        required
        renderToken={token => (
          <TokenInputToken>
            {token.type === 'mention' ? '@' : ''}
            {token.label}
            <TokenInputTokenRemove>
              <X />
            </TokenInputTokenRemove>
          </TokenInputToken>
        )}
      >
        <TokenInputEditor aria-label='Prompt' placeholder='Ask anything…' />
        <TokenInputFormInput />
      </TokenInputRoot>
      <div>
        <button type='reset'>Reset</button>
        <button type='submit'>Send</button>
      </div>
      <output data-testid='token-input-form-sent'>Sent: {sent}</output>
    </form>
  );
};

/** Disabled: the editor isn't editable and leaves the form. Read-only: it takes focus and you can select and copy, but nothing changes, and the × is gone. */
export const States: StoryFn<typeof meta> = () => (
  <>
    <TokenInputRoot
      data-testid='token-input-disabled'
      disabled
      defaultValue={MENTIONS}
      renderToken={token => (
        <TokenInputToken>
          {token.type === 'mention' ? '@' : ''}
          {token.label}
          <TokenInputTokenRemove>
            <X />
          </TokenInputTokenRemove>
        </TokenInputToken>
      )}
    >
      <TokenInputEditor aria-label='Disabled prompt' />
    </TokenInputRoot>
    <TokenInputRoot
      data-testid='token-input-readonly'
      readOnly
      defaultValue={MENTIONS}
      renderToken={token => (
        <TokenInputToken>
          {token.type === 'mention' ? '@' : ''}
          {token.label}
          <TokenInputTokenRemove>
            <X />
          </TokenInputTokenRemove>
        </TokenInputToken>
      )}
    >
      <TokenInputEditor aria-label='Read-only prompt' />
    </TokenInputRoot>
  </>
);
