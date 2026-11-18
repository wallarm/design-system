import { useState } from 'react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import {
  MenuCheckboxItem,
  MenuContent,
  MenuContextTrigger,
  MenuItem,
  MenuItemGroup,
  MenuItemGroupLabel,
  MenuItemIndicator,
  MenuPositioner,
  MenuRadioItem,
  MenuRadioItemGroup,
  MenuRoot,
  MenuSeparator,
  MenuTrigger,
  MenuTriggerItem,
  Portal,
} from '@wallarm-org/behaviors/react';

const meta = {
  title: 'Behaviors Lab/Primitives/Menu',
  component: MenuRoot,
  parameters: {
    layout: 'centered',
    docs: {
      description: {
        component:
          'Unstyled Menu primitive on the behaviors kernel (APG `menu`): focus stays on the content and the highlighted item is marked with `aria-activedescendant` and `data-highlighted`. Arrows and typeahead move the highlight, Enter or a click selects, ArrowRight or a hover opens a submenu (a pointer path across a sibling keeps it open), Escape closes one level and gives focus back. Checkbox and radio items keep the menu open. `Root` renders no element; `Positioner` goes in a `Portal`. A `ContextTrigger` opens it on right-click. Utility classes are only for readability.',
      },
    },
  },
} satisfies Meta<typeof MenuRoot>;

export default meta;

const triggerClass =
  'rounded-8 border border-border-primary px-12 py-6 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-focus-primary';
const contentClass =
  'flex flex-col min-w-200 rounded-8 border border-border-primary bg-bg-surface-2 p-4 shadow-md focus-visible:outline-none';
const itemClass =
  'flex items-center gap-8 rounded-4 px-8 py-4 cursor-pointer data-[highlighted]:bg-states-primary-active data-[disabled]:opacity-50';
const labelClass = 'px-8 pt-8 pb-2 text-xs text-text-secondary';

export const Basic: StoryFn<typeof meta> = () => {
  const [bold, setBold] = useState(true);
  const [view, setView] = useState('list');

  const handleViewChange = (value: string) => setView(value);

  return (
    <MenuRoot data-testid='menu'>
      <MenuTrigger className={triggerClass}>Open</MenuTrigger>
      <Portal>
        <MenuPositioner>
          <MenuContent aria-label='Actions' className={contentClass}>
            <MenuItem value='profile' className={itemClass}>
              Profile
            </MenuItem>
            <MenuItem value='billing' className={itemClass}>
              Billing
            </MenuItem>
            <MenuItem value='api' disabled className={itemClass}>
              API
            </MenuItem>
            <MenuRoot>
              <MenuTriggerItem value='invite' className={itemClass}>
                Invite users
              </MenuTriggerItem>
              <Portal>
                <MenuPositioner>
                  <MenuContent aria-label='Invite users' className={contentClass}>
                    <MenuItem value='email' className={itemClass}>
                      Email
                    </MenuItem>
                    <MenuItem value='message' className={itemClass}>
                      Message
                    </MenuItem>
                  </MenuContent>
                </MenuPositioner>
              </Portal>
            </MenuRoot>
            <MenuSeparator className='my-4 border-t border-border-primary' />
            <MenuCheckboxItem
              value='bold'
              checked={bold}
              onCheckedChange={setBold}
              className={itemClass}
            >
              <MenuItemIndicator>✓</MenuItemIndicator>
              Bold
            </MenuCheckboxItem>
            <MenuItemGroup>
              <MenuItemGroupLabel className={labelClass}>View mode</MenuItemGroupLabel>
            </MenuItemGroup>
            <MenuRadioItemGroup value={view} onValueChange={handleViewChange}>
              <MenuRadioItem value='list' className={itemClass}>
                <MenuItemIndicator>●</MenuItemIndicator>
                List
              </MenuRadioItem>
              <MenuRadioItem value='grid' className={itemClass}>
                <MenuItemIndicator>●</MenuItemIndicator>
                Grid
              </MenuRadioItem>
            </MenuRadioItemGroup>
          </MenuContent>
        </MenuPositioner>
      </Portal>
    </MenuRoot>
  );
};

export const Context: StoryFn<typeof meta> = () => (
  <MenuRoot data-testid='context-menu'>
    <MenuContextTrigger className='flex items-center justify-center w-300 h-192 border border-border-primary border-dashed rounded-8'>
      Right click here
    </MenuContextTrigger>
    <Portal>
      <MenuPositioner>
        <MenuContent aria-label='Actions' className={contentClass}>
          <MenuItem value='copy' className={itemClass}>
            Copy
          </MenuItem>
          <MenuItem value='paste' className={itemClass}>
            Paste
          </MenuItem>
        </MenuContent>
      </MenuPositioner>
    </Portal>
  </MenuRoot>
);
