import type { TokenCategory } from '@wallarm-org/mcp-core';

import { MOTION_DURATIONS } from '../theme/components/motionTokens';

/**
 * What the site adds to a foundation page on top of its guideline: the palette, the roles with
 * live examples, the Do / Don't pairs. The guideline (packages/design-system/src/guidelines) is
 * written for a reader choosing a token and for agents; these blocks are for the eye and exist
 * only on the site, so the Markdown output of a page stays the guideline as written.
 */
export interface FoundationVisual {
  /** The line of the guideline the block goes in front of: `## What you use`. */
  before: string;
  mdx: string;
}

const PALETTE_GROUPS = [
  { title: 'Primary', category: 'colors-primary' },
  { title: 'Secondary', category: 'colors-secondary' },
  { title: 'Grayscale', category: 'colors-grayscale' },
];

/** The palette as rows of steps, read from the token metadata. */
export const paletteGroups = (tokens: TokenCategory[]) =>
  PALETTE_GROUPS.map(({ title, category }) => {
    const scales = new Map<string, Record<string, string>>();
    for (const { name, value } of tokens.find(c => c.name === category)?.tokens ?? []) {
      const match = /^--color-(.+)-(\d+)$/.exec(name);
      if (!match?.[1] || !match[2]) continue;
      const steps = scales.get(match[1]) ?? {};
      steps[match[2]] = value;
      scales.set(match[1], steps);
    }
    return { title, scales: [...scales].map(([hue, steps]) => ({ hue, steps })) };
  })
    .map((group, index, groups) => {
      // The two base grays open the palette together: slate (light theme), then neutral (dark).
      const neutral = groups.flatMap(g => g.scales).find(scale => scale.hue === 'neutral');
      const scales = group.scales.filter(scale => scale.hue !== 'neutral');
      const slate = scales.findIndex(scale => scale.hue === 'slate');
      if (index === 0 && neutral && slate !== -1) scales.splice(slate + 1, 0, neutral);
      return { ...group, scales };
    })
    .filter(group => group.scales.length);

const TW_ALPHA = /^--alpha\((.+?)\s*\/\s*([\d.]+%?)\)$/;
const VAR = /^var\((--[\w-]+)\)$/;

/**
 * A token's final color in one theme, ready for CSS: palette references become their hex and
 * Tailwind's build-time `--alpha()` becomes the `color-mix()` it compiles to. A page shows the
 * light and the dark value side by side, so neither can be read from the live theme.
 */
export const tokenResolver = (tokens: TokenCategory[], theme: 'light' | 'dark') => {
  const values = new Map<string, string>();
  const layers = [
    'colors-primary',
    'colors-secondary',
    'colors-grayscale',
    'colors-other',
    'semantic',
  ];
  if (theme === 'dark') layers.push('semantic-dark');
  for (const layer of layers) {
    for (const { name, value } of tokens.find(c => c.name === layer)?.tokens ?? []) {
      values.set(name, value);
    }
  }
  const resolve = (value: string, depth = 0): string => {
    if (depth > 8) return value;
    const alpha = TW_ALPHA.exec(value);
    if (alpha?.[1] && alpha[2]) {
      return `color-mix(in oklab, ${resolve(alpha[1], depth + 1)} ${alpha[2]}, transparent)`;
    }
    const name = VAR.exec(value)?.[1];
    const next = name && values.get(name);
    return next ? resolve(next, depth + 1) : value;
  };
  return (name: string): string => resolve(`var(${name})`);
};

/** `bg-bg-surface-1` paints with `--color-bg-surface-1`: the utility prefix falls off. */
const tokenOf = (cls: string): string => `--color-${cls.slice(cls.indexOf('-') + 1)}`;

const rolesWith = (tokens: TokenCategory[]) => {
  const light = tokenResolver(tokens, 'light');
  const dark = tokenResolver(tokens, 'dark');
  const surfaces = JSON.stringify([light('--color-bg-surface-1'), dark('--color-bg-surface-1')]);
  return (demo: string, rows: [cls: string, use: string][]): string => {
    const data = rows.map(([cls, use]) => ({
      cls,
      use,
      light: light(tokenOf(cls)),
      dark: dark(tokenOf(cls)),
    }));
    return `<ColorRoles demo="${demo}" surfaces={${surfaces}} rows={${JSON.stringify(data)}} />`;
  };
};

