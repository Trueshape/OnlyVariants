import { expect, it } from 'vitest';
import { readableColor } from './color';

it('lightens only the colors that are hard to read on a card', () => {
  expect(readableColor('#edd32c', 0.06)).toBe('#edd32c');
  expect(readableColor('#536ef3', 0.18)).not.toBe('#536ef3');
  expect(readableColor('#636369')).not.toBe('#636369');
});
