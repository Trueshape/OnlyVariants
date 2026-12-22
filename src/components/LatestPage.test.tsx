// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, renderHook, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import type { Variant } from '../types/variant';
import LatestPage from './LatestPage';
import { useLatest } from '../hooks/useLatest';
import { CardConfigProvider } from '../contexts/CardConfigContext';
import { DEFAULT_STYLE } from '../hooks/useStatusStyles';

afterEach(() => cleanup());

const card = (addedDate: string): Variant => ({ id: addedDate, cardName: 'Thor', variantName: 'Pixel', releaseStatus: 'unreleased', addedDate });

it('adds a card to a list with one click and keeps owned ones off the wishlist', () => {
  const add = vi.fn();
  const onSeen = vi.fn();
  render(
    <CardConfigProvider
      value={{
        listTabs: [
          { id: 'wishlist', name: 'Wishlist', kind: 'wishlist', listKey: 'w' },
          { id: 'fav', name: 'Favorites', kind: 'list', listKey: 'f' },
        ],
        listStore: { list: () => ({ has: () => false, add, remove: () => {}, size: 0, ids: [] }), destroy: () => {} },
        statusStyles: { get: () => DEFAULT_STYLE, isCustomized: () => false, set: () => {}, reset: () => {} },
        badgeColors: { get: () => '#dfe2e8', isCustomized: () => false, set: () => {}, reset: () => {} },
      }}
    >
      <LatestPage cards={[card('2026-12-20')]} ownedIds={new Set(['2026-12-20'])} onSeen={onSeen} onFilter={() => {}} />
    </CardConfigProvider>,
    { wrapper: MemoryRouter }
  );
  expect(onSeen).toHaveBeenCalled();
  expect(screen.getByRole('button', { name: 'Wishlist' })).toBeDisabled();
  fireEvent.click(screen.getByRole('button', { name: 'Favorites' }));
  expect(add).toHaveBeenCalledWith('2026-12-20');
});

it('signals new cards until the page is visited, then only when others arrive', () => {
  localStorage.removeItem('marvelSnapLatestSeen');
  const first = [card('2026-12-20')];
  const { result, rerender } = renderHook(({ all }) => useLatest(all), { initialProps: { all: first } });
  expect(result.current.hasNew).toBe(true);
  result.current.markSeen();
  rerender({ all: first });
  expect(result.current.hasNew).toBe(false);
  rerender({ all: [...first, card('2026-12-23')] });
  expect(result.current.hasNew).toBe(true);
});
