import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import {
  AutocompleteContent,
  AutocompleteEmpty,
  AutocompleteGroup,
  AutocompleteGroupLabel,
  AutocompleteInput,
  AutocompleteItem,
  AutocompleteItemText,
  AutocompleteLabel,
  AutocompleteList,
  AutocompleteRoot,
} from '@wallarm-org/behaviors/react';
import {
  cn,
  fieldLabelClasses,
  inputRecipe,
  menuGroupLabelRecipe,
  menuItemRecipe,
  menuPanelClasses,
} from '../../recipes';

const meta = {
  title: 'Behaviors Lab/Primitives/Autocomplete',
  component: AutocompleteRoot,
  parameters: {
    layout: 'centered',
    docs: {
      description: {
        component:
          'Autocomplete primitive on the behaviors kernel, styled with the DS recipes: a `role="combobox"` text field whose text is the value, with suggestions that filter as you type. Focus stays in the field; ArrowUp/ArrowDown move the highlight (named by `aria-activedescendant`), Enter or a press fills the field with the suggestion, Escape closes. `inlineComplete` completes the text with the first match, the rest selected; `filter="fuzzy"` matches letters in order. While an input method composes, the list keeps its last filter.',
      },
    },
  },
} satisfies Meta<typeof AutocompleteRoot>;

export default meta;

const fieldClass = inputRecipe({ error: false });
const panelClass = cn(menuPanelClasses, 'w-240 max-h-240');
// The core hides suggestions that don't match with `hidden`, which `flex` would override.
const itemClass = cn(menuItemRecipe({ variant: 'default' }), '[&[hidden]]:hidden');
// What the field's text matched, marked in place: bold, on the item's own background.
const matchClass = '[&_mark]:bg-transparent [&_mark]:font-semibold [&_mark]:text-text-primary';
const groupLabelClass = menuGroupLabelRecipe();

const COUNTRIES = ['Argentina', 'Armenia', 'Australia', 'Austria', 'Belgium', 'Brazil', 'Canada'];
const SERVICES = ['Cloud WAF', 'API Security', 'Scanner', 'Threat Replay Testing', 'Rules'];

export const Basic: StoryFn<typeof meta> = () => (
  <AutocompleteRoot data-testid='autocomplete' className='flex w-240 flex-col gap-4'>
    <AutocompleteLabel className={fieldLabelClasses}>Country</AutocompleteLabel>
    <AutocompleteInput placeholder='Start typing…' className={fieldClass} />
    <AutocompleteContent className={panelClass}>
      <AutocompleteList>
        <AutocompleteGroup>
          <AutocompleteGroupLabel className={groupLabelClass}>Countries</AutocompleteGroupLabel>
          {COUNTRIES.map(country => (
            <AutocompleteItem key={country} value={country} className={itemClass}>
              <AutocompleteItemText className={matchClass}>{country}</AutocompleteItemText>
            </AutocompleteItem>
          ))}
        </AutocompleteGroup>
      </AutocompleteList>
      <AutocompleteEmpty className='px-8 py-6 text-sm text-text-secondary not-data-empty:hidden'>
        No matches
      </AutocompleteEmpty>
    </AutocompleteContent>
  </AutocompleteRoot>
);

export const InlineComplete: StoryFn<typeof meta> = () => (
  <AutocompleteRoot data-testid='autocomplete' inlineComplete className='flex w-240 flex-col gap-4'>
    <AutocompleteLabel className={fieldLabelClasses}>Country</AutocompleteLabel>
    <AutocompleteInput placeholder='Type "au"…' className={fieldClass} />
    <AutocompleteContent className={panelClass}>
      {COUNTRIES.map(country => (
        <AutocompleteItem key={country} value={country} className={itemClass}>
          {country}
        </AutocompleteItem>
      ))}
    </AutocompleteContent>
  </AutocompleteRoot>
);

export const Fuzzy: StoryFn<typeof meta> = () => (
  <AutocompleteRoot
    data-testid='autocomplete'
    filter='fuzzy'
    autoHighlight
    className='flex w-240 flex-col gap-4'
  >
    <AutocompleteLabel className={fieldLabelClasses}>Service</AutocompleteLabel>
    <AutocompleteInput placeholder='Try "trt"…' className={fieldClass} />
    <AutocompleteContent className={panelClass}>
      {SERVICES.map(service => (
        <AutocompleteItem key={service} value={service} className={itemClass}>
          {service}
        </AutocompleteItem>
      ))}
    </AutocompleteContent>
  </AutocompleteRoot>
);