const color = (tokens: TokenCategory[]): FoundationVisual[] => {
  const roles = rolesWith(tokens);
  return [
    {
      before: '## What you use',
      mdx: [
        '## Palette',
        'Every color starts in the palette: a row a hue, a step from 50 to 950. The palette is reference. Product code does not use it directly: it uses the roles below, which are built from it and switch with the theme. Click a swatch to copy its token.',
        `<ColorScales groups={${JSON.stringify(paletteGroups(tokens))}} />`,
        '## Roles',
        'A role names what a color is for, not what it looks like. Each row shows the role in the light and in the dark theme and the class to write.',
        '### Surfaces',
        'What things sit on. The level follows elevation: the page, a card in the flow, a menu that floats over it.',
        roles('surfaces', [
          ['bg-bg-page-bg', 'The page'],
          ['bg-bg-surface-1', 'A card or a panel in the page flow'],
          ['bg-bg-surface-2', 'A popover, a menu, a drawer: what floats'],
          ['bg-bg-surface-3', 'A raised thumb or indicator'],
          ['bg-bg-light-primary', 'A neutral tinted area'],
        ]),
        '### Text and icons',
        'Three steps of emphasis, then the hint. An icon has its own ink.',
        roles('text', [
          ['text-text-primary', 'Body text and titles'],
          ['text-text-secondary', 'Supporting text'],
          ['text-text-hint', 'A placeholder or a hint'],
          ['text-text-danger', 'Error text'],
          ['text-text-primary-alt', 'Text on a solid fill'],
          ['text-icon-secondary', 'Icon ink'],
        ]),
        '### Status',
        'A soft box holds dark text, a solid fill holds light text. The statuses are brand, danger, warning, success, info and ai.',
        roles('status', [
          ['bg-bg-light-danger', 'A soft status box'],
          ['border-border-danger', 'The edge of a soft status box'],
          ['bg-bg-fill-danger', 'A solid status block'],
          ['bg-bg-fill-brand', 'The primary action'],
          ['bg-bg-light-success', 'A soft success box'],
        ]),
        '### Borders',
        'A divider is lighter than the outline of a control.',
        roles('borders', [
          ['border-border-primary-light', 'A divider, the edge of a card'],
          ['border-border-primary', 'The outline of a control'],
          ['border-border-strong-primary', 'A stronger outline'],
        ]),
        '### States',
        'A state is a translucent layer over the resting color, so it works on any surface.',
        roles('states', [
          ['bg-states-primary-hover', 'Hover on a transparent item'],
          ['bg-states-primary-pressed', 'Pressed'],
          ['bg-states-primary-active', 'Selected'],
        ]),
      ].join('\n\n'),
    },
    {
      before: '## Rules',
      mdx: ["## Do and don't", '<ColorPairs />'].join('\n\n'),
    },
  ];
};

type Specimen = [
  kind: 'heading' | 'text' | 'code',
  size: string,
  sample: string,
  meta: string,
  weight?: string,
];

const specimens = (rows: Specimen[]): string => {
  const tag = { heading: 'Heading', text: 'Text', code: 'Code' };
  const data = rows.map(([kind, size, sample, meta, weight]) => ({
    kind,
    size,
    sample,
    meta,
    ...(weight && kind === 'text' ? { weight } : {}),
    code: weight ? `<${tag[kind]} weight="${weight}">` : `<${tag[kind]} size="${size}">`,
  }));
  return `<TypeSpecimens rows={${JSON.stringify(data)}} />`;
};

// Sizes and line heights are the guideline's own (typography.md → Reference).
const typography = (): FoundationVisual[] => [
  {
    before: '## What you use',
    mdx: [
      '## Typefaces',
      'Two faces, both shipped with the theme: you load no font.',
      '<TypeFaces />',
      '## Type scale',
      'Every row is the real component at its real size. Beside it: what to write and the size over the line height, in pixels. Click the code to copy it.',
      '### Headings',
      'A title of a page, a section or a card. Set `as` to the real level; the size is a separate choice.',
      specimens([
        ['heading', '4xl', 'Display title', '36 / 40'],
        ['heading', '3xl', 'Page title', '30 / 36'],
        ['heading', '2xl', 'Page title, compact', '24 / 32'],
        ['heading', 'xl', 'Section title', '20 / 28'],
        ['heading', 'lg', 'Card or dialog title', '18 / 24'],
        ['heading', 'md', 'Group title', '16 / 24'],
        ['heading', 'sm', 'Label-size title', '14 / 20'],
      ]),
      '### Text',
      'Body copy, labels and descriptions. An app screen is set at `sm`.',
      specimens([
        ['text', 'xl', 'Lead paragraph', '18 / 28'],
        ['text', 'lg', 'Reading text, the default', '16 / 24'],
        ['text', 'sm', 'Body text in an app screen', '14 / 20'],
        ['text', 'xs', 'Secondary and meta text', '12 / 16'],
      ]),
      '### Code',
      'Code, IDs, hashes and paths, in the mono face.',
      specimens([
        ['code', 'l', '/api/v1/users/{id}', '16 / 20'],
        ['code', 'm', '/api/v1/users/{id}', '14 / 20'],
        ['code', 's', '/api/v1/users/{id}', '12 / 16'],
        ['code', 'xs', '/api/v1/users/{id}', '10 / 12'],
      ]),
      '### Weight',
      'Weight is emphasis. Medium is 450, a step lighter than the usual 500.',
      specimens([
        ['text', 'lg', 'Light, for large display text', '300', 'light'],
        ['text', 'lg', 'Regular, for reading', '400', 'regular'],
        ['text', 'lg', 'Medium, for titles and emphasis', '450', 'medium'],
        ['text', 'lg', 'Bold, for the rare loud title', '700', 'bold'],
      ]),
    ].join('\n\n'),
  },
  {
    before: '## Rules',
    mdx: ["## Do and don't", '<TypePairs />'].join('\n\n'),
  },
];

