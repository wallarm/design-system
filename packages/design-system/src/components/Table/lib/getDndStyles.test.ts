import { describe, expect, it } from '@rstest/core';

import { TABLE_DRAGGED_CLASS } from '../classes';
import { getDndStyles, TABLE_DND_TRANSITION } from './getDndStyles';

const transform = { x: 24, y: 40, scaleX: 1, scaleY: 1 };

describe('Table drag presentation', () => {
  it('leaves disabled columns untouched', () => {
    expect(
      getDndStyles({ canDnd: false, isDragging: false, transform, transition: undefined }),
    ).toEqual({ style: {}, className: '' });
  });

  it('shares source dimming and keeps pointer movement immediate', () => {
    const result = getDndStyles({
      canDnd: true,
      isDragging: true,
      transform,
      transition: undefined,
    });
    expect(result.style).toEqual({ '--table-dnd-transform': 'translate3d(24px, 40px, 0)' });
    expect(result.className).toContain(TABLE_DRAGGED_CLASS);
    expect(result.className).not.toContain('transition-[transform,');
  });

  it('animates displaced columns but preserves the dnd-kit reset frame', () => {
    const transition = `transform ${TABLE_DND_TRANSITION.duration}ms ${TABLE_DND_TRANSITION.easing}`;
    const displaced = getDndStyles({ canDnd: true, isDragging: false, transform, transition });
    expect(displaced.className).toContain('transition-[transform,');
    expect(displaced.className).toContain(
      'motion-reduce:transition-[opacity,color,background-color]',
    );
    const reset = getDndStyles({
      canDnd: true,
      isDragging: false,
      transform,
      transition: 'transform 0ms linear',
    });
    expect(reset.className).not.toContain('transition-[transform,');
  });
});
