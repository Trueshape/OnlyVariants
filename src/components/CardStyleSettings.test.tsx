// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { afterEach, beforeEach, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import CardStyleSettings from './CardStyleSettings';
import { CardConfigProvider } from '../contexts/CardConfigContext';
import { useStatusStyles } from '../hooks/useStatusStyles';
import type { TabDef } from '../hooks/useTabs';
import type { Variant } from '../types/variant';

beforeEach(() => localStorage.clear());
afterEach(() => cleanup());

const wishlist: TabDef = { id: 'wishlist', name: 'Wishlist', kind: 'wishlist', listKey: 'w' };
const base = { variantName: 'Cyber', addedDate: '2024-01-01' };
const variants: Variant[] = [
  { ...base, id: 'out', cardName: 'Iron Man', releaseStatus: 'released' },
  { ...base, id: 'soon', cardName: 'Thor', releaseStatus: 'unreleased', releaseDate: '2999-01-05T12:00:00Z' },
];

function Harness() {
  const statusStyles = useStatusStyles();
  return (
    <CardConfigProvider
      value={{
        listTabs: [wishlist],
        listStore: {
          list: () => ({ has: () => false, add: () => {}, remove: () => {}, size: 0, ids: [] }),
          destroy: () => {},
        },
        statusStyles,
        badgeColors: { get: () => '#dfe2e8', isCustomized: () => false, set: () => {}, reset: () => {} },
      }}
    >
      <CardStyleSettings
        allVariants={variants}
        allTabs={[wishlist]}
        listTabs={[wishlist]}
        statusStyles={statusStyles}
        cardFrame={{ background: false, border: false }}
        onCardFrameChange={() => {}}
      />
    </CardConfigProvider>
  );
}

it('previews the status whose row is being edited, live', () => {
  const { container } = render(<Harness />);
  const indicator = () => container.querySelector('.css-live-preview .card-hero-ribbon')?.textContent;

  fireEvent.change(screen.getByLabelText('Unreleased indicator style'), { target: { value: 'ribbon' } });
  expect(indicator()).toBe('Jan 5, 2999');

  fireEvent.change(screen.getByLabelText('Wishlist indicator style'), { target: { value: 'ribbon' } });
  expect(indicator()).toBe('Wishlist');
  expect(screen.getByLabelText('Live preview')).toHaveValue('wishlist');
});
