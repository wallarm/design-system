import { type InputHintKind, type InputHints, inputHints } from '@wallarm-org/behaviors';
import { FieldLabel, FieldRoot } from '@wallarm-org/behaviors/react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';

import {
  cn,
  fieldDescriptionClasses,
  fieldLabelClasses,
  fieldRecipe,
  inputRecipe,
  listPanelClasses,
  textareaHeightRecipe,
  textareaPaddingRecipe,
} from '../../../../recipes';

// The fields of the "inputHints" page: DS inputs that spread `inputHints`, each with the
// attributes it put on the element written under it.

const meta = {
  title: 'Behaviors/Examples/Behaviors/Focus and keys/inputHints',
  component: FieldRoot,
  tags: ['!dev', '!autodocs'],
} satisfies Meta<typeof FieldRoot>;

export default meta;

const column = 'flex w-360 flex-col items-stretch gap-16';
const field = fieldRecipe({ orientation: 'vertical' });
const input = inputRecipe({ error: false, size: 'default' });
const attrs = cn(fieldDescriptionClasses, 'font-mono break-all');
const frame = cn(listPanelClasses, 'max-w-full overflow-x-auto');
const table = 'w-full border-collapse text-sm';
const head = 'px-12 py-8 text-start font-mono font-medium text-text-secondary whitespace-nowrap';
const cell =
  'border-t border-border-primary px-12 py-6 font-mono text-text-primary whitespace-nowrap';

/** The attributes as the DOM spells them: React writes `inputMode` as `inputmode`. */
const describe = (hints: InputHints) =>
  Object.entries(hints)
    .map(([name, value]) => `${name.toLowerCase()}="${value}"`)
    .join(' ');

const SIGN_IN = [
  { id: 'email', label: 'Email', hints: inputHints('email', { enter: 'next' }) },
  { id: 'phone', label: 'Phone', hints: inputHints('tel', { enter: 'next' }) },
  { id: 'code', label: 'One-time code', hints: inputHints('one-time-code', { enter: 'done' }) },
  { id: 'search', label: 'Search', hints: inputHints('search') },
];

/** Each field spreads `inputHints` for its kind, and the line under it lists the attributes it got. Email, Phone and One-time code say what to autofill and turn off capitals and corrections where the value is exact. On a phone, focus each field: Email opens keys with @, Phone and One-time code open a number pad, and Search labels the Return key Search. */
export const Fields: StoryFn<typeof meta> = () => (
  <div className={column} data-testid='input-hints-fields'>
    {SIGN_IN.map(item => (
      <FieldRoot key={item.id} className={field} data-testid={`input-hints-${item.id}`}>
        <FieldLabel className={fieldLabelClasses}>{item.label}</FieldLabel>
        <input className={input} {...item.hints} />
        <code className={attrs}>{describe(item.hints)}</code>
      </FieldRoot>
    ))}
  </div>
);

const WALLARM = [
  { id: 'ip', label: 'Origin IP', hints: inputHints('ip', { enter: 'next' }) },
  { id: 'domain', label: 'Domain', hints: inputHints('domain', { enter: 'next' }) },
  { id: 'token', label: 'API token', hints: inputHints('api-token', { enter: 'done' }) },
];

/** Origin IP, Domain and API token keep what you type exactly: no autofill, capitals, corrections or spelling marks. Domain opens the keys for an address. API token also carries `data-agent-secret`, so an agent reads its value as "[redacted]". */
export const WallarmKinds: StoryFn<typeof meta> = () => (
  <div className={column} data-testid='input-hints-wallarm'>
    {WALLARM.map(item => (
      <FieldRoot key={item.id} className={field} data-testid={`input-hints-${item.id}`}>
        <FieldLabel className={fieldLabelClasses}>{item.label}</FieldLabel>
        <input className={input} {...item.hints} />
        <code className={attrs}>{describe(item.hints)}</code>
      </FieldRoot>
    ))}
  </div>
);

const CONTACT = [
  { id: 'name', label: 'Full name', hints: inputHints('name', { enter: 'next' }) },
  { id: 'email', label: 'Email', hints: inputHints('email', { enter: 'next' }) },
  { id: 'tel', label: 'Phone', hints: inputHints('tel', { enter: 'next' }) },
  {
    id: 'street',
    label: 'Street',
    hints: { ...inputHints('name', { enter: 'next' }), autoComplete: 'street-address' },
  },
  {
    id: 'city',
    label: 'City',
    hints: { ...inputHints('name', { enter: 'next' }), autoComplete: 'address-level2' },
  },
  { id: 'postal', label: 'Postal code', hints: inputHints('postal-code', { enter: 'next' }) },
];

const notesHints = inputHints('message', { enter: 'enter' });
const textarea = cn(
  input,
  textareaPaddingRecipe({ size: 'default' }),
  textareaHeightRecipe({ size: 'default' }),
);

/** A delivery form autofill can complete. Fill it by hand or with your browser's autofill. Street and City have no kind, so they start from 'name', which capitalizes each word, and set `autoComplete` after the spread. Notes is a 'message' with `enter: 'enter'`, because Return adds a line there. */
export const Contact: StoryFn<typeof meta> = () => (
  <div className={column} data-testid='input-hints-contact'>
    {CONTACT.map(item => (
      <FieldRoot key={item.id} className={field} data-testid={`input-hints-contact-${item.id}`}>
        <FieldLabel className={fieldLabelClasses}>{item.label}</FieldLabel>
        <input className={input} {...item.hints} />
        <code className={attrs}>{describe(item.hints)}</code>
      </FieldRoot>
    ))}
    <FieldRoot className={field} data-testid='input-hints-contact-notes'>
      <FieldLabel className={fieldLabelClasses}>Notes for the courier</FieldLabel>
      <textarea className={textarea} {...notesHints} />
      <code className={attrs}>{describe(notesHints)}</code>
    </FieldRoot>
  </div>
);

const KINDS: InputHintKind[] = [
  'search',
  'email',
  'tel',
  'url',
  'one-time-code',
  'numeric',
  'decimal',
  'name',
  'username',
  'current-password',
  'new-password',
  'postal-code',
  'message',
  'ip',
  'cidr',
  'domain',
  'regex',
  'header',
  'api-token',
];

const COLUMNS = [
  'inputMode',
  'enterKeyHint',
  'autoComplete',
  'autoCapitalize',
  'autoCorrect',
  'spellCheck',
  'data-agent-secret',
] as const;

/** `data-agent-secret` is an empty string, so it's written as `""` to show up. */
const show = (value: string | undefined) => (value === '' ? '""' : value);

const ROWS = KINDS.map(kind => ({ kind, hints: inputHints(kind) }));

/** Every kind, with what `inputHints(kind)` returns for it, called as the page renders. An empty cell means the attribute is left out, and the browser decides. */
export const Kinds: StoryFn<typeof meta> = () => (
  <div className={frame} data-testid='input-hints-kinds'>
    <table className={table}>
      <thead>
        <tr>
          <th className={head}>kind</th>
          {COLUMNS.map(column => (
            <th key={column} className={head}>
              {column}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {ROWS.map(row => (
          <tr key={row.kind}>
            <td className={cell}>{row.kind}</td>
            {COLUMNS.map(column => (
              <td key={column} className={cell}>
                {show(row.hints[column])}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  </div>
);
