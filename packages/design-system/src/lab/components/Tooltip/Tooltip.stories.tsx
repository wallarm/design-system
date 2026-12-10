import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import { Button } from '../../../components/Button';
import * as DSDialog from '../../../components/Dialog';
import { Kbd } from '../../../components/Kbd';
import { VStack } from '../../../components/Stack';
import { Text } from '../../../components/Text';
import { ChevronRight } from '../../../icons';
import * as DS from '../../../index';
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '../Dialog';
import { Tooltip, TooltipContent, TooltipTrigger } from './index';

const DESCRIPTION = [
  'The lab Tooltip (behaviors `tooltip` primitive) above, today’s Ark `Tooltip` story below, in the same state.',
  'Look and behavior are meant to be the same: it opens 400ms after the pointer moves on the trigger, or at once on keyboard focus (not on a click focus), closes 150ms after the pointer leaves, on blur, on a press or click on the trigger, on Escape and on scroll; a second tooltip opens at once while one is up, and only one is open.',
  'What differs is API only: `onOpenChange(open, details)` can veto with `details.cancel()`, `positioning` is a DS type, and `ids` is gone (a tooltip on a popover’s button nests its trigger around the popover’s, see the lab Popover `WithTooltip`).',
  'Not copied from Ark: a disabled tooltip ignores the pointer leaving and then never opens on hover again once enabled; one Escape closes both an open tooltip and an open popover (the lab closes only the top layer, the tooltip, first).',
].join(' ');

const meta = {
  title: 'Behaviors/Components/Tooltip',
  component: Tooltip,
  subcomponents: { TooltipContent, TooltipTrigger },
  parameters: {
    layout: 'centered',
    docs: { description: { component: DESCRIPTION } },
  },
} satisfies Meta<typeof Tooltip>;

export default meta;

type Story = StoryFn<typeof meta>;

const label = 'text-xs text-text-secondary mb-8';

export const Basic: Story = () => (
  <DS.VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <Tooltip data-testid='tooltip'>
        <TooltipTrigger asChild>
          <Button variant='outline' color='neutral'>
            <ChevronRight />
          </Button>
        </TooltipTrigger>
        <TooltipContent>Right</TooltipContent>
      </Tooltip>
    </div>
    {/* DS: Basic (from components/Tooltip/Tooltip.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.Tooltip data-testid='tooltip'>
        <DS.TooltipTrigger asChild>
          <DS.Button variant='outline' color='neutral'>
            <ChevronRight />
          </DS.Button>
        </DS.TooltipTrigger>
        <DS.TooltipContent>Right</DS.TooltipContent>
      </DS.Tooltip>
    </div>
  </DS.VStack>
);

export const WithDescription: Story = () => (
  <DS.VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <Tooltip>
        <TooltipTrigger asChild>
          <Button variant='outline' color='neutral'>
            <ChevronRight />
          </Button>
        </TooltipTrigger>
        <TooltipContent>
          <Text size='xs' weight='medium'>
            Title
          </Text>
          <Text size='xs'>Description</Text>
        </TooltipContent>
      </Tooltip>
    </div>
    {/* DS: WithDescription (from components/Tooltip/Tooltip.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.Tooltip>
        <DS.TooltipTrigger asChild>
          <DS.Button variant='outline' color='neutral'>
            <ChevronRight />
          </DS.Button>
        </DS.TooltipTrigger>
        <DS.TooltipContent>
          <DS.Text size='xs' weight='medium'>
            Title
          </DS.Text>
          <DS.Text size='xs'>Description</DS.Text>
        </DS.TooltipContent>
      </DS.Tooltip>
    </div>
  </DS.VStack>
);

/** Checks that the tooltip shows above the dialogs it is in. */
export const WithNestedDialog: Story = () => (
  <DS.VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <Dialog>
        <DialogTrigger asChild>
          <Button variant='outline' color='neutral'>
            Open dialog with nested tooltip
          </Button>
        </DialogTrigger>

        <DialogContent>
          <DialogHeader>
            <DialogTitle>[Level 1] Main Dialog</DialogTitle>
          </DialogHeader>

          <DialogBody>
            <Dialog>
              <DialogTrigger asChild>
                <Button variant='ghost' color='neutral' size='small'>
                  Open nested dialog
                </Button>
              </DialogTrigger>

              <DialogContent>
                <DialogHeader>
                  <DialogTitle>[Level 2] With Tooltip</DialogTitle>
                </DialogHeader>

                <DialogBody>
                  <Tooltip data-testid='nested-tooltip' interactive>
                    <TooltipTrigger asChild>
                      <Button variant='outline' color='neutral'>
                        Hover me
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent>Tooltip above the dialog</TooltipContent>
                  </Tooltip>
                </DialogBody>
              </DialogContent>
            </Dialog>
          </DialogBody>
        </DialogContent>
      </Dialog>
    </div>
    {/* DS: WithNestedDialog (from components/Tooltip/Tooltip.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DSDialog.Dialog>
        <DSDialog.DialogTrigger asChild>
          <DS.Button variant='outline' color='neutral'>
            Open dialog with nested tooltip
          </DS.Button>
        </DSDialog.DialogTrigger>
        <DSDialog.DialogContent>
          <DSDialog.DialogHeader>
            <DSDialog.DialogTitle>[Level 1] Main Dialog</DSDialog.DialogTitle>
          </DSDialog.DialogHeader>
          <DSDialog.DialogBody>
            <DSDialog.Dialog>
              <DSDialog.DialogTrigger asChild>
                <DS.Button variant='ghost' color='neutral' size='small'>
                  Open nested dialog
                </DS.Button>
              </DSDialog.DialogTrigger>
              <DSDialog.DialogContent>
                <DSDialog.DialogHeader>
                  <DSDialog.DialogTitle>[Level 2] With Tooltip</DSDialog.DialogTitle>
                </DSDialog.DialogHeader>
                <DSDialog.DialogBody>
                  <DS.Tooltip data-testid='nested-tooltip' interactive>
                    <DS.TooltipTrigger asChild>
                      <DS.Button variant='outline' color='neutral'>
                        Hover me
                      </DS.Button>
                    </DS.TooltipTrigger>
                    <DS.TooltipContent>Tooltip above the dialog</DS.TooltipContent>
                  </DS.Tooltip>
                </DSDialog.DialogBody>
              </DSDialog.DialogContent>
            </DSDialog.Dialog>
          </DSDialog.DialogBody>
        </DSDialog.DialogContent>
      </DSDialog.Dialog>
    </div>
  </DS.VStack>
);

export const WithKbd: Story = () => (
  <DS.VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <Tooltip>
        <TooltipTrigger asChild>
          <Button variant='outline' color='neutral'>
            <ChevronRight />
          </Button>
        </TooltipTrigger>
        <TooltipContent>
          Add instance <Kbd>⌘</Kbd>
        </TooltipContent>
      </Tooltip>
    </div>
    {/* DS: WithKbd (from components/Tooltip/Tooltip.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.Tooltip>
        <DS.TooltipTrigger asChild>
          <DS.Button variant='outline' color='neutral'>
            <ChevronRight />
          </DS.Button>
        </DS.TooltipTrigger>
        <DS.TooltipContent>
          Add instance <DS.Kbd>⌘</DS.Kbd>
        </DS.TooltipContent>
      </DS.Tooltip>
    </div>
  </DS.VStack>
);
