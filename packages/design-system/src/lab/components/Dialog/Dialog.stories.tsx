import { useState } from 'react';
import { createListCollection as dsCreateListCollection } from '@ark-ui/react/collection';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import { confirm } from '@wallarm-org/behaviors';
import { Button } from '../../../components/Button';
import * as DSDialog from '../../../components/Dialog';
import { DIALOG_SIZES } from '../../../components/Dialog/constants';
import { Input } from '../../../components/Input';
import { HStack, VStack } from '../../../components/Stack';
import { Switch, SwitchControl, SwitchLabel } from '../../../components/Switch';
import { Text } from '../../../components/Text';
import { PanelRight } from '../../../icons';
import * as DS from '../../../index';
import {
  Calendar,
  CalendarBody,
  CalendarContent,
  CalendarGrids,
  CalendarTrigger,
} from '../Calendar';
import {
  Drawer,
  DrawerBody,
  DrawerContent,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from '../Drawer';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '../DropdownMenu';
import {
  createListCollection,
  Select,
  SelectButton,
  SelectContent,
  SelectOption,
  SelectOptionIndicator,
  SelectOptionText,
  SelectPositioner,
} from '../Select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../Tabs';
import {
  ConfirmHost,
  Dialog,
  DialogBody,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogFooterControls,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from './index';

const DESCRIPTION = [
  'The lab Dialog (behaviors `dialog` primitive and the shared lab panel core) above, today’s Ark `Dialog` story below, each closed until its trigger is pressed.',
  'Look and behavior are meant to be the same: focus moves to the header close (whose “Close ESC” tooltip opens on hover only), Tab stays inside, Escape, the backdrop and the close buttons close it and return focus, the page is locked and cannot be reached, and a nested dialog pushes its parent back.',
  'What differs: `onOpenChange(open, details)` with `details.cancel()`, `defaultOpen`, `closeOnInteractOutside` (was `closeOnOutsideClick`), a reactive `width`, the close labelled “Close dialog”, the page made `inert` rather than `aria-hidden`, and only overlays opened inside it close with it.',
  'Its stories hold lab overlays only: an Ark popup inside a lab modal is inert and cannot be clicked. WithNestedCalendar holds the lab Calendar.',
].join(' ');

const meta = {
  title: 'Behaviors/Components/Dialog',
  component: Dialog,
  subcomponents: {
    DialogTrigger,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogDescription,
    DialogBody,
    DialogFooter,
    DialogFooterControls,
    DialogClose,
  },
  parameters: {
    layout: 'centered',
    docs: { description: { component: DESCRIPTION } },
  },
} satisfies Meta<typeof Dialog>;

export default meta;

type Story = StoryFn<typeof meta>;

const label = 'text-xs text-text-secondary mb-8';
// The DS stories' ContentPlaceholder, as classes (no wrapper component).
const placeholder = 'w-full rounded-12 bg-bg-surface-5 h-[200px]';
const placeholder100 = 'w-full rounded-12 bg-bg-surface-5 h-[100px]';
const placeholder150 = 'w-full rounded-12 bg-bg-surface-5 h-[150px]';
const placeholder300 = 'w-full rounded-12 bg-bg-surface-5 h-[300px]';

const TWENTY = Array.from({ length: 20 }, (_, i) => i);
const TEN = Array.from({ length: 10 }, (_, i) => i);

export const Basic: Story = () => (
  <DS.VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <Dialog data-testid='dialog'>
        <DialogTrigger asChild>
          <Button variant='outline' color='neutral'>
            Open Dialog
          </Button>
        </DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Dialog Title</DialogTitle>
          </DialogHeader>
          <DialogBody>
            <div className={placeholder} />
          </DialogBody>
        </DialogContent>
      </Dialog>
    </div>
    {/* DS: Basic (from components/Dialog/Dialog.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DSDialog.Dialog data-testid='dialog'>
        <DSDialog.DialogTrigger asChild>
          <DS.Button variant='outline' color='neutral'>
            Open Dialog
          </DS.Button>
        </DSDialog.DialogTrigger>
        <DSDialog.DialogContent>
          <DSDialog.DialogHeader>
            <DSDialog.DialogTitle>Dialog Title</DSDialog.DialogTitle>
          </DSDialog.DialogHeader>
          <DSDialog.DialogBody>
            <div className={placeholder} />
          </DSDialog.DialogBody>
        </DSDialog.DialogContent>
      </DSDialog.Dialog>
    </div>
  </DS.VStack>
);

export const WithFooter: Story = () => (
  <DS.VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <Dialog data-testid='dialog'>
        <DialogTrigger asChild>
          <Button variant='outline' color='neutral'>
            Open Dialog
          </Button>
        </DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Dialog's title</DialogTitle>
          </DialogHeader>
          <DialogBody>
            <div className={placeholder} />
          </DialogBody>
          <DialogFooter>
            <DialogFooterControls>
              <Button variant='ghost' color='neutral' size='large'>
                Button
              </Button>
              <Button variant='primary' color='brand' size='large'>
                Button
              </Button>
            </DialogFooterControls>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
    {/* DS: WithFooter (from components/Dialog/Dialog.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DSDialog.Dialog>
        <DSDialog.DialogTrigger asChild>
          <DS.Button variant='outline' color='neutral'>
            Open Dialog
          </DS.Button>
        </DSDialog.DialogTrigger>
        <DSDialog.DialogContent>
          <DSDialog.DialogHeader>
            <DSDialog.DialogTitle>Dialog's title</DSDialog.DialogTitle>
          </DSDialog.DialogHeader>
          <DSDialog.DialogBody>
            <div className={placeholder} />
          </DSDialog.DialogBody>
          <DSDialog.DialogFooter>
            <DSDialog.DialogFooterControls>
              <DS.Button variant='ghost' color='neutral' size='large'>
                Button
              </DS.Button>
              <DS.Button variant='primary' color='brand' size='large'>
                Button
              </DS.Button>
            </DSDialog.DialogFooterControls>
          </DSDialog.DialogFooter>
        </DSDialog.DialogContent>
      </DSDialog.Dialog>
    </div>
  </DS.VStack>
);

export const WithDescription: Story = () => (
  <DS.VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <Dialog data-testid='dialog'>
        <DialogTrigger asChild>
          <Button variant='outline' color='neutral'>
            Open Dialog
          </Button>
        </DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Dialog's title</DialogTitle>
            <DialogDescription>Description</DialogDescription>
          </DialogHeader>
          <DialogBody>
            <div className={placeholder} />
          </DialogBody>
          <DialogFooter>
            <DialogFooterControls>
              <Button variant='ghost' color='neutral' size='large'>
                Button
              </Button>
              <Button variant='primary' color='brand' size='large'>
                Button
              </Button>
            </DialogFooterControls>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
    {/* DS: WithDescription (from components/Dialog/Dialog.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DSDialog.Dialog>
        <DSDialog.DialogTrigger asChild>
          <DS.Button variant='outline' color='neutral'>
            Open Dialog
          </DS.Button>
        </DSDialog.DialogTrigger>
        <DSDialog.DialogContent>
          <DSDialog.DialogHeader>
            <DSDialog.DialogTitle>Dialog's title</DSDialog.DialogTitle>
            <DSDialog.DialogDescription>Description</DSDialog.DialogDescription>
          </DSDialog.DialogHeader>
          <DSDialog.DialogBody>
            <div className={placeholder} />
          </DSDialog.DialogBody>
          <DSDialog.DialogFooter>
            <DSDialog.DialogFooterControls>
              <DS.Button variant='ghost' color='neutral' size='large'>
                Button
              </DS.Button>
              <DS.Button variant='primary' color='brand' size='large'>
                Button
              </DS.Button>
            </DSDialog.DialogFooterControls>
          </DSDialog.DialogFooter>
        </DSDialog.DialogContent>
      </DSDialog.Dialog>
    </div>
  </DS.VStack>
);

export const WithFooterLeftActions: Story = () => (
  <DS.VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <Dialog data-testid='dialog'>
        <DialogTrigger asChild>
          <Button variant='outline' color='neutral'>
            Open with Footer Actions
          </Button>
        </DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Footer with Left Actions</DialogTitle>
          </DialogHeader>
          <DialogBody>
            <div className={placeholder} />
          </DialogBody>
          <DialogFooter>
            <DialogFooterControls placement='left'>
              <Switch>
                <SwitchControl />
                <SwitchLabel>Remember choice</SwitchLabel>
              </Switch>
            </DialogFooterControls>
            <DialogClose asChild>
              <Button variant='ghost' color='neutral' size='large'>
                Cancel
              </Button>
            </DialogClose>
            <Button variant='primary' color='brand' size='large'>
              Apply
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
    {/* DS: WithFooterLeftActions (from components/Dialog/Dialog.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DSDialog.Dialog>
        <DSDialog.DialogTrigger asChild>
          <DS.Button variant='outline' color='neutral'>
            Open with Footer Actions
          </DS.Button>
        </DSDialog.DialogTrigger>
        <DSDialog.DialogContent>
          <DSDialog.DialogHeader>
            <DSDialog.DialogTitle>Footer with Left Actions</DSDialog.DialogTitle>
          </DSDialog.DialogHeader>
          <DSDialog.DialogBody>
            <div className={placeholder} />
          </DSDialog.DialogBody>
          <DSDialog.DialogFooter>
            <DSDialog.DialogFooterControls placement='left'>
              <DS.Switch>
                <DS.SwitchControl />
                <DS.SwitchLabel>Remember choice</DS.SwitchLabel>
              </DS.Switch>
            </DSDialog.DialogFooterControls>
            <DSDialog.DialogClose asChild>
              <DS.Button variant='ghost' color='neutral' size='large'>
                Cancel
              </DS.Button>
            </DSDialog.DialogClose>
            <DS.Button variant='primary' color='brand' size='large'>
              Apply
            </DS.Button>
          </DSDialog.DialogFooter>
        </DSDialog.DialogContent>
      </DSDialog.Dialog>
    </div>
  </DS.VStack>
);

export const Sizes: Story = () => (
  <DS.VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <HStack gap={8} justify='center'>
        <Dialog data-testid='dialog-small' width={DIALOG_SIZES.small}>
          <DialogTrigger asChild>
            <Button variant='outline' color='neutral'>
              Open Small ({DIALOG_SIZES.small}px)
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Small Dialog ({DIALOG_SIZES.small}px)</DialogTitle>
            </DialogHeader>
            <DialogBody>
              <div className={placeholder} />
            </DialogBody>
          </DialogContent>
        </Dialog>
        <Dialog data-testid='dialog-medium' width={DIALOG_SIZES.medium}>
          <DialogTrigger asChild>
            <Button variant='outline' color='neutral'>
              Open Medium ({DIALOG_SIZES.medium}px)
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Medium Dialog ({DIALOG_SIZES.medium}px)</DialogTitle>
            </DialogHeader>
            <DialogBody>
              <div className={placeholder} />
            </DialogBody>
          </DialogContent>
        </Dialog>
        <Dialog data-testid='dialog-large' width={DIALOG_SIZES.large}>
          <DialogTrigger asChild>
            <Button variant='outline' color='neutral'>
              Open Large ({DIALOG_SIZES.large}px)
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Large Dialog ({DIALOG_SIZES.large}px)</DialogTitle>
            </DialogHeader>
            <DialogBody>
              <div className={placeholder} />
            </DialogBody>
          </DialogContent>
        </Dialog>
      </HStack>
    </div>
    {/* DS: Sizes (from components/Dialog/Dialog.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.HStack gap={8} justify='center'>
        <DSDialog.Dialog width={DIALOG_SIZES.small}>
          <DSDialog.DialogTrigger asChild>
            <DS.Button variant='outline' color='neutral'>
              Open Small ({DIALOG_SIZES.small}px)
            </DS.Button>
          </DSDialog.DialogTrigger>
          <DSDialog.DialogContent>
            <DSDialog.DialogHeader>
              <DSDialog.DialogTitle>Small Dialog ({DIALOG_SIZES.small}px)</DSDialog.DialogTitle>
            </DSDialog.DialogHeader>
            <DSDialog.DialogBody>
              <div className={placeholder} />
            </DSDialog.DialogBody>
          </DSDialog.DialogContent>
        </DSDialog.Dialog>
        <DSDialog.Dialog width={DIALOG_SIZES.medium}>
          <DSDialog.DialogTrigger asChild>
            <DS.Button variant='outline' color='neutral'>
              Open Medium ({DIALOG_SIZES.medium}px)
            </DS.Button>
          </DSDialog.DialogTrigger>
          <DSDialog.DialogContent>
            <DSDialog.DialogHeader>
              <DSDialog.DialogTitle>Medium Dialog ({DIALOG_SIZES.medium}px)</DSDialog.DialogTitle>
            </DSDialog.DialogHeader>
            <DSDialog.DialogBody>
              <div className={placeholder} />
            </DSDialog.DialogBody>
          </DSDialog.DialogContent>
        </DSDialog.Dialog>
        <DSDialog.Dialog width={DIALOG_SIZES.large}>
          <DSDialog.DialogTrigger asChild>
            <DS.Button variant='outline' color='neutral'>
              Open Large ({DIALOG_SIZES.large}px)
            </DS.Button>
          </DSDialog.DialogTrigger>
          <DSDialog.DialogContent>
            <DSDialog.DialogHeader>
              <DSDialog.DialogTitle>Large Dialog ({DIALOG_SIZES.large}px)</DSDialog.DialogTitle>
            </DSDialog.DialogHeader>
            <DSDialog.DialogBody>
              <div className={placeholder} />
            </DSDialog.DialogBody>
          </DSDialog.DialogContent>
        </DSDialog.Dialog>
      </DS.HStack>
    </div>
  </DS.VStack>
);

export const CustomSizes: Story = () => (
  <DS.VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <HStack gap={8} justify='center'>
        <Dialog data-testid='dialog-half' width='50%'>
          <DialogTrigger asChild>
            <Button variant='outline' color='neutral'>
              50% Width
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>50% Width Dialog</DialogTitle>
            </DialogHeader>
            <DialogBody>
              <div className='py-12'>
                <p>This dialog takes 50% of the viewport width.</p>
              </div>
            </DialogBody>
          </DialogContent>
        </Dialog>
        <Dialog data-testid='dialog-1000' width={1000}>
          <DialogTrigger asChild>
            <Button variant='outline' color='neutral'>
              1000px Width
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>1000px Width Dialog</DialogTitle>
            </DialogHeader>
            <DialogBody>
              <div className='py-12'>
                <p>This dialog has a fixed width of 1000px.</p>
              </div>
            </DialogBody>
          </DialogContent>
        </Dialog>
      </HStack>
    </div>
    {/* DS: CustomSizes (from components/Dialog/Dialog.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.HStack gap={8} justify='center'>
        <DSDialog.Dialog width='50%'>
          <DSDialog.DialogTrigger asChild>
            <DS.Button variant='outline' color='neutral'>
              50% Width
            </DS.Button>
          </DSDialog.DialogTrigger>
          <DSDialog.DialogContent>
            <DSDialog.DialogHeader>
              <DSDialog.DialogTitle>50% Width Dialog</DSDialog.DialogTitle>
            </DSDialog.DialogHeader>
            <DSDialog.DialogBody>
              <div className='py-12'>
                <p>This dialog takes 50% of the viewport width.</p>
              </div>
            </DSDialog.DialogBody>
          </DSDialog.DialogContent>
        </DSDialog.Dialog>
        <DSDialog.Dialog width={1000}>
          <DSDialog.DialogTrigger asChild>
            <DS.Button variant='outline' color='neutral'>
              1000px Width
            </DS.Button>
          </DSDialog.DialogTrigger>
          <DSDialog.DialogContent>
            <DSDialog.DialogHeader>
              <DSDialog.DialogTitle>1000px Width Dialog</DSDialog.DialogTitle>
            </DSDialog.DialogHeader>
            <DSDialog.DialogBody>
              <div className='py-12'>
                <p>This dialog has a fixed width of 1000px.</p>
              </div>
            </DSDialog.DialogBody>
          </DSDialog.DialogContent>
        </DSDialog.Dialog>
      </DS.HStack>
    </div>
  </DS.VStack>
);

const ContentPlaceholder = ({ height }: { fillHeight?: boolean; height?: number }) => (
  <div
    className='w-full rounded-12 bg-bg-surface-5'
    style={height ? { height: `${height}px` } : { height: '200px' }}
  />
);

export const Scrollable: Story = () => (
  <DS.VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <Dialog data-testid='dialog'>
        <DialogTrigger asChild>
          <Button variant='outline' color='neutral'>
            Open Dialog with Scroll
          </Button>
        </DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Scrollable Content</DialogTitle>
          </DialogHeader>
          <DialogBody>
            <div className='flex flex-col gap-16'>
              {TWENTY.map(i => (
                <div key={i} className={placeholder100} />
              ))}
            </div>
          </DialogBody>
          <DialogFooter>
            <DialogClose asChild>
              <Button variant='ghost' color='neutral' size='large'>
                Close
              </Button>
            </DialogClose>
            <Button variant='primary' color='brand' size='large'>
              Confirm
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
    {/* DS: Scrollable (from components/Dialog/Dialog.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DSDialog.Dialog>
        <DSDialog.DialogTrigger asChild>
          <DS.Button variant='outline' color='neutral'>
            Open Dialog with Scroll
          </DS.Button>
        </DSDialog.DialogTrigger>
        <DSDialog.DialogContent>
          <DSDialog.DialogHeader>
            <DSDialog.DialogTitle>Scrollable Content</DSDialog.DialogTitle>
          </DSDialog.DialogHeader>
          <DSDialog.DialogBody>
            <div className='flex flex-col gap-16'>
              {Array.from({ length: 20 }).map((_, i) => (
                <ContentPlaceholder key={i} height={100} />
              ))}
            </div>
          </DSDialog.DialogBody>
          <DSDialog.DialogFooter>
            <DSDialog.DialogClose asChild>
              <DS.Button variant='ghost' color='neutral' size='large'>
                Close
              </DS.Button>
            </DSDialog.DialogClose>
            <DS.Button variant='primary' color='brand' size='large'>
              Confirm
            </DS.Button>
          </DSDialog.DialogFooter>
        </DSDialog.DialogContent>
      </DSDialog.Dialog>
    </div>
  </DS.VStack>
);

export const WithInputAtEdge: Story = () => (
  <DS.VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <Dialog data-testid='dialog'>
        <DialogTrigger asChild>
          <Button variant='outline' color='neutral'>
            Open Dialog with Edge Input
          </Button>
        </DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete account</DialogTitle>
          </DialogHeader>
          <DialogBody>
            <Input placeholder='Type your email to confirm' data-testid='edge-input' />
          </DialogBody>
          <DialogFooter>
            <DialogClose asChild>
              <Button variant='ghost' color='neutral' size='large'>
                Cancel
              </Button>
            </DialogClose>
            <Button variant='primary' color='destructive' size='large'>
              Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
    {/* DS: WithInputAtEdge (from components/Dialog/Dialog.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DSDialog.Dialog>
        <DSDialog.DialogTrigger asChild>
          <DS.Button variant='outline' color='neutral'>
            Open Dialog with Edge Input
          </DS.Button>
        </DSDialog.DialogTrigger>
        <DSDialog.DialogContent>
          <DSDialog.DialogHeader>
            <DSDialog.DialogTitle>Delete account</DSDialog.DialogTitle>
          </DSDialog.DialogHeader>
          <DSDialog.DialogBody>
            <DS.Input placeholder='Type your email to confirm' data-testid='edge-input' />
          </DSDialog.DialogBody>
          <DSDialog.DialogFooter>
            <DSDialog.DialogClose asChild>
              <DS.Button variant='ghost' color='neutral' size='large'>
                Cancel
              </DS.Button>
            </DSDialog.DialogClose>
            <DS.Button variant='primary' color='destructive' size='large'>
              Delete
            </DS.Button>
          </DSDialog.DialogFooter>
        </DSDialog.DialogContent>
      </DSDialog.Dialog>
    </div>
  </DS.VStack>
);

export const WithInputAtEdgeScrollable: Story = () => (
  <DS.VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <Dialog data-testid='dialog'>
        <DialogTrigger asChild>
          <Button variant='outline' color='neutral'>
            Open Scrollable Dialog with Edge Input
          </Button>
        </DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete account</DialogTitle>
          </DialogHeader>
          <DialogBody>
            <div className='flex flex-col gap-16'>
              {TEN.map(i => (
                <div key={i} className={placeholder100} />
              ))}
              <Input placeholder='Type your email to confirm' data-testid='edge-input' />
            </div>
          </DialogBody>
          <DialogFooter>
            <DialogClose asChild>
              <Button variant='ghost' color='neutral' size='large'>
                Cancel
              </Button>
            </DialogClose>
            <Button variant='primary' color='destructive' size='large'>
              Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
    {/* DS: WithInputAtEdgeScrollable (from components/Dialog/Dialog.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DSDialog.Dialog>
        <DSDialog.DialogTrigger asChild>
          <DS.Button variant='outline' color='neutral'>
            Open Scrollable Dialog with Edge Input
          </DS.Button>
        </DSDialog.DialogTrigger>
        <DSDialog.DialogContent>
          <DSDialog.DialogHeader>
            <DSDialog.DialogTitle>Delete account</DSDialog.DialogTitle>
          </DSDialog.DialogHeader>
          <DSDialog.DialogBody>
            <div className='flex flex-col gap-16'>
              {Array.from({ length: 10 }).map((_, i) => (
                <ContentPlaceholder key={i} height={100} />
              ))}
              <DS.Input placeholder='Type your email to confirm' data-testid='edge-input' />
            </div>
          </DSDialog.DialogBody>
          <DSDialog.DialogFooter>
            <DSDialog.DialogClose asChild>
              <DS.Button variant='ghost' color='neutral' size='large'>
                Cancel
              </DS.Button>
            </DSDialog.DialogClose>
            <DS.Button variant='primary' color='destructive' size='large'>
              Delete
            </DS.Button>
          </DSDialog.DialogFooter>
        </DSDialog.DialogContent>
      </DSDialog.Dialog>
    </div>
  </DS.VStack>
);

const frameworks = createListCollection({
  items: [
    { label: 'React', value: 'react' },
    { label: 'Vue', value: 'vue' },
    { label: 'Angular', value: 'angular' },
  ],
});

/** A lab Drawer from a lab Dialog: a different kind, so the dialog does not push back. */
export const WithNestedDrawer: Story = () => (
  <DS.VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <Dialog data-testid='dialog'>
        <DialogTrigger asChild>
          <Button variant='outline' color='neutral'>
            Open dialog with drawer inside
          </Button>
        </DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Dialog stays in place</DialogTitle>
          </DialogHeader>
          <DialogBody>
            <VStack gap={12} align='start'>
              <Text>Opening the drawer below must not scale or shift this dialog.</Text>
              <Drawer data-testid='drawer'>
                <DrawerTrigger asChild>
                  <Button variant='outline' color='neutral'>
                    <PanelRight />
                    Open drawer
                  </Button>
                </DrawerTrigger>
                <DrawerContent>
                  <DrawerHeader>
                    <DrawerTitle>Drawer over a dialog</DrawerTitle>
                  </DrawerHeader>
                  <DrawerBody>
                    <div className={placeholder} />
                  </DrawerBody>
                </DrawerContent>
              </Drawer>
            </VStack>
          </DialogBody>
        </DialogContent>
      </Dialog>
    </div>
    {/* DS: WithNestedDrawer (from components/Dialog/Dialog.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DSDialog.Dialog>
        <DSDialog.DialogTrigger asChild>
          <DS.Button variant='outline' color='neutral'>
            Open dialog with drawer inside
          </DS.Button>
        </DSDialog.DialogTrigger>
        <DSDialog.DialogContent>
          <DSDialog.DialogHeader>
            <DSDialog.DialogTitle>Dialog stays in place</DSDialog.DialogTitle>
          </DSDialog.DialogHeader>
          <DSDialog.DialogBody>
            <DS.VStack gap={12} align='start'>
              <DS.Text>Opening the drawer below must not scale or shift this dialog.</DS.Text>
              <DS.Drawer>
                <DS.DrawerTrigger asChild>
                  <DS.Button variant='outline' color='neutral'>
                    <PanelRight />
                    Open drawer
                  </DS.Button>
                </DS.DrawerTrigger>
                <DS.DrawerContent>
                  <DS.DrawerHeader>
                    <DS.DrawerTitle>Drawer over a dialog</DS.DrawerTitle>
                  </DS.DrawerHeader>
                  <DS.DrawerBody>
                    <ContentPlaceholder height={200} />
                  </DS.DrawerBody>
                </DS.DrawerContent>
              </DS.Drawer>
            </DS.VStack>
          </DSDialog.DialogBody>
        </DSDialog.DialogContent>
      </DSDialog.Dialog>
    </div>
  </DS.VStack>
);

/** The lab Select and DropdownMenu in a nested lab dialog (an Ark popup there would be inert). */
export const WithNestedSelect: Story = () => {
  // DS: WithNestedSelect (from components/Dialog/Dialog.stories.tsx)
  const collection = dsCreateListCollection({
    items: [
      { label: 'React', value: 'react' },
      { label: 'Vue', value: 'vue' },
      { label: 'Angular', value: 'angular' },
    ],
  });

  return (
    <DS.VStack gap={32}>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
        <Dialog data-testid='dialog'>
          <DialogTrigger asChild>
            <Button variant='outline' color='neutral'>
              Open dialog with nested select
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>[Level 1] Main Dialog</DialogTitle>
              <Dialog data-testid='nested-dialog'>
                <DialogTrigger asChild>
                  <Button variant='ghost' color='neutral' size='small'>
                    <PanelRight />
                    Open nested dialog
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>[Level 2] With Select</DialogTitle>
                  </DialogHeader>
                  <DialogBody>
                    <VStack gap={12} align='start'>
                      <Select collection={frameworks} data-testid='nested-select'>
                        <SelectButton />
                        <SelectPositioner>
                          <SelectContent>
                            {frameworks.items.map(item => (
                              <SelectOption key={item.value} item={item}>
                                <SelectOptionText>{item.label}</SelectOptionText>
                                <SelectOptionIndicator />
                              </SelectOption>
                            ))}
                          </SelectContent>
                        </SelectPositioner>
                      </Select>
                      <DropdownMenu data-testid='nested-dropdown'>
                        <DropdownMenuTrigger asChild>
                          <Button variant='outline' color='neutral'>
                            Open menu
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent>
                          <DropdownMenuItem>First action</DropdownMenuItem>
                          <DropdownMenuItem>Second action</DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </VStack>
                  </DialogBody>
                </DialogContent>
              </Dialog>
            </DialogHeader>
            <DialogBody>
              <div className={placeholder} />
            </DialogBody>
          </DialogContent>
        </Dialog>
      </div>
      <div data-testid='ds'>
        <p className={label}>DS</p>
        <DSDialog.Dialog>
          <DSDialog.DialogTrigger asChild>
            <DS.Button variant='outline' color='neutral'>
              Open dialog with nested select
            </DS.Button>
          </DSDialog.DialogTrigger>
          <DSDialog.DialogContent>
            <DSDialog.DialogHeader>
              <DSDialog.DialogTitle>[Level 1] Main Dialog</DSDialog.DialogTitle>
              <DSDialog.Dialog>
                <DSDialog.DialogTrigger asChild>
                  <DS.Button variant='ghost' color='neutral' size='small'>
                    <PanelRight />
                    Open nested dialog
                  </DS.Button>
                </DSDialog.DialogTrigger>
                <DSDialog.DialogContent>
                  <DSDialog.DialogHeader>
                    <DSDialog.DialogTitle>[Level 2] With Select</DSDialog.DialogTitle>
                  </DSDialog.DialogHeader>
                  <DSDialog.DialogBody>
                    <DS.VStack gap={12} align='start'>
                      <DS.Select collection={collection} data-testid='nested-select'>
                        <DS.SelectButton />
                        <DS.SelectPositioner>
                          <DS.SelectContent>
                            {collection.items.map(item => (
                              <DS.SelectOption key={item.value} item={item}>
                                <DS.SelectOptionText>{item.label}</DS.SelectOptionText>
                                <DS.SelectOptionIndicator />
                              </DS.SelectOption>
                            ))}
                          </DS.SelectContent>
                        </DS.SelectPositioner>
                      </DS.Select>
                      <DS.DropdownMenu data-testid='nested-dropdown'>
                        <DS.DropdownMenuTrigger asChild>
                          <DS.Button variant='outline' color='neutral'>
                            Open menu
                          </DS.Button>
                        </DS.DropdownMenuTrigger>
                        <DS.DropdownMenuContent>
                          <DS.DropdownMenuItem>First action</DS.DropdownMenuItem>
                          <DS.DropdownMenuItem>Second action</DS.DropdownMenuItem>
                        </DS.DropdownMenuContent>
                      </DS.DropdownMenu>
                    </DS.VStack>
                  </DSDialog.DialogBody>
                </DSDialog.DialogContent>
              </DSDialog.Dialog>
            </DSDialog.DialogHeader>
            <DSDialog.DialogBody>
              <ContentPlaceholder height={200} />
            </DSDialog.DialogBody>
          </DSDialog.DialogContent>
        </DSDialog.Dialog>
      </div>
    </DS.VStack>
  );
};

/** A lab Calendar in a nested dialog: it opens above both, and Escape closes the calendar only. */
export const WithNestedCalendar: Story = () => (
  <DS.VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <Dialog data-testid='dialog'>
        <DialogTrigger asChild>
          <Button variant='outline' color='neutral'>
            Open dialog with nested calendar
          </Button>
        </DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>[Level 1] Main Dialog</DialogTitle>
            <Dialog data-testid='nested-dialog'>
              <DialogTrigger asChild>
                <Button variant='ghost' color='neutral' size='small'>
                  <PanelRight />
                  Open nested dialog
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>[Level 2] With Calendar</DialogTitle>
                </DialogHeader>
                <DialogBody>
                  <Calendar data-testid='nested-calendar'>
                    <CalendarTrigger>
                      <Button variant='outline' color='neutral'>
                        Open calendar
                      </Button>
                    </CalendarTrigger>
                    <CalendarContent>
                      <CalendarBody>
                        <CalendarGrids />
                      </CalendarBody>
                    </CalendarContent>
                  </Calendar>
                </DialogBody>
              </DialogContent>
            </Dialog>
          </DialogHeader>
          <DialogBody>
            <div className={placeholder} />
          </DialogBody>
        </DialogContent>
      </Dialog>
    </div>
    {/* DS: WithNestedCalendar (from components/Dialog/Dialog.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DSDialog.Dialog>
        <DSDialog.DialogTrigger asChild>
          <DS.Button variant='outline' color='neutral'>
            Open dialog with nested calendar
          </DS.Button>
        </DSDialog.DialogTrigger>
        <DSDialog.DialogContent>
          <DSDialog.DialogHeader>
            <DSDialog.DialogTitle>[Level 1] Main Dialog</DSDialog.DialogTitle>
            <DSDialog.Dialog>
              <DSDialog.DialogTrigger asChild>
                <DS.Button variant='ghost' color='neutral' size='small'>
                  <PanelRight />
                  Open nested dialog
                </DS.Button>
              </DSDialog.DialogTrigger>
              <DSDialog.DialogContent>
                <DSDialog.DialogHeader>
                  <DSDialog.DialogTitle>[Level 2] With Calendar</DSDialog.DialogTitle>
                </DSDialog.DialogHeader>
                <DSDialog.DialogBody>
                  <DS.Calendar type='single'>
                    <DS.CalendarTrigger asChild>
                      <DS.Button variant='outline' color='neutral'>
                        Open calendar
                      </DS.Button>
                    </DS.CalendarTrigger>
                    <DS.CalendarContent>
                      <DS.CalendarBody>
                        <DS.CalendarGrids />
                      </DS.CalendarBody>
                    </DS.CalendarContent>
                  </DS.Calendar>
                </DSDialog.DialogBody>
              </DSDialog.DialogContent>
            </DSDialog.Dialog>
          </DSDialog.DialogHeader>
          <DSDialog.DialogBody>
            <ContentPlaceholder height={200} />
          </DSDialog.DialogBody>
        </DSDialog.DialogContent>
      </DSDialog.Dialog>
    </div>
  </DS.VStack>
);

/** Owning `open`: the button outside opens it; every close path goes through `onOpenChange`. */
export const Controlled: Story = () => {
  const [open, setOpen] = useState(false);
  const handleOpen = () => setOpen(true);
  // DS: Controlled (from components/Dialog/Dialog.stories.tsx)
  const [dsOpen, setDsOpen] = useState(false);
  const handleDsOpen = () => setDsOpen(true);

  return (
    <DS.VStack gap={32}>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
        <Button
          variant='outline'
          color='neutral'
          data-testid='open-controlled'
          onClick={handleOpen}
        >
          Open Controlled Dialog
        </Button>
        <Dialog data-testid='dialog' open={open} onOpenChange={setOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Controlled Dialog</DialogTitle>
            </DialogHeader>
            <DialogBody>
              <div className='py-12'>
                <p className='mb-16'>This dialog is controlled externally.</p>
                <div className={placeholder} />
              </div>
            </DialogBody>
            <DialogFooter>
              <DialogClose asChild>
                <Button variant='ghost' color='neutral' size='large'>
                  Cancel
                </Button>
              </DialogClose>
              <Button variant='primary' color='brand' size='large'>
                Save Changes
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
      <div data-testid='ds'>
        <p className={label}>DS</p>
        <DS.Button variant='outline' color='neutral' onClick={handleDsOpen}>
          Open Controlled Dialog
        </DS.Button>
        <DSDialog.Dialog open={dsOpen} onOpenChange={setDsOpen}>
          <DSDialog.DialogContent>
            <DSDialog.DialogHeader>
              <DSDialog.DialogTitle>Controlled Dialog</DSDialog.DialogTitle>
            </DSDialog.DialogHeader>
            <DSDialog.DialogBody>
              <div className='py-12'>
                <p className='mb-16'>This dialog is controlled externally.</p>
                <div className={placeholder} />
              </div>
            </DSDialog.DialogBody>
            <DSDialog.DialogFooter>
              <DSDialog.DialogClose asChild>
                <DS.Button variant='ghost' color='neutral' size='large'>
                  Cancel
                </DS.Button>
              </DSDialog.DialogClose>
              <DS.Button variant='primary' color='brand' size='large'>
                Save Changes
              </DS.Button>
            </DSDialog.DialogFooter>
          </DSDialog.DialogContent>
        </DSDialog.Dialog>
      </div>
    </DS.VStack>
  );
};

/**
 * Lab only: `await confirm({ … })` from `@wallarm-org/behaviors` asks through the `ConfirmHost`
 * mounted once near the root, and resolves `true` for the agreeing button. `requiresHuman` refuses
 * an agent's press on it.
 */
export const Confirm: Story = () => {
  const [answer, setAnswer] = useState('Not asked yet');
  const handleDelete = async () => {
    const agreed = await confirm({
      title: 'Delete project?',
      description: 'Its rules and history are removed for good.',
      confirmLabel: 'Delete',
      tone: 'destructive',
      requiresHuman: true,
    });
    setAnswer(agreed ? 'Deleted' : 'Kept');
  };

  return (
    <VStack gap={16}>
      <ConfirmHost data-testid='confirm-dialog' />
      <Button variant='outline' color='neutral' data-testid='delete' onClick={handleDelete}>
        Delete project
      </Button>
      <Text data-testid='answer'>{answer}</Text>
    </VStack>
  );
};

export const NoClosableOnEsc: Story = () => (
  <DS.VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <Dialog data-testid='dialog' closeOnEscape={false}>
        <DialogTrigger asChild>
          <Button variant='outline' color='neutral'>
            Open Dialog
          </Button>
        </DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Dialog Title</DialogTitle>
          </DialogHeader>
          <DialogBody>
            <div className={placeholder} />
          </DialogBody>
        </DialogContent>
      </Dialog>
    </div>
    {/* DS: NoClosableOnEsc (from components/Dialog/Dialog.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DSDialog.Dialog closeOnEscape={false}>
        <DSDialog.DialogTrigger asChild>
          <DS.Button variant='outline' color='neutral'>
            Open Dialog
          </DS.Button>
        </DSDialog.DialogTrigger>
        <DSDialog.DialogContent>
          <DSDialog.DialogHeader>
            <DSDialog.DialogTitle>Dialog Title</DSDialog.DialogTitle>
          </DSDialog.DialogHeader>
          <DSDialog.DialogBody>
            <div className={placeholder} />
          </DSDialog.DialogBody>
        </DSDialog.DialogContent>
      </DSDialog.Dialog>
    </div>
  </DS.VStack>
);

// components/Dialog/Dialog.stories.tsx NoOverlay text, so the page behind matches.
const TEXT_BEFORE =
  "Lorem Ipsum is simply dummy text of the printing and typesetting industry. Lorem Ipsum has been the industry's standard dummy text ever since the 1500s, when an unknown printer took a galley of type and scrambled it to make a type specimen book. It has survived not only five centuries, but also the leap into electronic typesetting, remaining essentially unchanged. It was popularised in the 1960s with the release of Letraset sheets containing Lorem Ipsum passages, and more recently with desktop publishing software like Aldus PageMaker including versions of Lorem Ipsum. Why do we use it? It is a long established fact that a reader will be distracted by the readable content of a page when looking at its layout. The point of using Lorem Ipsum is that it has a more-or-less normal distribution of letters, as opposed to using 'Content here, content here', making it look like readable English. Many desktop publishing packages and web page editors now use Lorem Ipsum as their default model text, and a search for 'lorem ipsum' will uncover many web sites still in their infancy. Various versions have evolved over the years, sometimes by accident, sometimes on purpose (injected humour and the like).";
const TEXT_AFTER =
  'Where does it come from? Contrary to popular belief, Lorem Ipsum is not simply random text. It has roots in a piece of classical Latin literature from 45 BC, making it over 2000 years old. Richard McClintock, a Latin professor at Hampden-Sydney College in Virginia, looked up one of the more obscure Latin words, consectetur, from a Lorem Ipsum passage, and going through the cites of the word in classical literature, discovered the undoubtable source. Lorem Ipsum comes from sections 1.10.32 and 1.10.33 of "de Finibus Bonorum et Malorum" (The Extremes of Good and Evil) by Cicero, written in 45 BC. This book is a treatise on the theory of ethics, very popular during the Renaissance. The first line of Lorem Ipsum, "Lorem ipsum dolor sit amet..", comes from a line in section 1.10.32. The standard chunk of Lorem Ipsum used since the 1500s is reproduced below for those interested. Sections 1.10.32 and 1.10.33 from "de Finibus Bonorum et Malorum" by Cicero are also reproduced in their exact original form, accompanied by English versions from the 1914 translation by H. Rackham.';

export const NoOverlay: Story = () => (
  <DS.VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <VStack gap={12}>
        <Text>{TEXT_BEFORE}</Text>
        <Dialog data-testid='dialog' overlay={false}>
          <DialogTrigger asChild>
            <Button variant='outline' color='neutral'>
              Open without Overlay
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>No Overlay</DialogTitle>
            </DialogHeader>
            <DialogBody>
              <div className='py-12'>
                <p>This dialog has no overlay backdrop.</p>
              </div>
            </DialogBody>
          </DialogContent>
        </Dialog>
        <Text>{TEXT_AFTER}</Text>
      </VStack>
    </div>
    {/* DS: NoOverlay (from components/Dialog/Dialog.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.VStack gap={12}>
        <DS.Text>
          Lorem Ipsum is simply dummy text of the printing and typesetting industry. Lorem Ipsum has
          been the industry's standard dummy text ever since the 1500s, when an unknown printer took
          a galley of type and scrambled it to make a type specimen book. It has survived not only
          five centuries, but also the leap into electronic typesetting, remaining essentially
          unchanged. It was popularised in the 1960s with the release of Letraset sheets containing
          Lorem Ipsum passages, and more recently with desktop publishing software like Aldus
          PageMaker including versions of Lorem Ipsum. Why do we use it? It is a long established
          fact that a reader will be distracted by the readable content of a page when looking at
          its layout. The point of using Lorem Ipsum is that it has a more-or-less normal
          distribution of letters, as opposed to using 'Content here, content here', making it look
          like readable English. Many desktop publishing packages and web page editors now use Lorem
          Ipsum as their default model text, and a search for 'lorem ipsum' will uncover many web
          sites still in their infancy. Various versions have evolved over the years, sometimes by
          accident, sometimes on purpose (injected humour and the like).
        </DS.Text>
        <DSDialog.Dialog overlay={false}>
          <DSDialog.DialogTrigger asChild>
            <DS.Button variant='outline' color='neutral'>
              Open without Overlay
            </DS.Button>
          </DSDialog.DialogTrigger>
          <DSDialog.DialogContent>
            <DSDialog.DialogHeader>
              <DSDialog.DialogTitle>No Overlay</DSDialog.DialogTitle>
            </DSDialog.DialogHeader>
            <DSDialog.DialogBody>
              <div className='py-12'>
                <p>This dialog has no overlay backdrop.</p>
              </div>
            </DSDialog.DialogBody>
          </DSDialog.DialogContent>
        </DSDialog.Dialog>
        <DS.Text>
          Where does it come from? Contrary to popular belief, Lorem Ipsum is not simply random
          text. It has roots in a piece of classical Latin literature from 45 BC, making it over
          2000 years old. Richard McClintock, a Latin professor at Hampden-Sydney College in
          Virginia, looked up one of the more obscure Latin words, consectetur, from a Lorem Ipsum
          passage, and going through the cites of the word in classical literature, discovered the
          undoubtable source. Lorem Ipsum comes from sections 1.10.32 and 1.10.33 of "de Finibus
          Bonorum et Malorum" (The Extremes of Good and Evil) by Cicero, written in 45 BC. This book
          is a treatise on the theory of ethics, very popular during the Renaissance. The first line
          of Lorem Ipsum, "Lorem ipsum dolor sit amet..", comes from a line in section 1.10.32. The
          standard chunk of Lorem Ipsum used since the 1500s is reproduced below for those
          interested. Sections 1.10.32 and 1.10.33 from "de Finibus Bonorum et Malorum" by Cicero
          are also reproduced in their exact original form, accompanied by English versions from the
          1914 translation by H. Rackham.
        </DS.Text>
      </DS.VStack>
    </div>
  </DS.VStack>
);

/** Three levels: each open level pushes the ones under it back (scale, then translate). */
export const WithNested: Story = () => (
  <DS.VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <Dialog data-testid='level-1'>
        <DialogTrigger asChild>
          <Button variant='outline' color='neutral'>
            1st level dialog
          </Button>
        </DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>[Level 1] Main Dialog</DialogTitle>
            <Dialog data-testid='level-2'>
              <DialogTrigger asChild>
                <Button variant='ghost' color='neutral' size='small'>
                  <PanelRight />
                  2nd level dialog
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>[Level 2] Detail View</DialogTitle>
                  <Dialog data-testid='level-3'>
                    <DialogTrigger asChild>
                      <Button variant='ghost' color='neutral' size='small'>
                        <PanelRight />
                        3nd level dialog
                      </Button>
                    </DialogTrigger>
                    <DialogContent>
                      <DialogHeader>
                        <DialogTitle>[Level 3] Deep Nested</DialogTitle>
                      </DialogHeader>
                      <DialogBody>
                        <VStack gap={12} align='start'>
                          <Text>Level 3! Unlimited nesting works.</Text>
                          <div className={placeholder150} />
                        </VStack>
                      </DialogBody>
                      <DialogFooter>
                        <DialogClose asChild>
                          <Button size='large' variant='ghost' color='neutral'>
                            Back
                          </Button>
                        </DialogClose>
                      </DialogFooter>
                    </DialogContent>
                  </Dialog>
                </DialogHeader>
                <DialogBody>
                  <VStack gap={12} align='start'>
                    <Text>This is Level 2 dialog. Main dialog is pushed back.</Text>
                    <div className={placeholder150} />
                  </VStack>
                </DialogBody>
                <DialogFooter>
                  <DialogClose asChild>
                    <Button variant='ghost' color='neutral' size='large'>
                      Back
                    </Button>
                  </DialogClose>
                  <Button variant='primary' color='brand' size='large'>
                    Apply
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </DialogHeader>
          <DialogBody>
            <VStack gap={12} align='start'>
              <Text>This is Level 1 dialog. Click above to open nested dialogs:</Text>
              <div className={placeholder150} />
            </VStack>
          </DialogBody>
          <DialogFooter>
            <DialogClose asChild>
              <Button variant='ghost' color='neutral' size='large'>
                Cancel
              </Button>
            </DialogClose>
            <Button variant='primary' color='brand' size='large'>
              Save
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
    {/* DS: WithNested (from components/Dialog/Dialog.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DSDialog.Dialog>
        <DSDialog.DialogTrigger asChild>
          <DS.Button variant='outline' color='neutral'>
            1st level dialog
          </DS.Button>
        </DSDialog.DialogTrigger>
        <DSDialog.DialogContent>
          <DSDialog.DialogHeader>
            <DSDialog.DialogTitle>[Level 1] Main Dialog</DSDialog.DialogTitle>
            {/* Level 2 dialog */}
            <DSDialog.Dialog>
              <DSDialog.DialogTrigger asChild>
                <DS.Button variant='ghost' color='neutral' size='small'>
                  <PanelRight />
                  2nd level dialog
                </DS.Button>
              </DSDialog.DialogTrigger>
              <DSDialog.DialogContent>
                <DSDialog.DialogHeader>
                  <DSDialog.DialogTitle>[Level 2] Detail View</DSDialog.DialogTitle>
                  {/* Level 3 dialog */}
                  <DSDialog.Dialog>
                    <DSDialog.DialogTrigger asChild>
                      <DS.Button variant='ghost' color='neutral' size='small'>
                        <PanelRight />
                        3nd level dialog
                      </DS.Button>
                    </DSDialog.DialogTrigger>
                    <DSDialog.DialogContent>
                      <DSDialog.DialogHeader>
                        <DSDialog.DialogTitle>[Level 3] Deep Nested</DSDialog.DialogTitle>
                      </DSDialog.DialogHeader>
                      <DSDialog.DialogBody>
                        <DS.VStack gap={12} align='start'>
                          <DS.Text>Level 3! Unlimited nesting works.</DS.Text>
                          <ContentPlaceholder height={150} />
                        </DS.VStack>
                      </DSDialog.DialogBody>
                      <DSDialog.DialogFooter>
                        <DSDialog.DialogClose asChild>
                          <DS.Button size='large' variant='ghost' color='neutral'>
                            Back
                          </DS.Button>
                        </DSDialog.DialogClose>
                      </DSDialog.DialogFooter>
                    </DSDialog.DialogContent>
                  </DSDialog.Dialog>
                </DSDialog.DialogHeader>
                <DSDialog.DialogBody>
                  <DS.VStack gap={12} align='start'>
                    <DS.Text>This is Level 2 dialog. Main dialog is pushed back.</DS.Text>
                    <ContentPlaceholder height={150} />
                  </DS.VStack>
                </DSDialog.DialogBody>
                <DSDialog.DialogFooter>
                  <DSDialog.DialogClose asChild>
                    <DS.Button variant='ghost' color='neutral' size='large'>
                      Back
                    </DS.Button>
                  </DSDialog.DialogClose>
                  <DS.Button variant='primary' color='brand' size='large'>
                    Apply
                  </DS.Button>
                </DSDialog.DialogFooter>
              </DSDialog.DialogContent>
            </DSDialog.Dialog>
          </DSDialog.DialogHeader>
          <DSDialog.DialogBody>
            <DS.VStack gap={12} align='start'>
              <DS.Text>This is Level 1 dialog. Click above to open nested dialogs:</DS.Text>
              <ContentPlaceholder height={150} />
            </DS.VStack>
          </DSDialog.DialogBody>
          <DSDialog.DialogFooter>
            <DSDialog.DialogClose asChild>
              <DS.Button variant='ghost' color='neutral' size='large'>
                Cancel
              </DS.Button>
            </DSDialog.DialogClose>
            <DS.Button variant='primary' color='brand' size='large'>
              Save
            </DS.Button>
          </DSDialog.DialogFooter>
        </DSDialog.DialogContent>
      </DSDialog.Dialog>
    </div>
  </DS.VStack>
);

/**
 * The lab Tabs around the header, list and body. DS `Tabs asChild` renders no element there; the
 * lab Tabs root is `display: contents`, so the three stay the content's own flex items.
 */
export const WithTabs: Story = () => {
  const [activeTab, setActiveTab] = useState<string | null>('tab1');
  // DS: WithTabs (from components/Dialog/Dialog.stories.tsx)
  const [dsActiveTab, setDsActiveTab] = useState('tab1');

  return (
    <DS.VStack gap={32}>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
        <Dialog data-testid='dialog' width={960}>
          <DialogTrigger asChild>
            <Button variant='outline' color='neutral'>
              Open Dialog with Tabs
            </Button>
          </DialogTrigger>
          <DialogContent>
            <Tabs value={activeTab} onValueChange={setActiveTab} className='contents'>
              <DialogHeader>
                <DialogTitle>Tabbed Content</DialogTitle>
              </DialogHeader>
              <TabsList>
                <TabsTrigger value='tab1'>General</TabsTrigger>
                <TabsTrigger value='tab2'>Settings</TabsTrigger>
                <TabsTrigger value='tab3'>Advanced</TabsTrigger>
              </TabsList>
              <DialogBody>
                <div className='pt-12'>
                  <TabsContent value='tab1'>
                    <h3 className='text-lg font-medium mb-8'>General Settings</h3>
                    <div className={placeholder300} />
                  </TabsContent>
                  <TabsContent value='tab2'>
                    <h3 className='text-lg font-medium mb-8'>Configuration</h3>
                    <div className={placeholder300} />
                  </TabsContent>
                  <TabsContent value='tab3'>
                    <h3 className='text-lg font-medium mb-8'>Advanced Options</h3>
                    <div className={placeholder300} />
                  </TabsContent>
                </div>
              </DialogBody>
            </Tabs>
            <DialogFooter>
              <DialogClose asChild>
                <Button variant='ghost' color='neutral' size='large'>
                  Cancel
                </Button>
              </DialogClose>
              <Button variant='primary' color='brand' size='large'>
                Apply Settings
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
      <div data-testid='ds'>
        <p className={label}>DS</p>
        <DSDialog.Dialog width={960}>
          <DSDialog.DialogTrigger asChild>
            <DS.Button variant='outline' color='neutral'>
              Open Dialog with Tabs
            </DS.Button>
          </DSDialog.DialogTrigger>
          <DSDialog.DialogContent>
            <DS.Tabs value={dsActiveTab} onChange={setDsActiveTab} asChild>
              <DSDialog.DialogHeader>
                <DSDialog.DialogTitle>Tabbed Content</DSDialog.DialogTitle>
              </DSDialog.DialogHeader>
              <DS.TabsList>
                <DS.TabsTrigger value='tab1'>General</DS.TabsTrigger>
                <DS.TabsTrigger value='tab2'>Settings</DS.TabsTrigger>
                <DS.TabsTrigger value='tab3'>Advanced</DS.TabsTrigger>
              </DS.TabsList>
              <DSDialog.DialogBody>
                <div className='pt-12'>
                  <DS.TabsContent value='tab1'>
                    <h3 className='text-lg font-medium mb-8'>General Settings</h3>
                    <ContentPlaceholder height={300} />
                  </DS.TabsContent>
                  <DS.TabsContent value='tab2'>
                    <h3 className='text-lg font-medium mb-8'>Configuration</h3>
                    <ContentPlaceholder height={300} />
                  </DS.TabsContent>
                  <DS.TabsContent value='tab3'>
                    <h3 className='text-lg font-medium mb-8'>Advanced Options</h3>
                    <ContentPlaceholder height={300} />
                  </DS.TabsContent>
                </div>
              </DSDialog.DialogBody>
            </DS.Tabs>
            <DSDialog.DialogFooter>
              <DSDialog.DialogClose asChild>
                <DS.Button variant='ghost' color='neutral' size='large'>
                  Cancel
                </DS.Button>
              </DSDialog.DialogClose>
              <DS.Button variant='primary' color='brand' size='large'>
                Apply Settings
              </DS.Button>
            </DSDialog.DialogFooter>
          </DSDialog.DialogContent>
        </DSDialog.Dialog>
      </div>
    </DS.VStack>
  );
};
