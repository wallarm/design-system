import { Fragment } from 'react';

import type { Meta, StoryFn } from 'storybook-react-rsbuild';

import type * as DSBadge from '../../../components/Badge';
import { BadgeColorEnum, BadgeTypeEnum } from '../../../components/Badge/constants';
import { badgeColorsMuted } from '../../../components/Badge/generateBadgeVariants';
import { HStack, VStack } from '../../../components/Stack';
import { Check, CircleCheck, Info, PenTool, X } from '../../../icons';
import * as DS from '../../../index';
import { Badge, type BadgeColor, type BadgeType } from './index';

const isMutedSupported = (type: BadgeType, color: BadgeColor): boolean =>
  type === 'solid' || (type === 'outline' && color === 'slate');

const capitalize = (value: string): string => value.charAt(0).toUpperCase() + value.slice(1);

const DESCRIPTION = [
  'The lab Badge above, the DS `Badge` story below.',
  'The twin is the DS file re-exported (a display chip: no Ark, no role, keys or state for a behaviors primitive to own), so markup, classes and props are the same by construction.',
].join(' ');

const meta = {
  title: 'Behaviors/Components/Badge',
  component: Badge,
  parameters: {
    layout: 'centered',
    docs: { description: { component: DESCRIPTION } },
  },
} satisfies Meta<typeof Badge>;

export default meta;

const label = 'text-xs text-text-secondary mb-8';

