import type { FC, ReactNode, SVGProps } from 'react';

// The stories' glyphs: inline SVG, 1em, `currentColor`, hidden from screen readers. Each name is
// a DS icon the primitive stories used; rare ones reuse the nearest glyph. `data-icon` is the
// glyph's name, so the docs theme can show one of two by the state around it.
export type IconProps = SVGProps<SVGSVGElement>;

const glyph = (name: string, paths: ReactNode): FC<IconProps> => {
  const Icon: FC<IconProps> = props => (
    <svg
      viewBox='0 0 24 24'
      width='1em'
      height='1em'
      fill='none'
      stroke='currentColor'
      strokeWidth={2}
      strokeLinecap='round'
      strokeLinejoin='round'
      aria-hidden='true'
      focusable='false'
      data-icon={name}
      {...props}
    >
      {paths}
    </svg>
  );
  Icon.displayName = name;
  return Icon;
};

const circle = <circle cx='12' cy='12' r='9' />;
const square = <rect x='3' y='3' width='18' height='18' rx='2' />;

export const X = glyph('x', <path d='M18 6 6 18M6 6l12 12' />);
export const Check = glyph('check', <path d='M20 6 9 17l-5-5' />);
export const Minus = glyph('minus', <path d='M5 12h14' />);
export const Plus = glyph('plus', <path d='M12 5v14M5 12h14' />);
export const ChevronDown = glyph('chevron-down', <path d='m6 9 6 6 6-6' />);
export const ChevronUp = glyph('chevron-up', <path d='m18 15-6-6-6 6' />);
export const ChevronLeft = glyph('chevron-left', <path d='m15 18-6-6 6-6' />);
export const ChevronRight = glyph('chevron-right', <path d='m9 18 6-6-6-6' />);
export const ChevronFirst = glyph('chevron-first', <path d='m17 18-6-6 6-6M7 6v12' />);
export const ChevronLast = glyph('chevron-last', <path d='m7 18 6-6-6-6M17 6v12' />);
export const ArrowDown = glyph('arrow-down', <path d='M12 5v14m7-7-7 7-7-7' />);
export const ArrowUp = glyph('arrow-up', <path d='M12 19V5m-7 7 7-7 7 7' />);
export const ArrowLeft = glyph('arrow-left', <path d='M19 12H5m7 7-7-7 7-7' />);
export const ArrowRight = glyph('arrow-right', <path d='M5 12h14m-7-7 7 7-7 7' />);
export const CornerDownLeft = glyph(
  'corner-down-left',
  <path d='M20 4v7a4 4 0 0 1-4 4H4m5-5-5 5 5 5' />,
);
export const WrapText = CornerDownLeft;
export const Search = glyph(
  'search',
  <>
    <circle cx='11' cy='11' r='7' />
    <path d='m21 21-4.3-4.3' />
  </>,
);
export const OctagonAlert = glyph(
  'alert',
  <>
    {circle}
    <path d='M12 8v4M12 16h.01' />
  </>,
);
export const CircleCheck = glyph(
  'circle-check',
  <>
    {circle}
    <path d='m9 12 2 2 4-4' />
  </>,
);
export const Clock = glyph(
  'clock',
  <>
    {circle}
    <path d='M12 7v5l3 2' />
  </>,
);
export const Globe = glyph(
  'globe',
  <>
    {circle}
    <path d='M3 12h18M12 3a14 14 0 0 1 0 18 14 14 0 0 1 0-18' />
  </>,
);
export const Dot = glyph('dot', <circle cx='12' cy='12' r='3' fill='currentColor' />);
export const Ellipsis = glyph('ellipsis', <path d='M5 12h.01M12 12h.01M19 12h.01' />);
export const LoaderCircle = glyph('loader', <path d='M21 12a9 9 0 1 1-6.2-8.6' />);
export const Calendar = glyph(
  'calendar',
  <>
    <rect x='3' y='4' width='18' height='18' rx='2' />
    <path d='M16 2v4M8 2v4M3 10h18' />
  </>,
);
export const Eye = glyph(
  'eye',
  <>
    <path d='M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z' />
    <circle cx='12' cy='12' r='3' />
  </>,
);
export const EyeOff = glyph(
  'eye-off',
  <>
    <path d='M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z' />
    <path d='m3 3 18 18' />
  </>,
);
export const File = glyph(
  'file',
  <path d='M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8zM14 2v6h6' />,
);
export const FileText = File;
export const Folder = glyph(
  'folder',
  <path d='M3 6a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z' />,
);
export const Server = glyph(
  'server',
  <>
    <rect x='3' y='3' width='18' height='7' rx='2' />
    <rect x='3' y='14' width='18' height='7' rx='2' />
    <path d='M7 6.5h.01M7 17.5h.01' />
  </>,
);
export const Shield = glyph('shield', <path d='M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z' />);
export const MapPin = glyph(
  'pin',
  <>
    <path d='M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0z' />
    <circle cx='12' cy='10' r='3' />
  </>,
);
export const Pin = MapPin;
export const Share = glyph(
  'share',
  <path d='M12 15V3m-4 4 4-4 4 4M4 13v6a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-6' />,
);
export const Download = glyph(
  'download',
  <path d='M12 3v12m-4-4 4 4 4-4M4 15v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4' />,
);
export const Trash = glyph('trash', <path d='M3 6h18M8 6V4h8v2m-9 0 1 15h8l1-15' />);
export const Maximize = glyph('maximize', <path d='M8 3H3v5M16 3h5v5M8 21H3v-5M16 21h5v-5' />);
export const SquarePlus = glyph(
  'square-plus',
  <>
    {square}
    <path d='M12 8v8M8 12h8' />
  </>,
);
export const SquareMinus = glyph(
  'square-minus',
  <>
    {square}
    <path d='M8 12h8' />
  </>,
);