// The ranges are the guideline's (spacing.md → Reference → Scale); the steps come from the tokens.
const SPACING_RANGES: [title: string, upTo: number][] = [
  ['Tight', 12],
  ['Component', 48],
  ['Layout', Number.POSITIVE_INFINITY],
];

const spacingGroups = (tokens: TokenCategory[]) => {
  const steps = (tokens.find(c => c.name === 'spacing')?.tokens ?? [])
    .map(token => /^--spacing-(\d+)$/.exec(token.name)?.[1])
    .filter((step): step is string => Boolean(step))
    .map(Number)
    .sort((a, b) => a - b);
  let from = 0;
  return SPACING_RANGES.map(([title, upTo]) => {
    const group = { title, steps: steps.filter(step => step > from && step <= upTo) };
    from = upTo;
    return group;
  });
};

const spacingUse = (demo: string, rows: [px: number, code: string, use: string][]): string =>
  `<SpacingUse demo="${demo}" rows={${JSON.stringify(rows.map(([px, code, use]) => ({ px, code, use })))}} />`;

// The distances are the guideline's own (spacing.md → Reference → Built into components).
const spacing = (tokens: TokenCategory[]): FoundationVisual[] => [
  {
    before: '## What you use',
    mdx: [
      '## The scale',
      'Every step, drawn at its real size. The number in a class is the distance in pixels. Click a class to copy it.',
      `<SpacingScale groups={${JSON.stringify(spacingGroups(tokens))}} />`,
      '## Spacing that comes built in',
      'Layout components bring their own spacing. The tint is the space a component owns; you add nothing to it.',
      '### Card',
      'A card pads itself and spaces its parts.',
      spacingUse('card', [
        [16, 'Card', 'Padding all round'],
        [8, 'Card', 'Between header, content and footer'],
        [12, 'CardFooter', 'Between the items of the footer'],
      ]),
      '### Page',
      'The parts of a page own the side gutter, so content lines up down the screen.',
      spacingUse('page', [
        [24, 'PageHeader', 'Side gutter; the same in PageToolbar and PageContent'],
        [12, 'PageHeader', 'Between the items of the header or toolbar'],
        [8, 'PageActions', 'Between the actions'],
      ]),
      '### Drawer and dialog',
      'A drawer and a dialog share one set of distances.',
      spacingUse('overlay', [
        [24, 'DrawerBody', 'Side gutter; the same in DialogBody'],
        [12, 'DrawerHeader', 'Between the items of the header'],
        [16, 'DrawerFooter', 'Above and below the footer actions'],
        [8, 'DrawerFooter', 'Between the footer actions'],
      ]),
    ].join('\n\n'),
  },
  {
    before: '## Rules',
    mdx: ["## Do and don't", '<SpacingPairs />'].join('\n\n'),
  },
];

const tokenValue = (tokens: TokenCategory[], category: string, name: string): string => {
  const value = tokens.find(c => c.name === category)?.tokens.find(t => t.name === name)?.value;
  if (!value) throw new Error(`No token ${name} in ${category}`);
  return value;
};

