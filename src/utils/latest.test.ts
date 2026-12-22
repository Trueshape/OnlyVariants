import { expect, it } from 'vitest';
import type { Variant } from '../types/variant';
import { latestCards } from './latest';

const card = (id: string, addedDate: string): Variant => ({
  id,
  cardName: id,
  variantName: '',
  releaseStatus: 'released',
  addedDate: `${addedDate}T05:00:00.000Z`,
});
const all = [card('Old', '2026-09-03'), card('Wasp', '2026-12-01'), card('Thor', '2026-12-20'), card('Ares', '2026-12-20')];
const at = (day: string) => {
  const { cards, batch } = latestCards(all, Date.parse(day));
  return [cards.map((v) => v.id), batch];
};

it('keeps the last 30 days, newest first', () => {
  expect(at('2026-12-22')).toEqual([['Ares', 'Thor', 'Wasp'], 2]);
  expect(at('2027-01-05')).toEqual([['Ares', 'Thor'], 2]);
});

it('keeps the last cards added when 30 days bring none', () => {
  expect(at('2027-06-01')).toEqual([['Ares', 'Thor'], 2]);
});
