// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import SummaryPage from './SummaryPage';
import type { Variant } from '../types/variant';

afterEach(() => {
  cleanup();
  localStorage.clear();
});

const card = (id: string, over: Partial<Variant> = {}): Variant => ({
  id,
  cardName: 'Card',
  variantName: 'Variant',
  releaseStatus: 'released',
  addedDate: '2026-01-01',
  rarity: 'Rare',
  source: 'Bundle',
  ...over,
});

describe('SummaryPage', () => {
  it('counts owned released cards per group and reports the clicked group', () => {
    const onShowMissing = vi.fn();
    render(
      <MemoryRouter>
        <SummaryPage
          allVariants={[card('a'), card('b'), card('c', { releaseStatus: 'unreleased' })]}
          ownedIds={new Set(['a'])}
          lists={[]}
          onShowMissing={onShowMissing}
        />
      </MemoryRouter>
    );
    const bundle = screen.getByText('Bundle').closest('a')!;
    expect(bundle).toHaveTextContent('1/2');
    expect(bundle).toHaveTextContent('50%');
    fireEvent.click(bundle);
    expect(onShowMissing).toHaveBeenCalledWith({ sourceFilter: 'Bundle' });
    expect(screen.queryByText('All variants')).not.toBeInTheDocument();
  });

  it('saves a named filter combining several filters, then renames it', () => {
    const onShowMissing = vi.fn();
    render(
      <MemoryRouter>
        <SummaryPage
          allVariants={[card('a'), card('b', { rarity: 'Ultimate' }), card('c', { source: 'Promo' })]}
          ownedIds={new Set(['a'])}
          lists={[]}
          onShowMissing={onShowMissing}
        />
      </MemoryRouter>
    );
    fireEvent.click(screen.getByRole('button', { name: '+ New filter' }));
    fireEvent.change(screen.getByLabelText('Name'), { target: { value: 'My bundles' } });
    fireEvent.change(screen.getByLabelText('Source'), { target: { value: 'Bundle' } });
    fireEvent.change(screen.getByLabelText('Rarity'), { target: { value: 'Rare' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));

    const mine = screen.getByText('My bundles').closest('a')!;
    expect(mine).toHaveTextContent('1/1');
    fireEvent.click(mine);
    expect(onShowMissing).toHaveBeenCalledWith({
      customFilter: { name: 'My bundles', filters: { sourceFilter: ['Bundle'], rarityFilter: ['Rare'] } },
    });

    fireEvent.click(screen.getByRole('button', { name: 'Edit My bundles' }));
    fireEvent.change(screen.getByLabelText('Name'), { target: { value: 'Rare bundles' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    expect(screen.getByText('Rare bundles')).toBeInTheDocument();
    expect(localStorage.getItem('marvelSnapSummaryFilters')).toContain('Rare bundles');
  });

  it('matches any of two values, filters by a list and reorders by dragging', () => {
    localStorage.setItem(
      'marvelSnapSummaryFilters',
      JSON.stringify([
        { id: '1', name: 'Two sources', filters: { sourceFilter: ['Bundle', 'Promo'] } },
        { id: '2', name: 'In my list', filters: { listFilter: ['mine'] } },
      ])
    );
    render(
      <MemoryRouter>
        <SummaryPage
          allVariants={[card('a'), card('b', { source: 'Promo' }), card('c', { source: 'Album' })]}
          ownedIds={new Set(['a'])}
          lists={[{ key: 'mine', name: 'Bronze Age', ids: ['a', 'c'] }]}
          onShowMissing={vi.fn()}
        />
      </MemoryRouter>
    );
    const bar = (name: string) => screen.getByText(name).closest('.summary-custom')!;
    expect(bar('Two sources')).toHaveTextContent('1/2');
    expect(bar('In my list')).toHaveTextContent('1/2');

    fireEvent.dragStart(bar('In my list'));
    fireEvent.drop(bar('Two sources'));
    const saved = JSON.parse(localStorage.getItem('marvelSnapSummaryFilters')!);
    expect(saved.map((f: { id: string }) => f.id)).toEqual(['2', '1']);
  });
});
