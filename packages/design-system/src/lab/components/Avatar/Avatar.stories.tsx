import { useState } from 'react';

import type { Meta, StoryFn } from 'storybook-react-rsbuild';

import { Button } from '../../../components/Button';
import { Loader } from '../../../components/Loader';
import { HStack, VStack } from '../../../components/Stack';
import { Activity, RefreshCcw, Trash2 } from '../../../icons';
import * as DS from '../../../index';
import { FieldDescription, FieldLabel } from '../Field';
import { FileUpload, FileUploadError, FileUploadTrigger, useFilePreviewUrl } from '../FileUpload';
import {
  AgentItem,
  Avatar,
  AvatarContent,
  AvatarDescription,
  AvatarFallback,
  AvatarImage,
  AvatarName,
  AvatarOverlay,
  type AvatarProps,
  type AvatarStatus,
  type AvatarStatusChangeDetails,
} from './index';

const DESCRIPTION = [
  'The lab Avatar (behaviors `avatar` primitive: the image status with Zag rules) above, the DS `Avatar` story (Ark) below.',
  'Same markup, classes and ARIA: a `span` (or the `asChild` child, e.g. `<button type="button">`) root whose incoming `data-slot` wins, an `img` and a fallback `span` that stay mounted and toggle `hidden` / `data-state`, and the DS `AvatarContent`, `AvatarOverlay` and `AgentItem`.',
  '`onStatusChange(status, { reason, event })` (notification details, no `cancel`); `as` is gone, so a button root is `asChild` + `<button type="button">`. Dropped Zag markup: `dir="ltr"`, `data-scope`/`data-part` and the `avatar:…` ids. The name and description sit on the lab OverflowTooltip (it opens on the first hover, U7).',
].join(' ');

const meta = {
  title: 'Behaviors/Components/Avatar',
  component: Avatar,
  subcomponents: {
    AvatarImage,
    AvatarFallback,
    AvatarContent,
    AvatarName,
    AvatarDescription,
    AvatarOverlay,
    AgentItem,
  },
  parameters: {
    layout: 'centered',
    docs: { description: { component: DESCRIPTION } },
  },
  argTypes: {
    size: { control: 'select', options: ['sm', 'md', 'lg'] },
  },
} satisfies Meta<typeof Avatar>;

export default meta;

const label = 'text-xs text-text-secondary mb-8';

// Deterministic "photo": no network, identical pixels in every run (the DS story's).
const PHOTO = `data:image/svg+xml;utf8,${encodeURIComponent(
  "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'><rect width='64' height='64' fill='#8ec5fc'/><circle cx='32' cy='26' r='12' fill='#f6d5b8'/><rect x='14' y='42' width='36' height='22' rx='11' fill='#4b6cb7'/></svg>",
)}`;

const ACCEPT = 'image/png,image/jpeg,image/webp';
const MAX_SIZE = 512 * 1024;

