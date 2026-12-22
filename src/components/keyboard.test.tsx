// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import VariantCard from './VariantCard';
import SummaryFilterForm from './SummaryFilterForm';
import { CardConfigProvider } from '../contexts/CardConfigContext';
import { DEFAULT_STYLE } from '../hooks/useStatusStyles';

afterEach(() => cleanup());

it('zooms, filters and adds to a list without the mouse', () => {
  const add = vi.fn();
  const onZoom = vi.fn();
  const onFilterSource = vi.fn();
  render(
    <CardConfigProvider
      value={{
        listTabs: [{ id: 'fav', name: 'Favorites', kind: 'list', listKey: 'f' }],
        listStore: { list: () => ({ has: () => false, add, remove: () => {}, size: 0, ids: [] }), destroy: () => {} },
        statusStyles: { get: () => DEFAULT_STYLE, isCustomized: () => false, set: () => {}, reset: () => {} },
        badgeColors: { get: () => '#dfe2e8', isCustomized: () => false, set: () => {}, reset: () => {} },
      }}
    >
      <VariantCard
        variant={{ id: 'v', cardName: 'Thor', variantName: 'Pixel', source: 'Bundle', releaseStatus: 'released', addedDate: '2024-01-01' }}
        isOwned={false}
        onZoom={onZoom}
        onFilterSource={onFilterSource}
      />
    </CardConfigProvider>
  );
  const image = screen.getByRole('button', { name: 'Thor - Pixel' });
  expect(image).toHaveAttribute('tabindex', '0');
  fireEvent.keyDown(image, { key: 'Enter' });
  expect(onZoom).toHaveBeenCalled();
  fireEvent.keyDown(screen.getByText('Bundle'), { key: ' ' });
  expect(onFilterSource).toHaveBeenCalledWith('Bundle');

  const more = screen.getByRole('button', { name: 'Lists for Thor' });
  more.focus();
  fireEvent.click(more);
  const menu = screen.getByRole('menu');
  expect(menu).toHaveFocus();
  fireEvent.keyDown(menu, { key: 'ArrowDown' });
  const item = screen.getByRole('menuitem', { name: 'Favorites' });
  expect(item).toHaveFocus();
  fireEvent.click(item);
  expect(add).toHaveBeenCalledWith('v');
  fireEvent.keyDown(item, { key: 'Escape' });
  expect(more).toHaveFocus();
});

it('closes the filter dialog with Escape', () => {
  const onCancel = vi.fn();
  render(<SummaryFilterForm variants={[]} lists={[]} onSave={() => {}} onCancel={onCancel} />);
  expect(screen.getByRole('dialog', { name: 'New filter' })).toBeInTheDocument();
  fireEvent.keyDown(window, { key: 'Escape' });
  expect(onCancel).toHaveBeenCalled();
});
