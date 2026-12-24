import { useCopy } from '@wallarm-org/behaviors/react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';

import { Check, Copy } from '../../../../icons';
import { buttonBaseRecipe, buttonRecipe, cn } from '../../../../recipes';

// The example of the "createCopy" page: a copy button for an API token.

const meta = {
  title: 'Behaviors/Examples/Behaviors/Selection/createCopy',
  tags: ['!dev', '!autodocs'],
} satisfies Meta;

export default meta;

const TOKEN = 'wlrm_7f3a9c21e4b8';
const field = 'flex items-center gap-8 font-mono text-sm text-text-primary';

/** Press Copy token: the icon turns to a check and the label to "Copied" for two seconds, and a screen reader hears "Copied". */
export const Basic: StoryFn = () => {
  const { copied, copy } = useCopy();
  const handleClick = () => copy(TOKEN);
  return (
    <div data-testid='create-copy-basic' className={field}>
      <span>{TOKEN}</span>
      <button
        type='button'
        className={cn(buttonBaseRecipe({ size: 'small' }), buttonRecipe({ variant: 'secondary' }))}
        onClick={handleClick}
      >
        {copied ? <Check /> : <Copy />}
        {copied ? 'Copied' : 'Copy token'}
      </button>
    </div>
  );
};