// The DS `onStatusChange` takes other arguments and its `asChild` is a union: both stay on the lab half.
export const Basic: StoryFn<AvatarProps> = ({ onStatusChange, asChild, ...args }) => (
  <DS.VStack gap={32} align='start'>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <Avatar data-testid='avatar' onStatusChange={onStatusChange} asChild={asChild} {...args}>
        <AvatarImage src={PHOTO} />
        <AvatarFallback name='Ada Lovelace' />
      </Avatar>
    </div>
    {/* DS: Basic (from components/Avatar/Avatar.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.Avatar data-testid='avatar'>
        <DS.AvatarImage src={PHOTO} />
        <DS.AvatarFallback name='Ada Lovelace' />
      </DS.Avatar>
    </div>
  </DS.VStack>
);

const SIZES = ['sm', 'md', 'lg', 'xl'] as const;
export const Sizes: StoryFn<AvatarProps> = () => (
  <DS.VStack gap={32} align='start'>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <VStack gap={16} align='start' data-testid='avatar'>
        {SIZES.map((size: (typeof SIZES)[number]) => (
          <HStack key={size} gap={12} align='center' data-testid={`avatar-${size}`}>
            <Avatar size={size} data-testid={`avatar-${size}-photo`}>
              <AvatarImage src={PHOTO} />
              <AvatarFallback name='Ada Lovelace' />
            </Avatar>
            <Avatar size={size} data-testid={`avatar-${size}-initials`}>
              <AvatarFallback name='Ada Lovelace' />
            </Avatar>
            <Avatar size={size} data-testid={`avatar-${size}-icon`}>
              <AvatarFallback />
            </Avatar>
            <HStack gap={12} align='center' data-frame-style='branded'>
              <Avatar size={size} data-testid={`avatar-${size}-branded-photo`}>
                <AvatarImage src={PHOTO} />
                <AvatarFallback name='Ada Lovelace' />
              </Avatar>
              <Avatar size={size} data-testid={`avatar-${size}-branded-initials`}>
                <AvatarFallback name='Ada Lovelace' />
              </Avatar>
              <Avatar size={size} data-testid={`avatar-${size}-branded-icon`}>
                <AvatarFallback />
              </Avatar>
            </HStack>
            <span className='sb-annotation'>{size}</span>
          </HStack>
        ))}
      </VStack>
    </div>
    {/* DS: Sizes (from components/Avatar/Avatar.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.VStack gap={16} align='start' data-testid='avatar'>
        {SIZES.map(size => (
          <DS.HStack key={size} gap={12} align='center' data-testid={`avatar-${size}`}>
            <DS.Avatar size={size} data-testid={`avatar-${size}-photo`}>
              <DS.AvatarImage src={PHOTO} />
              <DS.AvatarFallback name='Ada Lovelace' />
            </DS.Avatar>
            <DS.Avatar size={size} data-testid={`avatar-${size}-initials`}>
              <DS.AvatarFallback name='Ada Lovelace' />
            </DS.Avatar>
            <DS.Avatar size={size} data-testid={`avatar-${size}-icon`}>
              <DS.AvatarFallback />
            </DS.Avatar>
            <DS.HStack gap={12} align='center' data-frame-style='branded'>
              <DS.Avatar size={size} data-testid={`avatar-${size}-branded-photo`}>
                <DS.AvatarImage src={PHOTO} />
                <DS.AvatarFallback name='Ada Lovelace' />
              </DS.Avatar>
              <DS.Avatar size={size} data-testid={`avatar-${size}-branded-initials`}>
                <DS.AvatarFallback name='Ada Lovelace' />
              </DS.Avatar>
              <DS.Avatar size={size} data-testid={`avatar-${size}-branded-icon`}>
                <DS.AvatarFallback />
              </DS.Avatar>
            </DS.HStack>
            <span className='sb-annotation'>{size}</span>
          </DS.HStack>
        ))}
      </DS.VStack>
    </div>
  </DS.VStack>
);
export const WithName: StoryFn<AvatarProps> = () => (
  <DS.VStack gap={32} align='start'>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <VStack gap={16} align='start' data-testid='avatar'>
        {(['sm', 'md'] as const).map((size: 'sm' | 'md') => (
          <VStack key={size} gap={8} align='start' data-testid={`avatar-${size}`}>
            <Avatar size={size} data-testid={`avatar-${size}-photo`}>
              <AvatarImage src={PHOTO} />
              <AvatarFallback name='Artem Miskevich' />
              <AvatarContent>
                <AvatarName>Artem Miskevich</AvatarName>
              </AvatarContent>
            </Avatar>
            <Avatar size={size} data-testid={`avatar-${size}-initials`}>
              <AvatarFallback name='Artem Miskevich' />
              <AvatarContent>
                <AvatarName>Artem Miskevich</AvatarName>
              </AvatarContent>
            </Avatar>
            <div data-frame-style='branded'>
              <Avatar size={size} data-testid={`avatar-${size}-branded`}>
                <AvatarFallback name='Artem Miskevich' />
                <AvatarContent>
                  <AvatarName>Artem Miskevich</AvatarName>
                </AvatarContent>
              </Avatar>
            </div>
            <div className='w-120'>
              <Avatar size={size} data-testid={`avatar-${size}-truncated`}>
                <AvatarFallback name='Maximilian Alexander-Montgomery' />
                <AvatarContent>
                  <AvatarName>Maximilian Alexander-Montgomery</AvatarName>
                </AvatarContent>
              </Avatar>
            </div>
          </VStack>
        ))}
      </VStack>
    </div>
    {/* DS: WithName (from components/Avatar/Avatar.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.VStack gap={16} align='start' data-testid='avatar'>
        {(['sm', 'md'] as const).map(size => (
          <DS.VStack key={size} gap={8} align='start' data-testid={`avatar-${size}`}>
            <DS.Avatar size={size} data-testid={`avatar-${size}-photo`}>
              <DS.AvatarImage src={PHOTO} />
              <DS.AvatarFallback name='Artem Miskevich' />
              <DS.AvatarContent>
                <DS.AvatarName>Artem Miskevich</DS.AvatarName>
              </DS.AvatarContent>
            </DS.Avatar>
            <DS.Avatar size={size} data-testid={`avatar-${size}-initials`}>
              <DS.AvatarFallback name='Artem Miskevich' />
              <DS.AvatarContent>
                <DS.AvatarName>Artem Miskevich</DS.AvatarName>
              </DS.AvatarContent>
            </DS.Avatar>
            <div data-frame-style='branded'>
              <DS.Avatar size={size} data-testid={`avatar-${size}-branded`}>
                <DS.AvatarFallback name='Artem Miskevich' />
                <DS.AvatarContent>
                  <DS.AvatarName>Artem Miskevich</DS.AvatarName>
                </DS.AvatarContent>
              </DS.Avatar>
            </div>
            <div className='w-120'>
              <DS.Avatar size={size} data-testid={`avatar-${size}-truncated`}>
                <DS.AvatarFallback name='Maximilian Alexander-Montgomery' />
                <DS.AvatarContent>
                  <DS.AvatarName>Maximilian Alexander-Montgomery</DS.AvatarName>
                </DS.AvatarContent>
              </DS.Avatar>
            </div>
          </DS.VStack>
        ))}
      </DS.VStack>
    </div>
  </DS.VStack>
);

export const WithDescription: StoryFn<AvatarProps> = () => (
  <DS.VStack gap={32} align='start'>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <VStack gap={16} align='start' data-testid='avatar'>
        <Avatar data-testid='avatar-photo'>
          <AvatarImage src={PHOTO} />
          <AvatarFallback name='Artem Miskevich' />
          <AvatarContent>
            <AvatarName>Artem Miskevich</AvatarName>
            <AvatarDescription>admin@wallarm.com</AvatarDescription>
          </AvatarContent>
        </Avatar>
        <Avatar size='md' data-testid='avatar-md'>
          <AvatarFallback name='Artem Miskevich' />
          <AvatarContent>
            <AvatarName>Artem Miskevich</AvatarName>
            <AvatarDescription>admin@wallarm.com</AvatarDescription>
          </AvatarContent>
        </Avatar>
        <div className='w-160'>
          <Avatar data-testid='avatar-truncated'>
            <AvatarFallback />
            <AvatarContent>
              <AvatarName>Maximilian Alexander-Montgomery</AvatarName>
              <AvatarDescription>maximilian.alexander-montgomery@wallarm.com</AvatarDescription>
            </AvatarContent>
          </Avatar>
        </div>
      </VStack>
    </div>
    {/* DS: WithDescription (from components/Avatar/Avatar.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.VStack gap={16} align='start' data-testid='avatar'>
        <DS.Avatar data-testid='avatar-photo'>
          <DS.AvatarImage src={PHOTO} />
          <DS.AvatarFallback name='Artem Miskevich' />
          <DS.AvatarContent>
            <DS.AvatarName>Artem Miskevich</DS.AvatarName>
            <DS.AvatarDescription>admin@wallarm.com</DS.AvatarDescription>
          </DS.AvatarContent>
        </DS.Avatar>
        <DS.Avatar size='md' data-testid='avatar-md'>
          <DS.AvatarFallback name='Artem Miskevich' />
          <DS.AvatarContent>
            <DS.AvatarName>Artem Miskevich</DS.AvatarName>
            <DS.AvatarDescription>admin@wallarm.com</DS.AvatarDescription>
          </DS.AvatarContent>
        </DS.Avatar>
        <div className='w-160'>
          <DS.Avatar data-testid='avatar-truncated'>
            <DS.AvatarFallback />
            <DS.AvatarContent>
              <DS.AvatarName>Maximilian Alexander-Montgomery</DS.AvatarName>
              <DS.AvatarDescription>
                maximilian.alexander-montgomery@wallarm.com
              </DS.AvatarDescription>
            </DS.AvatarContent>
          </DS.Avatar>
        </div>
      </DS.VStack>
    </div>
  </DS.VStack>
);
export const Agent: StoryFn<AvatarProps> = () => (
  <DS.VStack gap={32} align='start'>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <VStack gap={16} align='start' data-testid='avatar'>
        <Avatar size='sm' data-testid='avatar-person'>
          <AvatarFallback name='Artem Miskevich' />
          <AvatarContent>
            <AvatarName>Artem Miskevich</AvatarName>
          </AvatarContent>
        </Avatar>
        {([20, 24, 16] as const).map((size: 20 | 24 | 16) => (
          <AgentItem key={size} agent='radar' size={size} data-testid={`avatar-agent-${size}`}>
            <AvatarContent>
              <AvatarName>Radar</AvatarName>
            </AvatarContent>
          </AgentItem>
        ))}
        <AgentItem agent='sift' data-testid='avatar-agent-description'>
          <AvatarContent>
            <AvatarName>Sift</AvatarName>
            <AvatarDescription>False Positive Analyzer</AvatarDescription>
          </AvatarContent>
        </AgentItem>
        <div className='w-120'>
          <AgentItem agent='tune' data-testid='avatar-agent-truncated'>
            <AvatarContent>
              <AvatarName>Tune, the policy tuning agent</AvatarName>
            </AvatarContent>
          </AgentItem>
        </div>
      </VStack>
    </div>
    {/* DS: Agent (from components/Avatar/Avatar.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.VStack gap={16} align='start' data-testid='avatar'>
        <DS.Avatar size='sm' data-testid='avatar-person'>
          <DS.AvatarFallback name='Artem Miskevich' />
          <DS.AvatarContent>
            <DS.AvatarName>Artem Miskevich</DS.AvatarName>
          </DS.AvatarContent>
        </DS.Avatar>
        {([20, 24, 16] as const).map(size => (
          <DS.AgentItem key={size} agent='radar' size={size} data-testid={`avatar-agent-${size}`}>
            <DS.AvatarContent>
              <DS.AvatarName>Radar</DS.AvatarName>
            </DS.AvatarContent>
          </DS.AgentItem>
        ))}
        <DS.AgentItem agent='sift' data-testid='avatar-agent-description'>
          <DS.AvatarContent>
            <DS.AvatarName>Sift</DS.AvatarName>
            <DS.AvatarDescription>False Positive Analyzer</DS.AvatarDescription>
          </DS.AvatarContent>
        </DS.AgentItem>
        <div className='w-120'>
          <DS.AgentItem agent='tune' data-testid='avatar-agent-truncated'>
            <DS.AvatarContent>
              <DS.AvatarName>Tune, the policy tuning agent</DS.AvatarName>
            </DS.AvatarContent>
          </DS.AgentItem>
        </div>
      </DS.VStack>
    </div>
  </DS.VStack>
);

export const Fallback: StoryFn<AvatarProps> = () => (
  <DS.VStack gap={32} align='start'>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <HStack gap={12} align='center' data-testid='avatar'>
        <Avatar>
          <AvatarFallback name='Grace Hopper' />
        </Avatar>
        <Avatar>
          <AvatarFallback />
        </Avatar>
        <Avatar data-testid='avatar-broken-initials'>
          <AvatarImage src='data:,' />
          <AvatarFallback name='Alan Turing' />
        </Avatar>
        <Avatar data-testid='avatar-broken-icon'>
          <AvatarImage src='data:,' />
          <AvatarFallback />
        </Avatar>
      </HStack>
    </div>
    {/* DS: Fallback (from components/Avatar/Avatar.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.HStack gap={12} align='center' data-testid='avatar'>
        <DS.Avatar>
          <DS.AvatarFallback name='Grace Hopper' />
        </DS.Avatar>
        <DS.Avatar>
          <DS.AvatarFallback />
        </DS.Avatar>
        {/* `data:,` is an empty image that fails to load on purpose, without a network request. */}
        <DS.Avatar data-testid='avatar-broken-initials'>
          <DS.AvatarImage src='data:,' />
          <DS.AvatarFallback name='Alan Turing' />
        </DS.Avatar>
        <DS.Avatar data-testid='avatar-broken-icon'>
          <DS.AvatarImage src='data:,' />
          <DS.AvatarFallback />
        </DS.Avatar>
      </DS.HStack>
    </div>
  </DS.VStack>
);

