// Landing: the last install step as a scene. On the left a session with the agent, on the right
// the screen it is writing, built from the real components. The scene is live markup on a fixed
// artboard, scaled to its box, and it moves as a storyboard (see storyboard.ts): a part more with
// every frame, each easing in.
import { type ReactNode, useEffect, useRef, useState } from 'react';

import { Badge } from '@wallarm-org/design-system/Badge';
import { Button } from '@wallarm-org/design-system/Button';
import { Plus } from '@wallarm-org/design-system/icons/Plus';
import {
  Pagination,
  PaginationList,
  PaginationNext,
  PaginationPrevious,
} from '@wallarm-org/design-system/Pagination';
import { Table, type TableColumnDef } from '@wallarm-org/design-system/Table';

import { useInView, useStoryboard } from './storyboard';

/** The artboard the scene is drawn on, and how much of it the terminal takes. */
const BOARD_WIDTH = 830;
const TERMINAL = 'w-[320px]';

const PROMPT = 'Build a page that lists API tokens';
const FILE = 'src/pages/ApiTokens.tsx';
const ADDRESS = 'localhost:3000/api-tokens';

/** The MCP tools the agent calls, in order. Each one adds a part to the screen. */
const CALLS = [
  { tool: 'search_component', arg: '"table"' },
  { tool: 'get_component', arg: 'Table' },
  { tool: 'get_example', arg: 'Table / WithPagination' },
  { tool: 'search_token', arg: '"spacing"' },
];

/** Frame 0 is the prompt alone, then one frame a call, then the file written. */
const FRAMES = CALLS.length + 2;

/**
 * The artboard: its children are laid out at `width` px and the whole of it is scaled to the box.
 * The box takes its parent's height and the artboard is as tall as that allows. Nothing in it
 * takes a pointer or a focus.
 */
