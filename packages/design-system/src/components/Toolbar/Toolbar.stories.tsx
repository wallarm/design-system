import type { Meta, StoryFn } from 'storybook-react-rsbuild';

import { Copy, Pencil, Plus, Trash2, Ellipsis } from '../../icons';
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
} from '../DropdownMenu';
import { Kbd } from '../Kbd';
import { ToggleButton } from '../ToggleButton';
import { Toolbar, ToolbarButton, ToolbarGroup, ToolbarSeparator } from './index';

const meta = {
  title: 'Actions/Toolbar',
  component: Toolbar,
  parameters: {
    layout: 'centered',
    docs: {
      description: {
        component:
          'A named group of actions with one Tab stop. Arrow keys, Home and End move between enabled buttons and links. Use plain rows for text inputs; nested ToggleGroup navigation is not supported in v1.',
      },
    },
  },
} satisfies Meta<typeof Toolbar>;
export default meta;

/** Compact actions share one Tab stop. */
export const Basic: StoryFn<typeof Toolbar> = () => (
  <Toolbar aria-label='Document actions' data-testid='toolbar'>
    <ToolbarButton aria-label='Add'>
      <Plus />
    </ToolbarButton>
    <ToolbarButton aria-label='Edit'>
      <Pencil />
    </ToolbarButton>
    <ToolbarButton aria-label='Copy'>
      <Copy />
    </ToolbarButton>
    <ToolbarButton aria-label='Delete'>
      <Trash2 />
    </ToolbarButton>
    <ToolbarButton aria-label='More'>
      <Ellipsis />
    </ToolbarButton>
  </Toolbar>
);
/** A subtle border groups actions on an open canvas. */
export const Outline: StoryFn<typeof Toolbar> = () => (
  <Toolbar variant='outline' aria-label='Document actions' data-testid='toolbar'>
    <ToolbarButton aria-label='Add'>
      <Plus />
    </ToolbarButton>
    <ToolbarButton aria-label='Edit'>
      <Pencil />
    </ToolbarButton>
    <ToolbarButton aria-label='Copy'>
      <Copy />
    </ToolbarButton>
    <ToolbarButton aria-label='Delete'>
      <Trash2 />
    </ToolbarButton>
    <ToolbarButton aria-label='More'>
      <Ellipsis />
    </ToolbarButton>
  </Toolbar>
);
/** Label related actions without adding keyboard stops. */
export const WithGroups: StoryFn<typeof Toolbar> = () => (
  <Toolbar aria-label='Document actions' data-testid='toolbar'>
    <ToolbarGroup aria-label='Editing'>
      <ToolbarButton aria-label='Edit'>
        <Pencil />
      </ToolbarButton>
      <ToolbarButton aria-label='Copy'>
        <Copy />
      </ToolbarButton>
    </ToolbarGroup>
    <ToolbarSeparator />
    <ToolbarGroup aria-label='Management'>
      <ToolbarButton aria-label='Add'>
        <Plus />
      </ToolbarButton>
      <ToolbarButton aria-label='Delete'>
        <Trash2 />
      </ToolbarButton>
    </ToolbarGroup>
  </Toolbar>
);
WithGroups.storyName = 'With Groups';
/** Tooltips can include keyboard hints. */
export const WithTooltip: StoryFn<typeof Toolbar> = () => (
  <Toolbar aria-label='Document actions' data-testid='toolbar'>
    <ToolbarButton
      aria-label='Edit'
      tooltip={
        <>
          Edit <Kbd>E</Kbd>
        </>
      }
    >
      <Pencil />
    </ToolbarButton>
    <ToolbarButton
      aria-label='Copy'
      tooltip={
        <>
          Copy <Kbd>C</Kbd>
        </>
      }
    >
      <Copy />
    </ToolbarButton>
    <ToolbarButton aria-label='Delete' tooltip='Delete'>
      <Trash2 />
    </ToolbarButton>
  </Toolbar>
);
WithTooltip.storyName = 'With Tooltip';
/** Native toggle buttons join the same roving sequence. */
export const WithToggle: StoryFn<typeof Toolbar> = () => (
  <Toolbar aria-label='View options' data-testid='toolbar'>
    <ToggleButton aria-label='Edit mode'>
      <Pencil />
    </ToggleButton>
    <ToggleButton aria-label='Copy mode'>
      <Copy />
    </ToggleButton>
    <ToolbarButton aria-label='Add'>
      <Plus />
    </ToolbarButton>
  </Toolbar>
);
WithToggle.storyName = 'With Toggle';
/** Down opens the menu and Escape returns focus to its trigger. */
export const WithMenu: StoryFn<typeof Toolbar> = () => (
  <Toolbar aria-label='Document actions' data-testid='toolbar'>
    <ToolbarButton aria-label='Edit'>
      <Pencil />
    </ToolbarButton>
    <ToolbarButton aria-label='Copy'>
      <Copy />
    </ToolbarButton>
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <ToolbarButton aria-label='More' tooltip='More' data-testid='more'>
          <Ellipsis />
        </ToolbarButton>
      </DropdownMenuTrigger>
      <DropdownMenuContent>
        <DropdownMenuItem value='delete'>Delete</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  </Toolbar>
);
WithMenu.storyName = 'With Menu';
/** Vertical bars use Up and Down arrows. */
export const Vertical: StoryFn<typeof Toolbar> = () => (
  <Toolbar
    orientation='vertical'
    variant='outline'
    aria-label='Document actions'
    data-testid='toolbar'
  >
    <ToolbarButton aria-label='Edit'>
      <Pencil />
    </ToolbarButton>
    <ToolbarSeparator />
    <ToolbarButton aria-label='Copy'>
      <Copy />
    </ToolbarButton>
    <ToolbarButton aria-label='Delete'>
      <Trash2 />
    </ToolbarButton>
  </Toolbar>
);
/** Disabled controls are skipped by arrow navigation. */
export const DisabledItem: StoryFn<typeof Toolbar> = () => (
  <Toolbar aria-label='Document actions' data-testid='toolbar'>
    <ToolbarButton aria-label='Edit'>
      <Pencil />
    </ToolbarButton>
    <ToolbarButton aria-label='Copy' disabled>
      <Copy />
    </ToolbarButton>
    <ToolbarButton aria-label='Delete'>
      <Trash2 />
    </ToolbarButton>
  </Toolbar>
);
DisabledItem.storyName = 'Disabled Item';
/** Analytics attributes land on the actual buttons, including tooltip triggers. */
export const Analytics: StoryFn<typeof Toolbar> = () => (
  <Toolbar aria-label='Document actions' data-testid='toolbar' data-analytics-id='DOCUMENT_ACTIONS'>
    <ToolbarButton
      aria-label='Edit'
      data-analytics-id='EDIT'
      data-analytics-props='{"surface":"toolbar"}'
    >
      <Pencil />
    </ToolbarButton>
    <ToolbarButton aria-label='Copy' tooltip='Copy' data-analytics-id='COPY'>
      <Copy />
    </ToolbarButton>
    <ToolbarButton aria-label='Delete' data-analytics-id='DELETE'>
      <Trash2 />
    </ToolbarButton>
  </Toolbar>
);
