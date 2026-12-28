import { describe, expect, it } from '@rstest/core';

import { parseGuarantees } from '../parse-guarantees.js';

describe('parseGuarantees', () => {
  it("lists the titles of a component's e2e tests, each once, without screenshots", () => {
    const titles = parseGuarantees('Popover');
    expect(titles).toContain('Should close popover via Escape key');
    expect(new Set(titles).size).toBe(titles.length);
  });

  it('a component without e2e tests has none', () => {
    expect(parseGuarantees('Checkmark')).toEqual([]);
  });
});
