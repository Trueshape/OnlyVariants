// @vitest-environment jsdom
import { afterEach, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import type { Variant } from '../types/variant';
import LightboxHost from './LightboxHost';
import { getLightboxState, openLightbox } from './lightboxStore';
import { CardConfigProvider } from '../contexts/CardConfigContext';
import { DEFAULT_STYLE } from '../hooks/useStatusStyles';

afterEach(() => cleanup());

const card: Variant = { id: 'v', cardName: 'Thor', variantName: 'Pixel', releaseStatus: 'released', addedDate: '' };

function open(variant: Variant, onFilter = vi.fn()) {
  const view = render(
    <CardConfigProvider
      value={{
        listTabs: [],
        listStore: { list: () => ({ has: () => false, add: () => {}, remove: () => {}, size: 0, ids: [] }), destroy: () => {} },
        statusStyles: { get: () => DEFAULT_STYLE, isCustomized: () => false, set: () => {}, reset: () => {} },
        badgeColors: { get: () => '#dfe2e8', isCustomized: () => false, set: () => {}, reset: () => {} },
      }}
    >
      <LightboxHost onFilter={onFilter} />
    </CardConfigProvider>
  );
  act(() => openLightbox([variant], 0));
  fireEvent.load(screen.getByRole('img'));
  return { ...view, onFilter };
}

it('closes the enlarged card when its page is left', () => {
  const { unmount } = open(card);
  expect(getLightboxState()).not.toBeNull();
  unmount();
  expect(getLightboxState()).toBeNull();
});

it.each([
  ['character', 'Thor'],
  ['artist', 'Ryan Kinnaird'],
  ['theme', 'Pixel'],
  ['source', 'Bundle'],
])('filters by %s from the enlarged card and closes it', (facet, value) => {
  const { onFilter } = open({ ...card, artName: 'Dan Hipp, Ryan Kinnaird', source: 'Bundle' });
  fireEvent.click(screen.getByRole('button', { name: value }));
  expect(onFilter).toHaveBeenCalledWith(facet, value);
  expect(getLightboxState()).toBeNull();
});

it('leaves out what is not known', () => {
  open({ ...card, variantName: 'Unknown Variant' });
  expect(screen.getAllByRole('term').map((t) => t.textContent)).toEqual(['Character']);
});
