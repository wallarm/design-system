import { type FC, Fragment } from 'react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import * as DsStories from '../../../components/Badge/Badge.stories';
import { BadgeColorEnum, BadgeTypeEnum } from '../../../components/Badge/constants';
import { badgeColorsMuted } from '../../../components/Badge/generateBadgeVariants';
import { HStack, VStack } from '../../../components/Stack';
import { Check, CircleCheck, Info, PenTool, X } from '../../../icons';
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

// The DS stories, rendered as components next to the lab version.
const Ds = DsStories as unknown as Record<Exclude<keyof typeof DsStories, 'default'>, FC>;

const label = 'text-xs text-text-secondary mb-8';

/** The default chip. */
export const Basic: StoryFn<typeof meta> = () => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <Badge>Badge</Badge>
    </div>
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <Ds.Basic />
    </div>
  </VStack>
);

/** A leading dot in the current colour. */
export const Dotted: StoryFn<typeof meta> = () => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <Badge variant='dotted'>Badge</Badge>
    </div>
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <Ds.Dotted />
    </div>
  </VStack>
);

/** `small`, `medium` and `large`. */
export const Sizes: StoryFn<typeof meta> = () => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <HStack align='center' gap={8}>
        <Badge size='small'>Small</Badge>
        <Badge size='medium'>Medium</Badge>
        <Badge size='large'>Large</Badge>
      </HStack>
    </div>
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <Ds.Sizes />
    </div>
  </VStack>
);

/** The emphasis ladder from `solid` down to `text`. */
export const Types: StoryFn<typeof meta> = () => (
  <VStack gap={32}>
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
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <Ds.Types />
    </div>
  </VStack>
);

/** The default and the code typeface. */
export const TextVariants: StoryFn<typeof meta> = () => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <HStack gap={8}>
        <Badge textVariant='default'>Default Text</Badge>
        <Badge textVariant='code'>Code Text</Badge>
      </HStack>
    </div>
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <Ds.TextVariants />
    </div>
  </VStack>
);

/** An icon before the label. */
export const WithIconsLeft: StoryFn<typeof meta> = () => (
  <VStack gap={32}>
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
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <Ds.WithIconsLeft />
    </div>
  </VStack>
);

/** An icon after the label. */
export const WithIconsRight: StoryFn<typeof meta> = () => (
  <VStack gap={32}>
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
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <Ds.WithIconsRight />
    </div>
  </VStack>
);

/** No label: the icon-only square. */
export const IconsOnly: StoryFn<typeof meta> = () => (
  <VStack gap={32}>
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
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <Ds.IconsOnly />
    </div>
  </VStack>
);

/** `muted` on the types that support it. */
export const MutedVariants: StoryFn<typeof meta> = () => (
  <VStack gap={32}>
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
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <Ds.MutedVariants />
    </div>
  </VStack>
);

/** A muted outline keeps its neutral label and border inside a coloured message. */
export const MutedOutline: StoryFn<typeof meta> = () => (
  <VStack gap={32}>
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
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <Ds.MutedOutline />
    </div>
  </VStack>
);

/** The full palette: 21 colours by 5 types. */
export const ColorVariants: StoryFn<typeof meta> = () => (
  <VStack gap={32}>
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
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <Ds.ColorVariants />
    </div>
  </VStack>
);

/** What happens as the content grows: a badge widens, it does not truncate. */
export const ContentVariants: StoryFn<typeof meta> = () => (
  <VStack gap={32}>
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
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <Ds.ContentVariants />
    </div>
  </VStack>
);
