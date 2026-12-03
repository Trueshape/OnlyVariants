import { describe, expect, it } from 'vitest';
import { assertPlausibleCount } from './output.js';

describe('assertPlausibleCount', () => {
  it('rejects an empty scrape', () => {
    expect(() => assertPlausibleCount(0, 0)).toThrow();
    expect(() => assertPlausibleCount(0, 5000)).toThrow();
  });

  it('rejects a scrape much smaller than the previous one', () => {
    expect(() => assertPlausibleCount(4000, 5000)).toThrow();
  });

  it('accepts a first scrape, a similar count or growth', () => {
    expect(() => assertPlausibleCount(5000, 0)).not.toThrow();
    expect(() => assertPlausibleCount(4600, 5000)).not.toThrow();
    expect(() => assertPlausibleCount(5300, 5000)).not.toThrow();
  });
});