// Used by, layers and recipes are the guideline's own (radius-elevation.md → Reference, What you
// use); the values come from the tokens.
const radiusElevation = (tokens: TokenCategory[]): FoundationVisual[] => {
  const radius = (step: string) =>
    step === 'none' ? '0px' : tokenValue(tokens, 'radius', `--radius-${step}`);
  const shadow = (step: string) => tokenValue(tokens, 'shadow', `--shadow-${step}`);
  const radii: [step: string, use: string][] = [
    ['none', 'Joined edges in InputGroup and SplitButton'],
    ['2', 'Indicators, status dots'],
    ['4', 'Checkbox box, Kbd, Switch thumb'],
    ['6', 'DropdownMenu items, small badges, Skeleton by default'],
    ['8', 'Button, Input, Select, Tag, Tooltip, Card, small Avatar'],
    ['10', 'NavRail items'],
    ['12', 'Popover, DropdownMenu, Dialog, Drawer, Alert, Table container'],
    ['16', 'Toast, ChatInput, chat messages'],
    ['24', 'Skeleton only'],
    ['32', 'Skeleton only'],
    ['full', 'Radio, numeric badges, pills'],
  ];
  const shadows: [step: string, layer: string, use: string][] = [
    ['2xs', 'Hairline lift', 'Bordered filter triggers'],
    ['xs', 'Raised control', 'Button primary and outline, Input, Select, Checkbox'],
    ['sm', 'In-flow tile, moving thumb', 'Card, Switch thumb, SegmentedControl indicator'],
    ['md', 'Anchored floating surface', 'Popover, DropdownMenu, tooltip tour steps'],
    ['lg', 'Notification, dragged item', 'Toast, Table bulk action bar, dragged rows'],
    ['xl', 'Modal layer', 'Drawer, Dialog, Command'],
  ];
  const recipes: [
    name: string,
    use: string,
    r: string,
    s: string,
    fill: 'surface-1' | 'surface-2',
  ][] = [
    ['Tile in the page flow', 'Card', '8', 'sm', 'surface-1'],
    ['Anchored panel', 'Popover, DropdownMenu', '12', 'md', 'surface-2'],
    ['Notification', 'Toast', '16', 'lg', 'surface-2'],
    ['Modal layer', 'Dialog, Drawer', '12', 'xl', 'surface-2'],
  ];
  return [
    {
      before: '## What you use',
      mdx: [
        '## Radius',
        'A corner is named by its size in pixels. Controls are 8, panels 12; the rest of the scale serves the parts inside them. Click a class to copy it.',
        `<RadiusScale rows={${JSON.stringify(radii.map(([step, use]) => ({ cls: `rounded-${step}`, value: radius(step), use })))}} />`,
        '## Elevation',
        'A shadow says how high a thing sits: the higher the layer, the larger the shadow. Shadows are the same in the light and the dark theme.',
        `<ShadowScale rows={${JSON.stringify(shadows.map(([step, layer, use]) => ({ cls: `shadow-${step}`, value: shadow(step), layer, use })))}} />`,
        '## Surfaces',
        'A surface is a corner, a fill, an edge and a shadow that go together. These four are the ones the components are built from; reach for the component before the recipe.',
        `<SurfaceRecipes rows={${JSON.stringify(
          recipes.map(([name, use, r, s, fill]) => ({
            name,
            use,
            fill,
            radius: radius(r),
            shadow: shadow(s),
            classes: [
              `rounded-${r}`,
              `bg-bg-${fill}`,
              'border-border-primary-light',
              `shadow-${s}`,
            ],
          })),
        )}} />`,
      ].join('\n\n'),
    },
    {
      before: '## Rules',
      mdx: ["## Do and don't", '<RadiusPairs />'].join('\n\n'),
    },
  ];
};

// The z-index values are the guideline's own (layering.md → Reference); none is a token.
const layering = (): FoundationVisual[] => {
  const rows: [z: number, code: string, use: string, plate?: string][] = [
    [1000, 'Tooltip', 'A hint above everything', 'tooltip'],
    [900, 'Toaster', 'A notification above every drawer and dialog', 'toast'],
    [200, 'SelectionActionBar', 'The floating bar of a selection'],
    [
      70,
      'DropdownMenu',
      'A menu, select or popover opened inside a drawer or dialog: one level deeper, and every level adds 20',
      'menu in a drawer',
    ],
    [50, 'Drawer', 'A panel over the page; Dialog the same', 'drawer'],
    [50, 'TableActionBar', 'The bulk bar of a table; Tour and FeedbackPulse sit here too'],
    [41, 'Command', 'The command palette'],
    [40, 'Drawer', 'The backdrop under a drawer or dialog', 'backdrop'],
    [10, 'PageHeader', 'A sticky header in the page flow; never competes with an overlay'],
  ];
  return [
    {
      before: '## What you use',
      mdx: [
        '## The stack',
        'Every overlay knows its layer: the deeper it is nested, the higher it paints. You pick the component, never the number.',
        `<LayerStack rows={${JSON.stringify(rows.map(([z, code, use, plate]) => ({ z, code, use, ...(plate ? { plate } : {}) })))}} />`,
      ].join('\n\n'),
    },
    {
      before: '## Rules',
      mdx: ["## Do and don't", '<LayerPairs />'].join('\n\n'),
    },
  ];
};

