import { describe, expect, it } from 'vitest';
import vm from 'vm';
import { patchBundle } from './bundle.js';

const run = (content) => {
  const sandbox = {};
  vm.createContext(sandbox);
  vm.runInContext(patchBundle(content), sandbox);
  return sandbox.__extractedData;
};

describe('patchBundle', () => {
  it('reads the current bundle format', () => {
    const bundle =
      'import e from"./d-1.js";e(import.meta,`id`);import{vo as t}from"./app-shell-shared-2.js";var n=t({n:1});export{n as default};';
    expect(run(bundle).n).toBe(1);
  });

  it('reads the previous bundle format', () => {
    const bundle = 'import{t as e}from"./codec-2.js";var t=e({n:2});export{t as default};';
    expect(run(bundle).n).toBe(2);
  });

  it('throws on an unrecognized format', () => {
    expect(() => patchBundle('export default {}')).toThrow(/formato/);
  });
});
