import { useState } from 'react';

import {
  ScrollAreaContent,
  ScrollAreaCorner,
  ScrollAreaRoot,
  ScrollAreaScrollbar,
  ScrollAreaScrollToEnd,
  ScrollAreaThumb,
  ScrollAreaViewport,
} from '@wallarm-org/behaviors/react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';

import { ArrowDown } from './icons';

const meta = {
  title: 'Behaviors/Primitives/ScrollArea',
  component: ScrollAreaRoot,
  parameters: { layout: 'centered' },
} satisfies Meta<typeof ScrollAreaRoot>;

export default meta;

const ROWS = Array.from({ length: 50 }, (_, index) => `Row ${index + 1}`);
const COLUMNS = Array.from({ length: 30 }, (_, index) => `Column ${index + 1}`);
const GRID = ROWS.map(row => ({ row, cells: COLUMNS.map(column => `${row}, ${column}`) }));

/** Point at the list: the thumb shows. Drag it, press the track to jump there, or wheel over the bar. Tab to the list and press Down Arrow to scroll it. */
export const Vertical: StoryFn<typeof meta> = () => (
  <ScrollAreaRoot data-testid='scroll-area'>
    <ScrollAreaViewport>
      <ScrollAreaContent>
        {ROWS.map(row => (
          <div key={row}>{row}</div>
        ))}
      </ScrollAreaContent>
    </ScrollAreaViewport>
    <ScrollAreaScrollbar>
      <ScrollAreaThumb />
    </ScrollAreaScrollbar>
  </ScrollAreaRoot>
);

/** Scroll down and across, or drag either thumb. The bars stop short of the corner where they meet. */
export const BothAxes: StoryFn<typeof meta> = () => (
  <ScrollAreaRoot data-testid='scroll-area'>
    <ScrollAreaViewport>
      <ScrollAreaContent>
        {GRID.map(({ row, cells }) => (
          <div key={row}>
            {cells.map(cell => (
              <span key={cell}>{cell}</span>
            ))}
          </div>
        ))}
      </ScrollAreaContent>
    </ScrollAreaViewport>
    <ScrollAreaScrollbar>
      <ScrollAreaThumb />
    </ScrollAreaScrollbar>
    <ScrollAreaScrollbar orientation='horizontal'>
      <ScrollAreaThumb />
    </ScrollAreaScrollbar>
    <ScrollAreaCorner />
  </ScrollAreaRoot>
);

/** Point at the columns: the inner thumb shows too. Drag it to scroll the columns; the outer list stays put. Each area measures its own content. */
export const Nested: StoryFn<typeof meta> = () => (
  <ScrollAreaRoot data-testid='outer'>
    <ScrollAreaViewport>
      <ScrollAreaContent>
        {ROWS.slice(0, 5).map(row => (
          <div key={row}>{row}</div>
        ))}
        <ScrollAreaRoot data-testid='inner'>
          <ScrollAreaViewport>
            <ScrollAreaContent>
              {COLUMNS.map(column => (
                <div key={column}>{column}</div>
              ))}
            </ScrollAreaContent>
          </ScrollAreaViewport>
          <ScrollAreaScrollbar orientation='horizontal'>
            <ScrollAreaThumb />
          </ScrollAreaScrollbar>
        </ScrollAreaRoot>
        {ROWS.slice(5).map(row => (
          <div key={row}>{row}</div>
        ))}
      </ScrollAreaContent>
    </ScrollAreaViewport>
    <ScrollAreaScrollbar>
      <ScrollAreaThumb />
    </ScrollAreaScrollbar>
  </ScrollAreaRoot>
);

const MESSAGES = Array.from({ length: 12 }, (_, index) => `Message ${index + 1}`);

/** A chat log that sticks to its end (`stickToEnd`, within 70 px): add messages and it follows them. Scroll up and it lets go, and "Scroll to latest message" shows; press it to follow again. */
export const ChatLog: StoryFn<typeof meta> = () => {
  const [messages, setMessages] = useState(MESSAGES);
  const add = () => setMessages(current => [...current, `Message ${current.length + 1}`]);
  return (
    <>
      <button type='button' onClick={add}>
        Add a message
      </button>
      <ScrollAreaRoot data-testid='chat' stickToEnd stickThreshold={70}>
        <ScrollAreaViewport>
          {/* The parts are `presentation`: the log role goes on a wrapper inside. */}
          <ScrollAreaContent>
            <div role='log' aria-label='Chat messages'>
              {messages.map(message => (
                <div key={message}>{message}</div>
              ))}
            </div>
          </ScrollAreaContent>
        </ScrollAreaViewport>
        <ScrollAreaScrollbar>
          <ScrollAreaThumb />
        </ScrollAreaScrollbar>
        <ScrollAreaScrollToEnd aria-label='Scroll to latest message'>
          <ArrowDown />
        </ScrollAreaScrollToEnd>
      </ScrollAreaRoot>
    </>
  );
};
