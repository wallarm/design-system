import type { FormEvent } from 'react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import {
  PasswordInputControl,
  PasswordInputRoot,
  PasswordInputToggle,
} from '@wallarm-org/behaviors/react';
import { Eye, EyeOff } from '../../icons';
import {
  buttonBaseRecipe,
  buttonRecipe,
  cn,
  inputGroupAddonRecipe,
  inputGroupPartRecipe,
  inputRecipe,
} from '../../recipes';

const meta = {
  title: 'Behaviors/Primitives/PasswordInput',
  component: PasswordInputRoot,
} satisfies Meta<typeof PasswordInputRoot>;

export default meta;

const root = cn(inputGroupPartRecipe({ size: 'default' }), 'w-240');
const control = inputRecipe({ error: false, size: 'default' });
const addon = inputGroupAddonRecipe({ align: 'inline-end', variant: 'ghost' });
const toggle =
  'flex cursor-pointer disabled:cursor-not-allowed disabled:opacity-50 text-icon-secondary';
const action = cn(
  buttonBaseRecipe({ size: 'medium', fullWidth: false }),
  buttonRecipe({ variant: 'primary', color: 'brand' }),
);
// The toggle writes `data-visible` while the password shows: one icon each way.
const eye = 'in-data-visible:hidden';
const eyeOff = 'hidden in-data-visible:block';
const hint = 'text-xs text-text-secondary mt-4 hidden group-has-[[data-capslock]]:block';

/** Type a password, then press Show password: the text shows and focus stays in the field, with the caret where it was. With Caps Lock on, the field says so. */
export const Basic: StoryFn<typeof meta> = () => (
  <div className='group'>
    <PasswordInputRoot data-testid='password-input' role='group' className={root}>
      <PasswordInputControl
        dataSlot='input'
        aria-label='Password'
        placeholder='Password'
        className={control}
      />
      <div className={addon}>
        <PasswordInputToggle aria-label='Show password' className={toggle}>
          <Eye size='md' className={eye} />
          <EyeOff size='md' className={eyeOff} />
        </PasswordInputToggle>
      </div>
    </PasswordInputRoot>
    <p className={hint}>Caps Lock is on</p>
  </div>
);

/** Show the password, then press Sign in: the field turns back into a password field before the form submits. */
export const HidesOnSubmit: StoryFn<typeof meta> = () => {
  const handleSubmit = (event: FormEvent) => event.preventDefault();
  return (
    <form className='flex items-center gap-8' onSubmit={handleSubmit}>
      <PasswordInputRoot
        data-testid='sign-in-password'
        role='group'
        className={root}
        defaultVisible
        defaultValue='hunter2'
      >
        <PasswordInputControl dataSlot='input' aria-label='Password' className={control} />
        <div className={addon}>
          <PasswordInputToggle aria-label='Show password' className={toggle}>
            <Eye size='md' className={eye} />
            <EyeOff size='md' className={eyeOff} />
          </PasswordInputToggle>
        </div>
      </PasswordInputRoot>
      <button type='submit' className={action}>
        Sign in
      </button>
    </form>
  );
};