// Which controls take which ring is the guideline's own (focus.md → Rules); the mix is the token's.
const focus = (tokens: TokenCategory[]): FoundationVisual[] => {
  const mix = (token: string): string => {
    const value = tokenValue(tokens, 'focus', `--color-focus-${token}`);
    const parts = /var\(--color-(.+?)\)\s*\/\s*([\d.]+%)/.exec(value);
    return parts ? `${parts[1]} at ${parts[2]}` : value;
  };
  const rows: [token: string, use: string][] = [
    [
      'primary',
      'Neutral controls: neutral buttons, inputs, tabs, tags, an unchecked Checkbox, Radio or Switch',
    ],
    ['brand', 'Brand-colored controls: a brand Button, a checked Checkbox, Radio or Switch'],
    ['destructive', 'Destructive buttons and invalid fields'],
    ['destructive-hover', 'Hover on an invalid field'],
  ];
  return [
    {
      before: '## What you use',
      mdx: [
        '## The ring',
        'Keyboard focus is a 3px ring that follows the corner of the control. Its color follows the color of the control. Click a class to copy it.',
        `<FocusRings rows={${JSON.stringify(rows.map(([token, use]) => ({ token, use, value: mix(token) })))}} />`,
      ].join('\n\n'),
    },
    {
      before: '## Rules',
      mdx: ["## Do and don't", '<FocusPairs />'].join('\n\n'),
    },
  ];
};

/** The site's blocks for a foundation page, by the page's slug. */
export const foundationVisuals = (slug: string, tokens: TokenCategory[]): FoundationVisual[] => {
  if (slug === 'foundations/scrolling') {
    return [{ before: '## What you use', mdx: '<ScrollFadeDemo />' }];
  }
  if (slug === 'foundations/color') return color(tokens);
  if (slug === 'foundations/typography') return typography();
  if (slug === 'foundations/spacing') return spacing(tokens);
  if (slug === 'foundations/radius-elevation') return radiusElevation(tokens);
  if (slug === 'foundations/layering') return layering();
  if (slug === 'foundations/focus') return focus(tokens);
  if (slug === 'foundations/motion') return motion(tokens);
  return [];
};

const motion = (tokens: TokenCategory[]): FoundationVisual[] => {
  const values = tokens.find(category => category.name === 'motion')?.tokens ?? [];
  const durations = Object.keys(MOTION_DURATIONS).map(role => {
    const value = values.find(token => token.name === `--transition-duration-${role}`)?.value;
    if (!value) throw new Error(`Missing motion duration: ${role}`);
    return { role, value };
  });
  const curves = values
    .filter(token => token.name.startsWith('--ease-'))
    .map(token => {
      const match = /^cubic-bezier\(([^)]+)\)$/.exec(token.value);
      const [x1, y1, x2, y2] = match?.[1]?.split(',').map(Number) ?? [];
      if (
        [x1, y1, x2, y2].some(value => value === undefined || !Number.isFinite(value)) ||
        x1 === undefined ||
        y1 === undefined ||
        x2 === undefined ||
        y2 === undefined
      ) {
        throw new Error(`Invalid motion curve: ${token.name}`);
      }
      return {
        name: token.name.slice(2),
        value: token.value,
        path: `M10 110 C${10 + x1 * 100} ${110 - y1 * 100}, ${10 + x2 * 100} ${110 - y2 * 100}, 110 10`,
      };
    });
  return [
    {
      before: '## What you use',
      mdx: [
        '## Duration scale',
        'Replay the bars to compare the role timings at their real speed. Each covers the same distance with ease-out, so only duration changes. Reduced motion replaces the movement with a short fade.',
        `<MotionScale rows={${JSON.stringify(durations)}} />`,
        '## Easing curves',
        'Time runs left to right; progress runs bottom to top. A steep start responds quickly, then settles. The dashed diagonal is constant speed.',
        `<MotionCurves rows={${JSON.stringify(curves)}} />`,
      ].join('\n\n'),
    },
  ];
};
