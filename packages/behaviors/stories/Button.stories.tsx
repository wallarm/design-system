import { type FormEvent, useState } from 'react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import type { ButtonActionDetails } from '@wallarm-org/behaviors';
import {
  ButtonRoot,
  Portal,
  TooltipContent,
  TooltipPositioner,
  TooltipRoot,
  TooltipTrigger,
} from '@wallarm-org/behaviors/react';
import { ArrowRight, Trash } from './icons';

const meta = {
  title: 'Behaviors/Primitives/Button',
  component: ButtonRoot,
  parameters: { layout: 'centered' },
} satisfies Meta<typeof ButtonRoot>;

export default meta;

const wait = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

/** Three buttons: Save rule, Cancel, and Archive, natively disabled, which Tab skips. An icon-only button is named by `aria-label`. */
export const Basic: StoryFn<typeof meta> = () => (
  <div>
    <ButtonRoot data-testid='button-save'>Save rule</ButtonRoot>
    <ButtonRoot>Cancel</ButtonRoot>
    <ButtonRoot disabled>Archive</ButtonRoot>
    <ButtonRoot aria-label='Delete rule'>
      <Trash />
    </ButtonRoot>
  </div>
);

/**
 * Press Deploy: `onClick` returns a Promise, so the button is pending (`aria-busy`,
 * `aria-disabled`, `data-pending`) for a second and a half, keeps focus, and ignores presses
 * meanwhile. After a second a screen reader hears "Deploying". The count goes up once per deploy.
 */
export const Pending: StoryFn<typeof meta> = () => {
  const [deployed, setDeployed] = useState(0);
  const [source, setSource] = useState('—');

  const handleDeploy = async (_event: unknown, details: ButtonActionDetails) => {
    await wait(1500);
    setDeployed(count => count + 1);
    setSource(details.source);
  };

  return (
    <div>
      <ButtonRoot
        data-testid='button-deploy'
        pendingAnnouncement='Deploying'
        onClick={handleDeploy}
      >
        Deploy
      </ButtonRoot>
      <output data-testid='button-deployed'>
        Deployed {deployed} times, last by {source}
      </output>
    </div>
  );
};

/** The app runs the wait itself: press Sync, and `pending` holds the button while the page syncs. Nothing is announced, since the wait isn't the press's own. */
export const PendingProp: StoryFn<typeof meta> = () => {
  const [syncing, setSyncing] = useState(false);

  const handleSync = () => {
    setSyncing(true);
    setTimeout(() => setSyncing(false), 1500);
  };

  return (
    <div>
      <ButtonRoot data-testid='button-sync' pending={syncing} onClick={handleSync}>
        {syncing ? 'Syncing…' : 'Sync'}
      </ButtonRoot>
    </div>
  );
};

/** Press Publish: its Promise rejects after half a second. The button is usable again, and `onActionError` shows the reason below. */
export const ActionError: StoryFn<typeof meta> = () => {
  const [error, setError] = useState<string | null>(null);

  const handlePublish = async () => {
    setError(null);
    await wait(500);
    throw new Error('The rule set is locked by another deploy.');
  };
  const handleActionError = (reason: unknown) =>
    setError(reason instanceof Error ? reason.message : String(reason));

  return (
    <div>
      <ButtonRoot
        data-testid='button-publish'
        onClick={handlePublish}
        onActionError={handleActionError}
      >
        Publish
      </ButtonRoot>
      {error && (
        <p role='alert' data-testid='button-error'>
          {error}
        </p>
      )}
    </div>
  );
};

/**
 * `focusableWhenDisabled` keeps a disabled button in the tab order with `aria-disabled`: Tab to
 * Deploy, and the tooltip that says why opens on focus. A press does nothing.
 */
export const FocusableWhenDisabled: StoryFn<typeof meta> = () => (
  <TooltipRoot data-testid='button-why'>
    <TooltipTrigger asChild>
      <ButtonRoot disabled focusableWhenDisabled data-testid='button-disabled'>
        Deploy
      </ButtonRoot>
    </TooltipTrigger>
    <Portal>
      <TooltipPositioner>
        <TooltipContent>Fix the failing checks first</TooltipContent>
      </TooltipPositioner>
    </Portal>
  </TooltipRoot>
);

/**
 * `asChild` renders your element. A link stays a link, and a disabled one gets `aria-disabled`,
 * leaves the tab order and doesn't navigate. Any other element, like the `span`, becomes a
 * `role="button"` with a tab stop that Enter and Space press.
 */
export const AsChild: StoryFn<typeof meta> = () => {
  const [presses, setPresses] = useState(0);

  const handlePress = () => setPresses(count => count + 1);

  return (
    <div>
      <ButtonRoot asChild>
        <a href='#docs' data-testid='button-link'>
          Read the docs
          <ArrowRight />
        </a>
      </ButtonRoot>
      <ButtonRoot asChild disabled>
        <a href='#changelog' data-testid='button-link-disabled'>
          Changelog
        </a>
      </ButtonRoot>
      <ButtonRoot asChild onClick={handlePress}>
        <span data-testid='button-span'>Pressed {presses} times</span>
      </ButtonRoot>
    </div>
  );
};

/**
 * A button in a form is `type="button"` unless you say otherwise: Preview doesn't submit. Save
 * (`type="submit"`) does, and Reset (`type="reset"`) resets. Press Lock: the disabled `<fieldset>`
 * disables every button in it.
 */
export const InForm: StoryFn<typeof meta> = () => {
  const [submitted, setSubmitted] = useState(0);
  const [locked, setLocked] = useState(false);

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    setSubmitted(count => count + 1);
  };
  const handleLock = () => setLocked(value => !value);

  return (
    <form onSubmit={handleSubmit} data-testid='button-form'>
      <div>
        <ButtonRoot aria-pressed={locked} onClick={handleLock} data-testid='button-lock'>
          Lock
        </ButtonRoot>
      </div>
      <fieldset disabled={locked}>
        <legend>Rule name</legend>
        <input aria-label='Rule name' defaultValue='Block scanners' />
        <div>
          <ButtonRoot>Preview</ButtonRoot>
          <ButtonRoot type='reset'>Reset</ButtonRoot>
          <ButtonRoot type='submit'>Save</ButtonRoot>
        </div>
      </fieldset>
      <output data-testid='button-submitted'>Submitted {submitted} times</output>
    </form>
  );
};
