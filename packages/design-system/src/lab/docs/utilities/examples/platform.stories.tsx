import { type KeyboardEvent, type MouseEvent, useState } from 'react';

import {
  announce,
  ariaKeyshortcuts,
  definePrimitive,
  formatShortcut,
  isComposing,
  isFocusFromKeyboard,
  matchesShortcut,
  prepareAnnouncements,
  sourceOf,
} from '@wallarm-org/behaviors';
import { createParts } from '@wallarm-org/behaviors/react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';

import {
  buttonBaseRecipe,
  buttonRecipe,
  cn,
  inputRecipe,
  kbdRecipe,
  segmentedControlIndicatorClasses,
  segmentedControlItemClasses,
  segmentedControlRecipe,
  textareaHeightRecipe,
  textareaPaddingRecipe,
} from '../../../../recipes';

const meta = {
  title: 'Behaviors/Examples/Utilities/Platform',
  tags: ['!dev', '!autodocs'],
} satisfies Meta;

export default meta;

// A copy button: it copies its text, then announces the result.

interface CopyOptions {
  text: string;
}

const copyButton = definePrimitive({
  name: 'copyButton',
  state: (options: CopyOptions) => ({ text: options.text, copied: false }),
  sync: options => ({ text: options.text }),
  api: ctx => {
    let reset: ReturnType<typeof setTimeout> | undefined;
    return {
      copy: async () => {
        try {
          await navigator.clipboard.writeText(ctx.store.get().text);
        } catch {
          announce('Couldn’t copy', { priority: 'assertive' });
          return;
        }
        ctx.store.set({ copied: true });
        announce('Copied');
        clearTimeout(reset);
        reset = setTimeout(() => ctx.store.set({ copied: false }), 2000);
      },
    };
  },
  slots: {
    root: {
      role: 'button',
      focus: 'native',
      attrs: state => ({ type: 'button', 'data-copied': state.copied ? '' : undefined }),
      press: ({ api }) => api.copy(),
      bind: el => prepareAnnouncements(el.ownerDocument),
    },
  },
});

const CopyParts = createParts(copyButton, { root: 'button' });

const row = 'flex items-center gap-8';
const code = 'rounded-6 bg-bg-light-primary px-8 py-4 font-mono text-sm text-text-primary';
const copyClasses = cn(
  buttonBaseRecipe({
    size: 'medium',
    iconOnly: false,
    fullWidth: false,
    loading: false,
    hasNonTextEnd: false,
  }),
  buttonRecipe({ variant: 'outline', color: 'neutral' }),
);
// The label follows data-copied, so React never re-renders for it.
const idleLabel = '[[data-copied]>&]:hidden';
const copiedLabel = 'hidden [[data-copied]>&]:inline';

/** Press Copy: the key goes to the clipboard, the button reads Copied for two seconds, and a screen reader says "Copied". With no clipboard access, it says "Couldn’t copy" at once instead. */
export const CopyButton: StoryFn = () => (
  <div data-testid='platform-copy' className={row}>
    <code className={code}>wlrm_9f2c41d7</code>
    <CopyParts.Root text='wlrm_9f2c41d7' aria-label='Copy API key' className={copyClasses}>
      <span className={idleLabel}>Copy</span>
      <span className={copiedLabel}>Copied</span>
    </CopyParts.Root>
  </div>
);

// Shortcut labels for each platform.

const SHORTCUTS = [
  { keys: 'mod+k', label: 'Search' },
  { keys: 'mod+shift+z mod+y', label: 'Redo' },
  { keys: 'alt+shift+n', label: 'New rule' },
  { keys: 'mod+enter', label: 'Send' },
  { keys: 'escape', label: 'Close' },
];

const PLATFORMS = [
  { value: 'apple', label: 'Mac' },
  { value: 'other', label: 'Windows and Linux' },
] as const;

const column = 'flex w-400 max-w-full flex-col gap-12';
const segmented = segmentedControlRecipe({ fullWidth: false });
const segment = cn(segmentedControlItemClasses, 'hover:text-text-primary');
const segmentOn = cn(segmentedControlIndicatorClasses, 'text-text-primary');
const list = 'flex flex-col rounded-8 border border-border-primary-light py-4';
const listRow = 'flex items-center justify-between gap-8 px-12 py-6 text-sm text-text-primary';
const aria = 'font-mono text-xs text-text-secondary';
const kbd = kbdRecipe({ size: 'small' });

