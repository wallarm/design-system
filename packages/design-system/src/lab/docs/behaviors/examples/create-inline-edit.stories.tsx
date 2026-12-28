import type { KeyboardEvent, MouseEvent } from 'react';
import { useState } from 'react';

import { useInlineEdit } from '@wallarm-org/behaviors/react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';

import { cn, focusRingClasses, inputRecipe } from '../../../../recipes';

// The example of the "createInlineEdit" page: playlists renamed in place.

const meta = {
  title: 'Behaviors/Examples/Behaviors/Lists/createInlineEdit',
  tags: ['!dev', '!autodocs'],
} satisfies Meta;

export default meta;

const item = cn(
  'flex h-32 items-center rounded-8 px-8 text-sm text-text-primary hover:bg-states-primary-hover',
  focusRingClasses,
);

/** Focus a playlist and press Enter or F2, or type to start over, or double-click it. Enter saves, Escape puts the name back; an empty name isn't saved. */
export const Basic: StoryFn = () => {
  const [names, setNames] = useState<Record<string, string>>({
    a: 'Morning run',
    b: 'Deep focus',
    c: 'Late night',
  });
  const { editing, edit } = useInlineEdit({
    value: id => names[id] ?? '',
    commit: (id, text) => {
      if (!text.trim()) return false;
      setNames(current => ({ ...current, [id]: text }));
      return true;
    },
  });
  const handleKeyDown = (event: KeyboardEvent<HTMLLIElement>) =>
    edit.keydown(event.nativeEvent, event.currentTarget.dataset.id ?? '');
  const handleDoubleClick = (event: MouseEvent<HTMLLIElement>) =>
    edit.dblclick(event.nativeEvent, event.currentTarget.dataset.id ?? '');
  const handleInputKeyDown = (event: KeyboardEvent<HTMLInputElement>) =>
    edit.inputKeydown(event.nativeEvent);
  const handleBlur = () => edit.end('focus-out');
  const bindInput = (el: HTMLInputElement | null) => (el ? edit.bindInput(el) : undefined);
  return (
    <ul data-testid='create-inline-edit-basic' aria-label='Playlists' className='w-240'>
      {Object.entries(names).map(([id, name]) => (
        <li
          key={id}
          data-id={id}
          // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- the item is what Enter or F2 starts editing, as in UI SDK's example
          tabIndex={0}
          className={item}
          onKeyDown={handleKeyDown}
          onDoubleClick={handleDoubleClick}
        >
          {editing === id ? (
            <input
              ref={bindInput}
              aria-label='Playlist name'
              className={inputRecipe({ size: 'small' })}
              onKeyDown={handleInputKeyDown}
              onBlur={handleBlur}
            />
          ) : (
            name
          )}
        </li>
      ))}
    </ul>
  );
};
