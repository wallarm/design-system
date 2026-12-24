import { type ChangeEvent, type KeyboardEvent, type MouseEvent, useRef, useState } from 'react';

import {
  createInputHistory,
  fuzzyFilter,
  isComposing,
  matchRanges,
  matchSegments,
} from '@wallarm-org/behaviors';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';

import {
  cn,
  inputRecipe,
  segmentedControlIndicatorClasses,
  segmentedControlItemClasses,
  segmentedControlRecipe,
  textareaHeightRecipe,
  textareaPaddingRecipe,
} from '../../../../recipes';

const meta = {
  title: 'Behaviors/Examples/Utilities/Text',
  tags: ['!dev', '!autodocs'],
} satisfies Meta;

export default meta;

// An Input over a bordered list, as the DS Command lays out its results.
const column = 'flex w-320 max-w-full flex-col gap-8';
const input = inputRecipe({ error: false, size: 'default' });
const textarea = cn(
  inputRecipe({ error: false, size: 'default' }),
  textareaPaddingRecipe({ size: 'default' }),
  textareaHeightRecipe({ size: 'default' }),
  'resize-none [scrollbar-width:thin]',
);
const list = 'flex flex-col rounded-8 border border-border-primary-light py-4';
const row = 'flex items-center justify-between gap-8 px-12 py-6 text-sm text-text-primary';
// What matched, bold on the row's own background, as Autocomplete's stories mark it.
const label = '[&_mark]:bg-transparent [&_mark]:font-semibold [&_mark]:text-text-primary';
const hint = 'text-xs text-text-secondary tabular-nums';
const empty = 'px-12 py-6 text-sm text-text-secondary';
// The DS SegmentedControl look: the chosen mode wears the indicator's pill.
const modes = segmentedControlRecipe({ fullWidth: false });
const mode = cn(segmentedControlItemClasses, 'hover:text-text-primary');
const modeOn = cn(segmentedControlIndicatorClasses, 'text-text-primary');

const CITIES = [
  'Łódź',
  'Kraków',
  'Zürich',
  'Málaga',
  'São Paulo',
  'Malmö',
  'Reykjavík',
  'Den Haag',
];
const MODES = ['contains', 'startsWith', 'fuzzy'] as const;
type Mode = (typeof MODES)[number];

/** Type `lodz`: Łódź is marked, though you typed no accents. Type `k`: Kraków and Reykjavík are marked. Press startsWith: only Kraków stays marked. Press fuzzy and type `dh`: Den Haag marks D and H. */
export const HighlightMatches: StoryFn = () => {
  const [query, setQuery] = useState('');
  const [current, setCurrent] = useState<Mode>('contains');

  const handleQueryChange = (event: ChangeEvent<HTMLInputElement>) =>
    setQuery(event.currentTarget.value);
  const handleModeClick = (event: MouseEvent<HTMLButtonElement>) => {
    const picked = MODES.find(mode => mode === event.currentTarget.value);
    if (picked) setCurrent(picked);
  };

  return (
    <div data-testid='highlight-matches' className={column}>
      <input
        aria-label='City'
        placeholder='Search cities…'
        className={input}
        value={query}
        onChange={handleQueryChange}
      />
      <div role='group' aria-label='Match mode' className={modes}>
        {MODES.map(name => (
          <button
            key={name}
            type='button'
            value={name}
            aria-pressed={current === name}
            className={cn(mode, current === name && modeOn)}
            onClick={handleModeClick}
          >
            {name}
          </button>
        ))}
      </div>
      <ul aria-label='Cities' className={list}>
        {CITIES.map(city => (
          <li key={city} className={cn(row, label)}>
            <span>
              {matchSegments(city, matchRanges(city, query, current)).map((segment, index) =>
                segment.match ? (
                  // biome-ignore lint/suspicious/noArrayIndexKey: segments are positional
                  <mark key={index}>{segment.text}</mark>
                ) : (
                  // biome-ignore lint/suspicious/noArrayIndexKey: segments are positional
                  <span key={index}>{segment.text}</span>
                ),
              )}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
};

interface Command {
  label: string;
  keywords?: string[];
}

const COMMANDS: Command[] = [
  { label: 'Git push', keywords: ['upload'] },
  { label: 'Settings', keywords: ['preferences'] },
  { label: 'Open settings' },
  { label: 'Block IP address', keywords: ['deny', 'ban'] },
  { label: 'Résumé scan' },
];

/** Type `set`: Settings ranks above Open settings, and Git push drops out. Type `gp`: only Git push stays, with G and P marked. Type `ban`: Block IP address stays through its keyword, with no letters marked. Type `resu`: Résumé scan matches, though you typed no accents. */
export const RankCommands: StoryFn = () => {
  const [query, setQuery] = useState('');

  const handleQueryChange = (event: ChangeEvent<HTMLInputElement>) =>
    setQuery(event.currentTarget.value);

  const ranked = COMMANDS.map(command => ({ command, score: fuzzyFilter(command, query) }))
    .filter(entry => entry.score > 0)
    .sort((a, b) => b.score - a.score);

  return (
    <div data-testid='rank-commands' className={column}>
      <input
        aria-label='Command'
        placeholder='Type a command…'
        className={input}
        value={query}
        onChange={handleQueryChange}
      />
      <ul aria-label='Commands' className={list}>
        {ranked.map(({ command, score }) => (
          <li key={command.label} className={cn(row, label)}>
            <span>
              {matchSegments(command.label, matchRanges(command.label, query, 'fuzzy')).map(
                (segment, index) =>
                  segment.match ? (
                    // biome-ignore lint/suspicious/noArrayIndexKey: segments are positional
                    <mark key={index}>{segment.text}</mark>
                  ) : (
                    // biome-ignore lint/suspicious/noArrayIndexKey: segments are positional
                    <span key={index}>{segment.text}</span>
                  ),
              )}
            </span>
            <span className={hint}>{score.toFixed(2)}</span>
          </li>
        ))}
        {ranked.length === 0 && <li className={empty}>No commands match</li>}
      </ul>
    </div>
  );
};

type InputHistory = ReturnType<typeof createInputHistory<string>>;

/** Focus the message field and press Up Arrow: it shows `Show attacks for today`, then `Block 10.0.0.1`. Press Down Arrow past the newest to get back what you were typing. Type a message and press Enter: it joins the list, and Up Arrow brings it back first. */
export const ChatHistory: StoryFn = () => {
  const [messages, setMessages] = useState(['Block 10.0.0.1', 'Show attacks for today']);
  // Read by the history in key handlers, never during render.
  const sent = useRef(messages);
  const field = useRef<HTMLTextAreaElement>(null);
  const history = useRef<InputHistory | null>(null);

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === 'Enter' && !event.shiftKey && !isComposing(event)) {
      event.preventDefault();
      const text = event.currentTarget.value.trim();
      if (!text) return;
      sent.current = [...sent.current, text];
      setMessages(sent.current);
      event.currentTarget.value = '';
      return;
    }
    history.current ??= createInputHistory({
      entries: () => sent.current,
      read: () => field.current?.value ?? '',
      write: value => {
        if (field.current) field.current.value = value;
      },
    });
    history.current.keydown(event.nativeEvent);
  };

  return (
    <div data-testid='chat-history' className={column}>
      <ul aria-label='Sent messages' className={list}>
        {messages.map((message, index) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: a message can be sent twice
          <li key={index} className={row}>
            {message}
          </li>
        ))}
      </ul>
      <textarea
        ref={field}
        aria-label='Message'
        placeholder='Message, Enter to send'
        className={textarea}
        onKeyDown={handleKeyDown}
      />
    </div>
  );
};