/** Press Windows and Linux: ⌘K becomes Ctrl+K, and Redo shows its first shortcut, Ctrl+Shift+Z. The grey line is the `aria-keyshortcuts` value, which lists both of Redo's shortcuts. */
export const ShortcutLabels: StoryFn = () => {
  const [platform, setPlatform] = useState<'apple' | 'other'>('apple');
  const onApple = platform === 'apple';

  const handlePlatformClick = (event: MouseEvent<HTMLButtonElement>) => {
    const picked = PLATFORMS.find(option => option.value === event.currentTarget.value);
    if (picked) setPlatform(picked.value);
  };

  return (
    <div data-testid='platform-shortcuts' className={column}>
      <div role='group' aria-label='Platform' className={segmented}>
        {PLATFORMS.map(option => (
          <button
            key={option.value}
            type='button'
            value={option.value}
            aria-pressed={platform === option.value}
            className={cn(segment, platform === option.value && segmentOn)}
            onClick={handlePlatformClick}
          >
            {option.label}
          </button>
        ))}
      </div>
      <ul aria-label='Shortcuts' className={list}>
        {SHORTCUTS.map(shortcut => (
          <li key={shortcut.keys} className={listRow}>
            <span className='flex flex-col'>
              {shortcut.label}
              <span className={aria}>{ariaKeyshortcuts(shortcut.keys, onApple)}</span>
            </span>
            <kbd className={kbd}>{formatShortcut(shortcut.keys, onApple)}</kbd>
          </li>
        ))}
      </ul>
    </div>
  );
};

// A field that sends on Mod+Enter.

const textarea = cn(
  inputRecipe({ error: false, size: 'default' }),
  textareaPaddingRecipe({ size: 'default' }),
  textareaHeightRecipe({ size: 'default' }),
  'resize-none',
);
const hint = 'flex items-center gap-4 text-xs text-text-secondary';
const sentList = 'flex flex-col gap-4 whitespace-pre-line text-sm text-text-primary';

/** Type a note and press ⌘Enter on a Mac, or Ctrl+Enter elsewhere: the note is sent and the field empties. Plain Enter still starts a new line. */
export const SendOnShortcut: StoryFn = () => {
  const [sent, setSent] = useState<{ id: number; text: string }[]>([]);

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (isComposing(event) || !matchesShortcut(event.nativeEvent, 'mod+enter')) return;
    event.preventDefault();
    const text = event.currentTarget.value.trim();
    if (!text) return;
    setSent(previous => [...previous, { id: previous.length, text }]);
    event.currentTarget.value = '';
    announce('Sent');
  };

  return (
    <div data-testid='platform-send' className={column}>
      <textarea
        aria-label='Note'
        aria-keyshortcuts={ariaKeyshortcuts('mod+enter')}
        placeholder='Write a note…'
        className={textarea}
        onKeyDown={handleKeyDown}
      />
      <span className={hint}>
        Send with <kbd className={kbd}>{formatShortcut('mod+enter')}</kbd>
      </span>
      <ul aria-label='Sent notes' className={sentList}>
        {sent.map(note => (
          <li key={note.id}>{note.text}</li>
        ))}
      </ul>
    </div>
  );
};

// How focus and a press came about.

const actionClasses = cn(
  buttonBaseRecipe({
    size: 'medium',
    iconOnly: false,
    fullWidth: false,
    loading: false,
    hasNonTextEnd: false,
  }),
  buttonRecipe({ variant: 'primary', color: 'brand' }),
);
const note = 'text-sm text-text-secondary';

/** Click Block IP: the line reads `Focus from pointer, press from mouse`. Tab away and back, then press Enter: it reads `Focus from keyboard, press from keyboard`. */
export const InputSource: StoryFn = () => {
  const [focus, setFocus] = useState('none yet');
  const [press, setPress] = useState('none yet');

  const handleFocus = () => setFocus(isFocusFromKeyboard() ? 'keyboard' : 'pointer');
  const handleClick = (event: MouseEvent<HTMLButtonElement>) =>
    setPress(sourceOf(event.nativeEvent));

  return (
    <div data-testid='platform-source' className='flex flex-col items-start gap-12'>
      <button type='button' className={actionClasses} onFocus={handleFocus} onClick={handleClick}>
        Block IP
      </button>
      <output className={note}>
        Focus from {focus}, press from {press}
      </output>
    </div>
  );
};
