// @rstest-environment node
import { describe, expect, it } from '@rstest/core';
import { dsFolder } from './dsFolder';

describe('dsFolder', () => {
  it('finds the DS component of a lab twin', () => {
    expect(dsFolder('Popover')).toBe('Popover');
    expect(dsFolder('RadioGroup')).toBe('Radio');
    expect(dsFolder('EditableCell')).toBe('Table/EditableCell');
    expect(dsFolder('Toolbar')).toBeNull();
  });
});
