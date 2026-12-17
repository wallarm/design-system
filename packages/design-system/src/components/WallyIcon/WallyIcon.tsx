import type { FC, Ref, SVGProps } from 'react';
import type { VariantProps } from 'class-variance-authority';
import { glyphTree } from '../../lib/agent-characters/glyph';
import { lookOf } from '../../lib/agent-characters/look';
import { cn } from '../../utils/cn';
import { renderSvgNode } from '../../utils/renderSvgNode';
import { wallyIconVariants } from './classes';
import type { WallyIconSize, WallyIconStyle } from './types';

type WallyIconVariantProps = VariantProps<typeof wallyIconVariants>;

export interface WallyIconProps
  extends Omit<SVGProps<SVGSVGElement>, 'style'>,
    WallyIconVariantProps {
  ref?: Ref<SVGSVGElement>;
  variant?: WallyIconStyle;
}

// Wally's glyph from the agent characters, the art AgentGlyph draws. Its box is 136 × 128 around a body
// centred at x 60; the badge is a 136 circle with the drawn character (its middle at y 58) scaled into its centre.
const WALLY = lookOf('wally');
const HEIGHT: Record<WallyIconSize, number> = { xs: 16, sm: 20, md: 24, lg: 32, xl: 64 };
const BADGE_SCALE = 0.8;

export const WallyIcon: FC<WallyIconProps> = ({
  ref,
  variant = 'simple',
  size = 'md',
  className,
  ...props
}) => {
  const circle = variant === 'circle';
  const h = HEIGHT[size ?? 'md'];
  // glyphTree sizes its strokes by the glyph's width in px: 1 px at any size
  const width = circle ? h * BADGE_SCALE : (h * 136) / 128;
  const glyph = glyphTree(WALLY, width, 'idle', 'wally-icon-crown').children.map((n, i) =>
    renderSvgNode(n, i),
  );

  return (
    <svg
      {...props}
      ref={ref}
      data-slot='wally-icon'
      viewBox={circle ? '-8 -18 136 136' : '-8 -14 136 128'}
      fill='none'
      xmlns='http://www.w3.org/2000/svg'
      className={cn(wallyIconVariants({ size }), 'w-auto', className)}
    >
      {circle ? (
        <>
          <circle cx='60' cy='50' r='68' className='fill-bg-surface-1' />
          <g transform={`translate(60 50) scale(${BADGE_SCALE}) translate(-60 -58)`}>{glyph}</g>
        </>
      ) : (
        glyph
      )}
    </svg>
  );
};

WallyIcon.displayName = 'WallyIcon';
