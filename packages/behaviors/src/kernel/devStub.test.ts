import { describe, expect, it, rs } from '@rstest/core';

import { DEV } from '#dev';

import * as dev from './dev';
import * as stub from './devStub';

describe('#dev', () => {
  it("the stub has dev's export names", () => {
    expect(Object.keys(stub).sort()).toEqual(Object.keys(dev).sort());
    expect(stub.DEV).toBe(false);
    expect(stub.devError('WDS-B027', 'x')).toEqual(new Error('x'));
  });

  it('DEV is true under rstest', () => {
    expect(DEV).toBe(true);
  });

  it('listDataProblems names the closest type with the stub', async () => {
    rs.resetModules();
    rs.doMock('#dev', () => stub);
    const { listDataProblems } = await import('../collections/listData');
    expect((await import('#dev')).DEV).toBe(false);
    expect(listDataProblems([{ type: 'seperator' }]).join('\n')).toContain('separator');
    rs.doUnmock('#dev');
  });
});
