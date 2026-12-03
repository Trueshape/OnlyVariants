import { describe, expect, it } from 'vitest';
import { extractBundleData } from './bundle.js';

const bundleOf = (expr) => `import{t as e}from"./c.js";var t=e(${expr});export{t as default};`;

describe('extractBundleData', () => {
  it('reads the current bundle format', () => {
    const bundle =
      'import e from"./d-1.js";e(import.meta,`id`);import{vo as t}from"./app-shell-shared-2.js";var n=t({n:1});export{n as default};';
    expect(extractBundleData(bundle).n).toBe(1);
  });

  it('reads the previous bundle format', () => {
    const bundle = 'import{t as e}from"./codec-2.js";var t=e({n:2});export{t as default};';
    expect(extractBundleData(bundle).n).toBe(2);
  });

  it('throws on an unrecognized format', () => {
    expect(() => extractBundleData('export default {}')).toThrow(/formato/);
  });

  it('gives the bundle no way back to this process', () => {
    expect(() => extractBundleData(bundleOf('console.log.constructor("return process")()'))).toThrow();
    expect(() => extractBundleData(bundleOf('this.constructor.constructor("return process")()'))).toThrow();
    expect(() =>
      extractBundleData(bundleOf('globalThis.constructor.constructor("return process")()'))
    ).toThrow();
  });

  it('stops a bundle that loops inside a promise callback', () => {
    const bundle = bundleOf('(Promise.resolve().then(() => { for (;;); }), {n: 1})');
    expect(() => extractBundleData(bundle)).toThrow(/timed out/);
  }, 20000);
});