/** The default chip. */
export const Basic: StoryFn<typeof meta> = () => (
  <DS.VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <Badge>Badge</Badge>
    </div>
    {/* DS: Basic (from components/Badge/Badge.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.Badge>Badge</DS.Badge>
    </div>
  </DS.VStack>
);

/** A leading dot in the current colour. */
export const Dotted: StoryFn<typeof meta> = () => (
  <DS.VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <Badge variant='dotted'>Badge</Badge>
    </div>
    {/* DS: Dotted (from components/Badge/Badge.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.Badge variant='dotted'>Badge</DS.Badge>
    </div>
  </DS.VStack>
);

/** `small`, `medium` and `large`. */
export const Sizes: StoryFn<typeof meta> = () => (
  <DS.VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <HStack align='center' gap={8}>
        <Badge size='small'>Small</Badge>
        <Badge size='medium'>Medium</Badge>
        <Badge size='large'>Large</Badge>
      </HStack>
    </div>
    {/* DS: Sizes (from components/Badge/Badge.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.HStack align='center' gap={8}>
        <DS.Badge size='small'>Small</DS.Badge>
        <DS.Badge size='medium'>Medium</DS.Badge>
        <DS.Badge size='large'>Large</DS.Badge>
      </DS.HStack>
    </div>
  </DS.VStack>
);

/** The emphasis ladder from `solid` down to `text`. */
export const Types: StoryFn<typeof meta> = () => (
  <DS.VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <HStack gap={8}>
        <Badge type='solid'>Solid</Badge>
        <Badge type='secondary'>Secondary</Badge>
        <Badge type='outline'>Outline</Badge>
        <Badge type='text'>Text</Badge>
        <Badge type='text-color'>Text Color</Badge>
      </HStack>
    </div>
    {/* DS: Types (from components/Badge/Badge.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.HStack gap={8}>
        <DS.Badge type='solid'>Solid</DS.Badge>
        <DS.Badge type='secondary'>Secondary</DS.Badge>
        <DS.Badge type='outline'>Outline</DS.Badge>
        <DS.Badge type='text'>Text</DS.Badge>
        <DS.Badge type='text-color'>Text Color</DS.Badge>
      </DS.HStack>
    </div>
  </DS.VStack>
);

/** The default and the code typeface. */
export const TextVariants: StoryFn<typeof meta> = () => (
  <DS.VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <HStack gap={8}>
        <Badge textVariant='default'>Default Text</Badge>
        <Badge textVariant='code'>Code Text</Badge>
      </HStack>
    </div>
    {/* DS: TextVariants (from components/Badge/Badge.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.HStack gap={8}>
        <DS.Badge textVariant='default'>Default Text</DS.Badge>
        <DS.Badge textVariant='code'>Code Text</DS.Badge>
      </DS.HStack>
    </div>
  </DS.VStack>
);

/** An icon before the label. */
export const WithIconsLeft: StoryFn<typeof meta> = () => (
  <DS.VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <HStack gap={8}>
        <Badge>
          <Check size='sm' />
          Success
        </Badge>
        <Badge>
          <X size='sm' />
          Error
        </Badge>
        <Badge>
          <Info size='sm' />
          Info
        </Badge>
        <Badge>
          <CircleCheck size='sm' />
          Verified
        </Badge>
        <Badge>
          <Check size='sm' />
          Complete
        </Badge>
      </HStack>
    </div>
    {/* DS: WithIconsLeft (from components/Badge/Badge.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.HStack gap={8}>
        <DS.Badge>
          <Check size='sm' />
          Success
        </DS.Badge>
        <DS.Badge>
          <X size='sm' />
          Error
        </DS.Badge>
        <DS.Badge>
          <Info size='sm' />
          Info
        </DS.Badge>
        <DS.Badge>
          <CircleCheck size='sm' />
          Verified
        </DS.Badge>
        <DS.Badge>
          <Check size='sm' />
          Complete
        </DS.Badge>
      </DS.HStack>
    </div>
  </DS.VStack>
);

/** An icon after the label. */
export const WithIconsRight: StoryFn<typeof meta> = () => (
  <DS.VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <HStack gap={8}>
        <Badge>
          Success
          <Check size='sm' />
        </Badge>
        <Badge>
          Error
          <X size='sm' />
        </Badge>
        <Badge>
          Info
          <Info size='sm' />
        </Badge>
        <Badge>
          Verified
          <CircleCheck size='sm' />
        </Badge>
        <Badge>
          Complete
          <Check size='sm' />
        </Badge>
      </HStack>
    </div>
    {/* DS: WithIconsRight (from components/Badge/Badge.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.HStack gap={8}>
        <DS.Badge>
          Success
          <Check size='sm' />
        </DS.Badge>
        <DS.Badge>
          Error
          <X size='sm' />
        </DS.Badge>
        <DS.Badge>
          Info
          <Info size='sm' />
        </DS.Badge>
        <DS.Badge>
          Verified
          <CircleCheck size='sm' />
        </DS.Badge>
        <DS.Badge>
          Complete
          <Check size='sm' />
        </DS.Badge>
      </DS.HStack>
    </div>
  </DS.VStack>
);

/** No label: the icon-only square. */
export const IconsOnly: StoryFn<typeof meta> = () => (
  <DS.VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <HStack gap={8}>
        <Badge>
          <Check size='sm' />
        </Badge>
        <Badge>
          <X size='sm' />
        </Badge>
        <Badge>
          <Info size='sm' />
        </Badge>
        <Badge>
          <CircleCheck size='sm' />
        </Badge>
        <Badge>
          <Check size='sm' />
        </Badge>
      </HStack>
    </div>
    {/* DS: IconsOnly (from components/Badge/Badge.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.HStack gap={8}>
        <DS.Badge>
          <Check size='sm' />
        </DS.Badge>
        <DS.Badge>
          <X size='sm' />
        </DS.Badge>
        <DS.Badge>
          <Info size='sm' />
        </DS.Badge>
        <DS.Badge>
          <CircleCheck size='sm' />
        </DS.Badge>
        <DS.Badge>
          <Check size='sm' />
        </DS.Badge>
      </DS.HStack>
    </div>
  </DS.VStack>
);

const dsIsMutedSupported = (type: DSBadge.BadgeType, color: DSBadge.BadgeColor): boolean =>
  type === 'solid' || (type === 'outline' && color === 'slate');

/** `muted` on the types that support it. */
export const MutedVariants: StoryFn<typeof meta> = () => (
  <DS.VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <table className='w-full'>
        <thead>
          <tr>
            {Object.keys(BadgeTypeEnum).map(type => (
              <th key={type} className='sb-annotation p-8 text-left'>
                {type}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {badgeColorsMuted.map(color => (
            <tr key={color}>
              {Object.values(BadgeTypeEnum).map((type: BadgeType) => (
                <td key={type} className='p-8'>
                  {isMutedSupported(type, color) ? (
                    <Badge type={type} color={color} muted>
                      {capitalize(color)}
                    </Badge>
                  ) : null}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
    {/* DS: MutedVariants (from components/Badge/Badge.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <table className='w-full'>
        <thead>
          <tr>
            {Object.keys(BadgeTypeEnum).map(type => (
              <th key={type} className='sb-annotation p-8 text-left'>
                {type}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {badgeColorsMuted.map(color => (
            <tr key={color}>
              {Object.values(BadgeTypeEnum).map((type: DSBadge.BadgeType) => (
                <td key={type} className='p-8'>
                  {dsIsMutedSupported(type, color) ? (
                    <DS.Badge type={type} color={color} muted>
                      {capitalize(color)}
                    </DS.Badge>
                  ) : null}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  </DS.VStack>
);

/** A muted outline keeps its neutral label and border inside a coloured message. */
export const MutedOutline: StoryFn<typeof meta> = () => (
  <DS.VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <div
        className='rounded-8 bg-bg-light-danger p-16 text-text-danger'
        data-testid='muted-outline-host'
      >
        <Badge data-testid='muted-outline' type='outline' color='slate' muted>
          Muted outline
        </Badge>
      </div>
    </div>
    {/* DS: MutedOutline (from components/Badge/Badge.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <div
        className='rounded-8 bg-bg-light-danger p-16 text-text-danger'
        data-testid='muted-outline-host'
      >
        <DS.Badge data-testid='muted-outline' type='outline' color='slate' muted>
          Muted outline
        </DS.Badge>
      </div>
    </div>
  </DS.VStack>
);

/** The full palette: 21 colours by 5 types. */
export const ColorVariants: StoryFn<typeof meta> = () => (
  <DS.VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <table className='w-full'>
        <thead>
          <tr>
            {Object.keys(BadgeTypeEnum).map(type => (
              <th key={type} className='sb-annotation p-8 text-left'>
                {type}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {Object.entries(BadgeColorEnum).map(([name, color]) => (
            <tr key={color}>
              {Object.values(BadgeTypeEnum).map((type: BadgeType) => (
                <td key={type} className='p-8'>
                  <Badge data-testid='badge' type={type} color={color}>
                    {name}
                  </Badge>
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
    {/* DS: ColorVariants (from components/Badge/Badge.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <table className='w-full'>
        <thead>
          <tr>
            {Object.keys(BadgeTypeEnum).map(type => (
              <th key={type} className='sb-annotation p-8 text-left'>
                {type}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {Object.entries(BadgeColorEnum).map(([label, color]) => (
            <tr key={color}>
              {Object.values(BadgeTypeEnum).map((type: DSBadge.BadgeType) => (
                <td key={type} className='p-8'>
                  <DS.Badge data-testid='badge' type={type} color={color}>
                    {label}
                  </DS.Badge>
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  </DS.VStack>
);

/** What happens as the content grows: a badge widens, it does not truncate. */
export const ContentVariants: StoryFn<typeof meta> = () => (
  <DS.VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <table className='w-full'>
        <thead>
          <tr>
            {Object.keys(BadgeTypeEnum).map(type => (
              <th key={type} className='sb-annotation p-8 text-left'>
                {type}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {Object.entries(BadgeColorEnum).map(([name, color]) => (
            <Fragment key={color}>
              <tr>
                {Object.values(BadgeTypeEnum).map((type: BadgeType) => (
                  <td key={type} className='p-8'>
                    <Badge data-testid='badge' type={type} color={color}>
                      {name}
                    </Badge>
                  </td>
                ))}
              </tr>

              <tr>
                {Object.values(BadgeTypeEnum).map((type: BadgeType) => (
                  <td key={type} className='p-8'>
                    <Badge data-testid='badge' type={type} color={color}>
                      {name}

                      <X />
                    </Badge>
                  </td>
                ))}
              </tr>

              <tr>
                {Object.values(BadgeTypeEnum).map((type: BadgeType) => (
                  <td key={type} className='p-8'>
                    <Badge data-testid='badge' type={type} color={color}>
                      <PenTool />
                      {name}
                    </Badge>
                  </td>
                ))}
              </tr>

              <tr>
                {Object.values(BadgeTypeEnum).map((type: BadgeType) => (
                  <td key={type} className='p-8'>
                    <Badge data-testid='badge' type={type} color={color}>
                      <PenTool />
                      {name}
                      <X />
                    </Badge>
                  </td>
                ))}
              </tr>

              <tr>
                {Object.values(BadgeTypeEnum).map((type: BadgeType) => (
                  <td key={type} className='p-8'>
                    <Badge data-testid='badge' type={type} color={color} variant='dotted'>
                      {name}
                    </Badge>
                  </td>
                ))}
              </tr>

              <tr>
                {Object.values(BadgeTypeEnum).map((type: BadgeType) => (
                  <td key={type} className='p-8'>
                    <Badge data-testid='badge' type={type} color={color} variant='dotted'>
                      {name}
                      <X />
                    </Badge>
                  </td>
                ))}
              </tr>

              <tr>
                {Object.values(BadgeTypeEnum).map((type: BadgeType) => (
                  <td key={type} className='p-8'>
                    <Badge data-testid='badge' type={type} color={color}>
                      {name}
                      <Info />
                    </Badge>
                  </td>
                ))}
              </tr>

              <tr>
                {Object.values(BadgeTypeEnum).map((type: BadgeType) => (
                  <td key={type} className='p-8'>
                    <Badge data-testid='badge' type={type} color={color}>
                      <PenTool />
                    </Badge>
                  </td>
                ))}
              </tr>

              {badgeColorsMuted.includes(color) && (
                <tr>
                  {Object.values(BadgeTypeEnum).map((type: BadgeType) => (
                    <td key={type} className='p-8'>
                      {isMutedSupported(type, color) ? (
                        <Badge data-testid='badge' type={type} color={color} muted>
                          {capitalize(color)}
                        </Badge>
                      ) : null}
                    </td>
                  ))}
                </tr>
              )}
            </Fragment>
          ))}
        </tbody>
      </table>
    </div>
    {/* DS: ContentVariants (from components/Badge/Badge.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <table className='w-full'>
        <thead>
          <tr>
            {Object.keys(BadgeTypeEnum).map(type => (
              <th key={type} className='sb-annotation p-8 text-left'>
                {type}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {Object.entries(BadgeColorEnum).map(([label, color]) => (
            <Fragment key={color}>
              <tr>
                {Object.values(BadgeTypeEnum).map((type: DSBadge.BadgeType) => (
                  <td key={type} className='p-8'>
                    <DS.Badge data-testid='badge' type={type} color={color}>
                      {label}
                    </DS.Badge>
                  </td>
                ))}
              </tr>
              <tr>
                {Object.values(BadgeTypeEnum).map((type: DSBadge.BadgeType) => (
                  <td key={type} className='p-8'>
                    <DS.Badge data-testid='badge' type={type} color={color}>
                      {label}
                      <X />
                    </DS.Badge>
                  </td>
                ))}
              </tr>
              <tr>
                {Object.values(BadgeTypeEnum).map((type: DSBadge.BadgeType) => (
                  <td key={type} className='p-8'>
                    <DS.Badge data-testid='badge' type={type} color={color}>
                      <PenTool />
                      {label}
                    </DS.Badge>
                  </td>
                ))}
              </tr>
              <tr>
                {Object.values(BadgeTypeEnum).map((type: DSBadge.BadgeType) => (
                  <td key={type} className='p-8'>
                    <DS.Badge data-testid='badge' type={type} color={color}>
                      <PenTool />
                      {label}
                      <X />
                    </DS.Badge>
                  </td>
                ))}
              </tr>
              <tr>
                {Object.values(BadgeTypeEnum).map((type: DSBadge.BadgeType) => (
                  <td key={type} className='p-8'>
                    <DS.Badge data-testid='badge' type={type} color={color} variant='dotted'>
                      {label}
                    </DS.Badge>
                  </td>
                ))}
              </tr>
              <tr>
                {Object.values(BadgeTypeEnum).map((type: DSBadge.BadgeType) => (
                  <td key={type} className='p-8'>
                    <DS.Badge data-testid='badge' type={type} color={color} variant='dotted'>
                      {label}
                      <X />
                    </DS.Badge>
                  </td>
                ))}
              </tr>
              <tr>
                {Object.values(BadgeTypeEnum).map((type: DSBadge.BadgeType) => (
                  <td key={type} className='p-8'>
                    <DS.Badge data-testid='badge' type={type} color={color}>
                      {label}
                      <Info />
                    </DS.Badge>
                  </td>
                ))}
              </tr>
              <tr>
                {Object.values(BadgeTypeEnum).map((type: DSBadge.BadgeType) => (
                  <td key={type} className='p-8'>
                    <DS.Badge data-testid='badge' type={type} color={color}>
                      <PenTool />
                    </DS.Badge>
                  </td>
                ))}
              </tr>
              {badgeColorsMuted.includes(color) && (
                <tr key={color}>
                  {Object.values(BadgeTypeEnum).map((type: DSBadge.BadgeType) => (
                    <td key={type} className='p-8'>
                      {dsIsMutedSupported(type, color) ? (
                        <DS.Badge data-testid='badge' type={type} color={color} muted>
                          {capitalize(color)}
                        </DS.Badge>
                      ) : null}
                    </td>
                  ))}
                </tr>
              )}
            </Fragment>
          ))}
        </tbody>
      </table>
    </div>
  </DS.VStack>
);
