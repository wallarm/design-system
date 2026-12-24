import { describe, expect, it } from '@rstest/core';

import { migrateSource } from '../../lib/runner';
import { migration } from '../motion-tw-animate-removed';
import { apply } from './harness';

describe('motion-tw-animate-removed', () => {
  it('reports the peer import without editing source', () => {
    const code = "import 'tw-animate-css';\n";
    const result = apply(migration, code);
    expect(result.code).toBe(code);
    expect(result.reports).toHaveLength(1);
    expect(result.reports[0]).toContain('keep an explicit dependency/import');
  });

  it('recognizes aliases, namespaces and component-family subpaths', () => {
    for (const [declaration, tag] of [
      ["import { DialogContent as Surface } from '@wallarm-org/design-system';", 'Surface'],
      ["import { DialogContent } from '@wallarm-org/design-system/Dialog';", 'DialogContent'],
      ["import * as DS from '@wallarm-org/design-system';", 'DS.PopoverContent'],
      ["import * as Tooltip from '@wallarm-org/design-system/Tooltip';", 'Tooltip.TooltipContent'],
    ]) {
      const code = `${declaration}\nconst view = <${tag} className='data-[state=open]:fade-in-0' />;`;
      const result = migrateSource({ text: code, fileName: 'test.tsx', migrations: [migration] });
      expect(result.code).toBe(code);
      expect(result.manual).toHaveLength(1);
      expect(result.manual[0]?.message).toContain(`${tag} at line 2`);
    }
  });

  it('reports every legacy utility family and dynamic/spread overrides', () => {
    const declaration = "import { DrawerContent } from '@wallarm-org/design-system/Drawer';\n";
    for (const attrs of [
      'className="animate-in"',
      'className={"animate-out"}',
      'className={`fade-out-0`}',
      'className="zoom-in-95"',
      'className="zoom-out-90"',
      'className="data-[state=open]:slide-in-from-top-2"',
      'className="slide-out-to-right-full!"',
      'className={cn("fade-in-0", custom)}',
      'className={classes}',
      '{...props}',
      'className="p-4" {...props}',
      '{...props} className="fade-in-0"',
    ]) {
      const code = `${declaration}const view = <DrawerContent ${attrs} />;`;
      expect(apply(migration, code).reports).toHaveLength(1);
      expect(apply(migration, code).code).toBe(code);
    }
  });

  it('ignores local components, ordinary classes and a spread overridden by a safe className', () => {
    for (const code of [
      "import { DialogContent } from './Dialog'; const view = <DialogContent className='fade-in-0' />;",
      "const view = <div className='animate-in' />;",
      "import { Button } from '@wallarm-org/design-system'; const view = <Button className='fade-in-0' />;",
      "import { DialogContent } from '@wallarm-org/design-system'; const view = <DialogContent {...props} className='duration-popup motion-dialog' />;",
      "import { DialogContent } from '@wallarm-org/design-system'; const view = <DialogContent />;",
    ]) {
      expect(apply(migration, code).reports).toEqual([]);
    }
  });
});
