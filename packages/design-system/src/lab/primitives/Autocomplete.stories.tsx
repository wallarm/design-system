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
  title: 'Behaviors/Primitives/Autocomplete',
  component: AutocompleteRoot,
  parameters: { layout: 'centered' },
} satisfies Meta<typeof AutocompleteRoot>;

export default meta;

// The DS look: an Input field over a Select's dropdown panel, rows and group labels.
const root = 'flex w-240 flex-col gap-4';
const field = inputRecipe({ error: false });
const panel = cn(menuPanelClasses, 'w-240 max-h-240');
// The rows sit 1px apart, as in the DS Select (`SelectGroup` is `flex flex-col gap-1`).
const list = 'flex flex-col gap-1';
// The core hides suggestions that don't match with `hidden`, which `flex` would override.
const item = cn(menuItemRecipe({ variant: 'default' }), '[&[hidden]]:hidden');
// What the field's text matched, marked in place: bold, on the row's own background.
const itemText = '[&_mark]:bg-transparent [&_mark]:font-semibold [&_mark]:text-text-primary';
const groupLabel = menuGroupLabelRecipe();
const empty = 'px-8 py-6 text-sm text-text-secondary not-data-empty:hidden';

const COUNTRIES = ['Argentina', 'Armenia', 'Australia', 'Austria', 'Belgium', 'Brazil', 'Canada'];
const SERVICES = ['Cloud WAF', 'API Security', 'Scanner', 'Threat Replay Testing', 'Rules'];

/** Type "ar": the list narrows to Argentina and Armenia, with the matched letters in bold. Press Down Arrow to highlight Argentina, then Enter to fill the field with it. Type "zz" to see No matches. */
export const Basic: StoryFn<typeof meta> = () => (
  <AutocompleteRoot data-testid='autocomplete' className={root}>
    <AutocompleteLabel className={fieldLabelClasses}>Country</AutocompleteLabel>
    <AutocompleteInput placeholder='Start typing…' className={field} />
    <AutocompleteContent className={panel}>
      <AutocompleteList className={list}>
        <AutocompleteGroup className={list}>
          <AutocompleteGroupLabel className={groupLabel}>Countries</AutocompleteGroupLabel>
          {COUNTRIES.map(country => (
            <AutocompleteItem key={country} value={country} className={item}>
              <AutocompleteItemText className={itemText}>{country}</AutocompleteItemText>
            </AutocompleteItem>
          ))}
        </AutocompleteGroup>
      </AutocompleteList>
      <AutocompleteEmpty className={empty}>No matches</AutocompleteEmpty>
    </AutocompleteContent>
  </AutocompleteRoot>
);

/** Type "au": the field completes to "australia", with "stralia" selected. Press Right Arrow to keep it, or Backspace or Escape to take it back to "au". Down Arrow fills in Austria instead. */
export const InlineComplete: StoryFn<typeof meta> = () => (
  <AutocompleteRoot data-testid='autocomplete' inlineComplete className={root}>
    <AutocompleteLabel className={fieldLabelClasses}>Country</AutocompleteLabel>
    <AutocompleteInput placeholder='Type "au"…' className={field} />
    <AutocompleteContent className={panel}>
      {COUNTRIES.map(country => (
        <AutocompleteItem key={country} value={country} className={item}>
          <AutocompleteItemText className={itemText}>{country}</AutocompleteItemText>
        </AutocompleteItem>
      ))}
    </AutocompleteContent>
  </AutocompleteRoot>
);

/** Type "trt": only Threat Replay Testing matches, by its letters in order, and it is highlighted. Press Enter to fill the field with it. */
export const Fuzzy: StoryFn<typeof meta> = () => (
  <AutocompleteRoot data-testid='autocomplete' filter='fuzzy' autoHighlight className={root}>
    <AutocompleteLabel className={fieldLabelClasses}>Service</AutocompleteLabel>
    <AutocompleteInput placeholder='Try "trt"…' className={field} />
    <AutocompleteContent className={panel}>
      {SERVICES.map(service => (
        <AutocompleteItem key={service} value={service} className={item}>
          <AutocompleteItemText className={itemText}>{service}</AutocompleteItemText>
        </AutocompleteItem>
      ))}
    </AutocompleteContent>
  </AutocompleteRoot>
);