function Stage({ width, children }: { width: number; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState({ scale: 0, height: 0 });
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => {
      if (!entry) return;
      const scale = entry.contentRect.width / width;
      setBox({ scale, height: scale ? entry.contentRect.height / scale : 0 });
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [width]);
  return (
    <div ref={ref} className='relative size-full overflow-hidden'>
      <div
        inert
        className='pointer-events-none absolute top-0 left-0 flex origin-top-left'
        style={{
          width,
          height: box.height,
          transform: `scale(${box.scale})`,
          visibility: box.scale ? 'visible' : 'hidden',
        }}
      >
        {children}
      </div>
    </div>
  );
}

/** The session in a terminal: the prompt, a line a call, the file written, a caret. */
interface SceneProps {
  frame: number;
  /** The scene is fading out before its loop restarts. */
  leaving: boolean;
}

function SceneTerminal({ frame, leaving }: SceneProps) {
  const done = frame > CALLS.length;
  return (
    <div
      data-theme='dark'
      className={`landing-code flex shrink-0 flex-col p-16 font-mono text-xs leading-[20px] ${TERMINAL}`}
    >
      <div data-leaving={leaving || undefined} className='landing-scene flex flex-col'>
        <span className='text-text-primary'>
          <span className='text-text-secondary'>&gt; </span>
          {PROMPT}
        </span>
        <span>&nbsp;</span>
        {CALLS.slice(0, frame).map(call => (
          <span
            key={call.tool + call.arg}
            className='landing-scene-in flex gap-8 whitespace-nowrap'
          >
            <span className='w-[118px] shrink-0 text-text-primary'>{call.tool}</span>
            <span className='truncate text-text-secondary'>{call.arg}</span>
          </span>
        ))}
        {done ? (
          <>
            <span>&nbsp;</span>
            <span className='landing-scene-in text-text-success'>wrote {FILE}</span>
          </>
        ) : (
          <span className='mt-[2px] h-16 w-8 bg-text-primary' />
        )}
      </div>
    </div>
  );
}

interface Token {
  id: string;
  name: string;
  scope: 'read' | 'write' | 'admin';
  used: string;
}

const TOKENS: Token[] = [
  { id: '1', name: 'ci-deploy', scope: 'write', used: '2 minutes ago' },
  { id: '2', name: 'grafana-read', scope: 'read', used: '1 hour ago' },
  { id: '3', name: 'terraform', scope: 'admin', used: 'Yesterday' },
  { id: '4', name: 'legacy-export', scope: 'read', used: '3 months ago' },
];

const SCOPE_COLOR = { read: 'slate', write: 'blue', admin: 'amber' } as const;

/** The table in its plainest form, as in the running text of the site. */
const PLAIN = {
  enableSorting: false,
  enableResizing: false,
  enableColumnPinning: false,
  enableHiding: false,
} as const;

const TOKEN_COLUMNS: TableColumnDef<Token>[] = [
  { id: 'name', header: () => 'Name', cell: ({ row }) => row.original.name, size: 160, ...PLAIN },
  {
    id: 'scope',
    header: () => 'Scope',
    cell: ({ row }) => (
      <Badge type='secondary' color={SCOPE_COLOR[row.original.scope]}>
        {row.original.scope}
      </Badge>
    ),
    size: 90,
    ...PLAIN,
  },
  {
    id: 'used',
    header: () => 'Last used',
    cell: ({ row }) => row.original.used,
    size: 140,
    ...PLAIN,
  },
];

/** Gray bars where the table will be: the agent knows what it needs, and has not read it yet. */
function Bars() {
  return (
    <div className='landing-scene-in flex flex-col gap-12'>
      {['a', 'b', 'c', 'd', 'e'].map(row => (
        <span key={row} className='h-[28px] rounded-8 bg-states-primary-hover' />
      ))}
    </div>
  );
}

/** The screen the agent is writing, in a browser window: a part more with every call. */
function SceneScreen({ frame, leaving }: SceneProps) {
  const calls = Math.min(frame, CALLS.length);
  const done = frame > CALLS.length;
  return (
    <div className='flex min-w-0 flex-1 flex-col overflow-hidden rounded-12 border border-border-primary bg-bg-page-bg'>
      <div className='flex h-[36px] shrink-0 items-center gap-12 border-b border-border-primary-light bg-bg-light-primary px-12'>
        <div className='flex gap-[6px]'>
          <span className='size-[10px] rounded-full bg-border-primary' />
          <span className='size-[10px] rounded-full bg-border-primary' />
          <span className='size-[10px] rounded-full bg-border-primary' />
        </div>
        <div className='flex h-[22px] min-w-0 flex-1 items-center justify-center rounded-8 bg-states-primary-hover px-12 font-mono text-xs text-text-secondary'>
          {ADDRESS}
        </div>
        {/* The room for the badge is held, so the address never moves. */}
        <span className='flex w-[48px] justify-end'>
          {done && !leaving && (
            <span className='landing-scene-in flex'>
              <Badge type='secondary' color='green'>
                saved
              </Badge>
            </span>
          )}
        </span>
      </div>
      {/* Before the spacing tokens are read the parts sit tight; with them the page eases apart.
          Only the vertical spacing changes: the table keeps its width, so it is never re-measured
          mid-scene (a narrower box would leave it scrolling sideways for a frame). */}
      <div
        data-leaving={leaving || undefined}
        className={`landing-scene flex min-h-0 flex-1 flex-col px-24 transition-[padding,gap] duration-500 ease-out motion-reduce:transition-none ${calls >= 4 ? 'gap-16 pt-24' : 'gap-4 pt-8'}`}
      >
        <div className='flex h-[32px] items-center justify-between'>
          <span className='font-sans-display text-xl font-medium text-text-primary'>
            API tokens
          </span>
          {calls >= 2 && (
            <span className='landing-scene-in flex'>
              <Button size='small'>
                <Plus />
                Create token
              </Button>
            </span>
          )}
        </div>
        {calls === 1 && <Bars />}
        {calls >= 2 && (
          <div className='landing-scene-in'>
            <Table data={TOKENS} columns={TOKEN_COLUMNS} getRowId={token => token.id} />
          </div>
        )}
        {calls >= 3 && (
          <div className='landing-scene-in'>
            <Pagination count={48} pageSize={4} defaultPage={1} size='small' align='right'>
              <PaginationPrevious />
              <PaginationList />
              <PaginationNext />
            </Pagination>
          </div>
        )}
      </div>
    </div>
  );
}

/**
 * The scene of the "Ask for a screen" step. It plays in a loop while it is on screen and stands
 * on the finished picture otherwise, and always when motion is reduced. A picture of a session,
 * hidden from assistive tech: the step's note says the same in words.
 */
export function AgentScene() {
  const { ref, inView } = useInView<HTMLDivElement>();
  const { frame, leaving } = useStoryboard(FRAMES, inView);
  return (
    <div ref={ref} aria-hidden className='size-full'>
      <Stage width={BOARD_WIDTH}>
        <div className='flex size-full gap-12'>
          <SceneTerminal frame={frame} leaving={leaving} />
          <SceneScreen frame={frame} leaving={leaving} />
        </div>
      </Stage>
    </div>
  );
}