export const CustomIcon: StoryFn<AvatarProps> = () => (
  <DS.VStack gap={32} align='start'>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <Avatar data-testid='avatar'>
        <AvatarFallback icon={Activity} />
      </Avatar>
    </div>
    {/* DS: CustomIcon (from components/Avatar/Avatar.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.Avatar data-testid='avatar'>
        <DS.AvatarFallback icon={Activity} />
      </DS.Avatar>
    </div>
  </DS.VStack>
);

export const Branded: StoryFn<AvatarProps> = () => (
  <DS.VStack gap={32} align='start'>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <HStack gap={12} align='center' data-frame-style='branded' data-testid='avatar'>
        <Avatar>
          <AvatarFallback />
        </Avatar>
        <Avatar>
          <AvatarFallback name='Ada Lovelace' />
        </Avatar>
        <Avatar data-testid='avatar-branded-photo'>
          <AvatarImage src={PHOTO} />
          <AvatarFallback />
        </Avatar>
      </HStack>
    </div>
    {/* DS: Branded (from components/Avatar/Avatar.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.HStack gap={12} align='center' data-frame-style='branded' data-testid='avatar'>
        <DS.Avatar>
          <DS.AvatarFallback />
        </DS.Avatar>
        <DS.Avatar>
          <DS.AvatarFallback name='Ada Lovelace' />
        </DS.Avatar>
        <DS.Avatar data-testid='avatar-branded-photo'>
          <DS.AvatarImage src={PHOTO} />
          <DS.AvatarFallback />
        </DS.Avatar>
      </DS.HStack>
    </div>
  </DS.VStack>
);

// The DS story's hook: the stored photo, the picked file and its preview.
const useAvatarUpload = (initial?: string) => {
  const [stored, setStored] = useState(initial);
  const [files, setFiles] = useState<File[]>([]);
  const preview = useFilePreviewUrl(files[0]);
  const remove = () => {
    setStored(undefined);
    setFiles([]);
  };
  return { src: preview ?? stored, files, setFiles, remove };
};

const useDsAvatarUpload = (initial?: string) => {
  const [stored, setStored] = useState(initial);
  const [files, setFiles] = useState<File[]>([]);
  const preview = DS.useFilePreviewUrl(files[0]);
  const remove = () => {
    setStored(undefined);
    setFiles([]);
  };
  return { src: preview ?? stored, files, setFiles, remove };
};

export const ClickToUpload: StoryFn = () => {
  const { src, files, setFiles } = useAvatarUpload();
  // DS: ClickToUpload (from components/Avatar/Avatar.stories.tsx)
  const { src: dsSrc, files: dsFiles, setFiles: setDsFiles } = useDsAvatarUpload();
  return (
    <DS.VStack gap={32} align='start'>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
        <FileUpload
          data-testid='avatar-upload'
          accept={ACCEPT}
          maxFileSize={MAX_SIZE}
          value={files}
          onValueChange={setFiles}
        >
          <FileUploadTrigger asChild data-analytics-id='AVATAR_CHANGE'>
            <Avatar asChild aria-label='Change avatar'>
              <button type='button'>
                <AvatarImage src={src} />
                <AvatarFallback />
                <AvatarOverlay />
              </button>
            </Avatar>
          </FileUploadTrigger>
          <FileUploadError />
        </FileUpload>
      </div>
      <div data-testid='ds'>
        <p className={label}>DS</p>
        <DS.FileUpload
          data-testid='avatar-upload'
          accept={ACCEPT}
          maxFileSize={MAX_SIZE}
          value={dsFiles}
          onValueChange={setDsFiles}
        >
          <DS.FileUploadTrigger asChild data-analytics-id='AVATAR_CHANGE'>
            <DS.Avatar as='button' aria-label='Change avatar'>
              <DS.AvatarImage src={dsSrc} />
              <DS.AvatarFallback />
              <DS.AvatarOverlay />
            </DS.Avatar>
          </DS.FileUploadTrigger>
          <DS.FileUploadError />
        </DS.FileUpload>
      </div>
    </DS.VStack>
  );
};

export const WithActions: StoryFn = () => {
  const { src, files, setFiles, remove } = useAvatarUpload(PHOTO);
  // DS: WithActions (from components/Avatar/Avatar.stories.tsx)
  const {
    src: dsSrc,
    files: dsFiles,
    setFiles: setDsFiles,
    remove: dsRemove,
  } = useDsAvatarUpload(PHOTO);
  return (
    <DS.VStack gap={32} align='start'>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
        <FileUpload
          data-testid='avatar-upload'
          accept={ACCEPT}
          maxFileSize={MAX_SIZE}
          value={files}
          onValueChange={setFiles}
        >
          <HStack gap={12} align='center' className='w-[480px] justify-between'>
            <VStack gap={0} align='start'>
              <FieldLabel>Avatar</FieldLabel>
              <FieldDescription>PNG, JPEG, or WebP · up to 512 KB</FieldDescription>
            </VStack>
            <HStack gap={12} align='center'>
              {src && (
                <Button
                  variant='ghost'
                  color='neutral'
                  size='small'
                  aria-label='Remove avatar'
                  data-testid='avatar-remove'
                  onClick={remove}
                >
                  <Trash2 />
                </Button>
              )}
              <FileUploadTrigger
                variant='ghost'
                color='neutral'
                size='small'
                aria-label='Replace avatar'
              >
                <RefreshCcw />
              </FileUploadTrigger>
              <Avatar data-testid='avatar'>
                <AvatarImage src={src} />
                <AvatarFallback />
              </Avatar>
            </HStack>
          </HStack>
          <FileUploadError />
        </FileUpload>
      </div>
      <div data-testid='ds'>
        <p className={label}>DS</p>
        <DS.FileUpload
          data-testid='avatar-upload'
          accept={ACCEPT}
          maxFileSize={MAX_SIZE}
          value={dsFiles}
          onValueChange={setDsFiles}
        >
          <DS.HStack gap={12} align='center' className='w-[480px] justify-between'>
            <DS.VStack gap={0} align='start'>
              <DS.FieldLabel>Avatar</DS.FieldLabel>
              <DS.FieldDescription>PNG, JPEG, or WebP · up to 512 KB</DS.FieldDescription>
            </DS.VStack>
            <DS.HStack gap={12} align='center'>
              {dsSrc && (
                <DS.Button
                  variant='ghost'
                  color='neutral'
                  size='small'
                  aria-label='Remove avatar'
                  data-testid='avatar-remove'
                  onClick={dsRemove}
                >
                  <Trash2 />
                </DS.Button>
              )}
              <DS.FileUploadTrigger
                variant='ghost'
                color='neutral'
                size='small'
                aria-label='Replace avatar'
              >
                <RefreshCcw />
              </DS.FileUploadTrigger>
              <DS.Avatar data-testid='avatar'>
                <DS.AvatarImage src={dsSrc} />
                <DS.AvatarFallback />
              </DS.Avatar>
            </DS.HStack>
          </DS.HStack>
          <DS.FileUploadError />
        </DS.FileUpload>
      </div>
    </DS.VStack>
  );
};

export const Uploading: StoryFn = () => (
  <DS.VStack gap={32} align='start'>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <FileUpload data-testid='avatar-upload' accept={ACCEPT}>
        <FileUploadTrigger asChild disabled>
          <Avatar asChild aria-label='Change avatar' aria-busy>
            <button type='button'>
              <AvatarImage src={PHOTO} />
              <AvatarFallback />
              <AvatarOverlay visible>
                <Loader size='md' />
              </AvatarOverlay>
            </button>
          </Avatar>
        </FileUploadTrigger>
      </FileUpload>
    </div>
    {/* DS: Uploading (from components/Avatar/Avatar.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.FileUpload data-testid='avatar-upload' accept={ACCEPT}>
        <DS.FileUploadTrigger asChild disabled>
          <DS.Avatar as='button' aria-label='Change avatar' aria-busy>
            <DS.AvatarImage src={PHOTO} />
            <DS.AvatarFallback />
            <DS.AvatarOverlay visible>
              <DS.Loader size='md' />
            </DS.AvatarOverlay>
          </DS.Avatar>
        </DS.FileUploadTrigger>
      </DS.FileUpload>
    </div>
  </DS.VStack>
);

// A path the probe serves late (playwright `route`); without the probe it 404s and settles to error.
const SLOW = '/lab-avatar-slow.png';
// An image that fails to load without a request: no 404 in the network log or the console.
const BROKEN = 'data:,';

type LogEntry = { status: AvatarStatus; reason: string; n: number };
/**
 * Probe only (no DS story exposes the callback): switch `src`, mount or unmount `AvatarImage`, and
 * read `onStatusChange` in the log. With no `src` it reports `error` once at mount; a change to a
 * slow source brings the fallback back with no callback until it settles; removing the image shows
 * the fallback with no callback.
 */
export const StatusCallback: StoryFn = () => {
  const [src, setSrc] = useState<string | undefined>(undefined);
  const [mounted, setMounted] = useState(true);
  const [log, setLog] = useState<LogEntry[]>([]);
  const handleStatusChange = (status: AvatarStatus, { reason }: AvatarStatusChangeDetails) =>
    setLog(entries => [...entries, { status, reason, n: entries.length }]);
  const showNone = () => setSrc(undefined);
  const showPhoto = () => setSrc(PHOTO);
  const showSlow = () => setSrc(`${SLOW}?t=${Date.now()}`);
  const showBroken = () => setSrc(BROKEN);
  const toggleImage = () => setMounted(value => !value);
  return (
    <VStack gap={16} align='start' data-testid='lab'>
      <HStack gap={8}>
        <Button
          size='small'
          variant='outline'
          color='neutral'
          data-testid='lab-src-none'
          onClick={showNone}
        >
          No src
        </Button>
        <Button
          size='small'
          variant='outline'
          color='neutral'
          data-testid='lab-src-photo'
          onClick={showPhoto}
        >
          Photo
        </Button>
        <Button
          size='small'
          variant='outline'
          color='neutral'
          data-testid='lab-src-slow'
          onClick={showSlow}
        >
          Slow
        </Button>
        <Button
          size='small'
          variant='outline'
          color='neutral'
          data-testid='lab-src-broken'
          onClick={showBroken}
        >
          Broken
        </Button>
        <Button
          size='small'
          variant='outline'
          color='neutral'
          data-testid='lab-toggle-image'
          onClick={toggleImage}
        >
          {mounted ? 'Unmount image' : 'Mount image'}
        </Button>
      </HStack>
      <Avatar size='xl' data-testid='avatar' onStatusChange={handleStatusChange}>
        {mounted && <AvatarImage src={src} />}
        <AvatarFallback name='Ada Lovelace' />
      </Avatar>
      <ol data-testid='lab-status-log' className='text-xs text-text-secondary'>
        {log.map(({ status, reason, n }: LogEntry) => (
          <li key={n}>
            {status} ({reason})
          </li>
        ))}
      </ol>
    </VStack>
  );
};
