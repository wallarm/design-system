// Ported from UI SDK (vercel-labs/ui, 220c1a0), Apache-2.0; modified.
import { describe, expect, it } from '@rstest/core';

import { edgePath } from './edgePath';

describe('edgePath', () => {
  it('curves out of the right side into the left one, as the connect examples measured', () => {
    // The connect example's Prompt → Answer edge on the UI SDK oracle:
    // M120,90 C158.89730067755346,90 137.10269932244654,36 176,36.
    expect(edgePath({ x: 120, y: 90 }, { x: 176, y: 36 }).d).toBe(
      'M120,90 C158.9,90 137.1,36 176,36',
    );
    // Reach is at least 30: connect-patch's Synth → Channel 3, M104,116 C144,116 144,116 184,116.
    expect(edgePath({ x: 104, y: 116 }, { x: 184, y: 116 }).d).toBe(
      'M104,116 C144,116 144,116 184,116',
    );
  });

  it('draws straight lines and rounded steps with their midpoints', () => {
    expect(edgePath({ x: 0, y: 0 }, { x: 10, y: 20 }, { shape: 'straight' })).toEqual({
      d: 'M0,0 L10,20',
      mid: { x: 5, y: 10 },
    });
    expect(edgePath({ x: 0, y: 0 }, { x: 100, y: 40 }, { shape: 'step' })).toEqual({
      d: 'M0,0 L42,0 Q50,0 50,8 L50,32 Q50,40 58,40 L100,40',
      mid: { x: 50, y: 20 },
    });
  });
});
