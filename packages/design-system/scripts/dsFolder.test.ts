// @rstest-environment node
import { describe, expect, it } from '@rstest/core';

import { dsFolder, labTwins, twinOfPath } from './dsFolder';

describe('dsFolder', () => {
  it('finds the DS component of a lab twin', () => {
    expect(dsFolder('Popover')).toBe('Popover');
    expect(dsFolder('Radio')).toBe('Radio');
    expect(dsFolder('Table/EditableCell')).toBe('Table/EditableCell');
    expect(dsFolder('Listbox')).toBeNull();
  });
});

describe('labTwins', () => {
  it('lists the twins by DS path, not their subfolders', () => {
    const twins = labTwins();
    expect(twins).toContain('Radio');
    expect(twins).toContain('Table/EditableCell');
    expect(twins).not.toContain('FilterInput/FilterInputContext');
    expect(twins.length).toBeGreaterThanOrEqual(117);
  });
});

describe('twinOfPath', () => {
  it('finds the twin of a file at any depth', () => {
    expect(twinOfPath('Popover/Popover.stories.tsx')).toBe('Popover');
    expect(twinOfPath('FilterInput/stories/FilterInput.stories.tsx')).toBe('FilterInput');
    expect(twinOfPath('Table/EditableCell/EditableCell.stories.tsx')).toBe('Table/EditableCell');
    expect(twinOfPath('Nope/Nope.stories.tsx')).toBeUndefined();
  });
});
