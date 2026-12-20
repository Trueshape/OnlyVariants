// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen, fireEvent } from '@testing-library/react';
import VariantsFilterBar from './VariantsFilterBar';
import { VAULT_SOURCE_LABEL } from '../utils/vaultFilter';
import { DEFAULT_BADGE_COLORS, VAULT_QUALITIES } from '../hooks/useBadgeColors';
import type { CardColumns } from '../hooks/useCardColumns';

afterEach(() => cleanup());

const cardColumns = {} as CardColumns;

// Labels aren't wired to their <select> via htmlFor/id (purely visual
// layout), so look the field up by its label text instead of by role.
function selectFor(labelText: string): HTMLSelectElement {
  const label = screen.getByText(labelText);
  const select = label.closest('.filter-field')?.querySelector('select');
  if (!select) throw new Error(`no <select> found for label "${labelText}"`);
  return select;
}

function baseProps() {
  return {
    searchQuery: '',
    onSearchQueryChange: vi.fn(),
    characterFilter: 'all',
    onCharacterFilterChange: vi.fn(),
    characterOptions: ['Iron Man', 'Spider-Man'],
    characterCounts: new Map([['Iron Man', { owned: 2, total: 5 }]]),
    artistFilter: 'all',
    onArtistFilterChange: vi.fn(),
    artistOptions: ['Dan Hipp'],
    themeFilter: 'all',
    onThemeFilterChange: vi.fn(),
    themeOptions: ['Cyber'],
    sourceFilter: 'all',
    onSourceFilterChange: vi.fn(),
    sourceOptions: ['General Pool', VAULT_SOURCE_LABEL],
    rarityFilter: 'all',
    onRarityFilterChange: vi.fn(),
    vaultQualityFilter: 'all',
    onVaultQualityFilterChange: vi.fn(),
    sortBy: 'name-asc' as const,
    onSortByChange: vi.fn(),
    isOwnedTab: false,
    hasActiveFilters: false,
    onClearFilters: vi.fn(),
    filteredCount: 12,
    filteredOwnership: { owned: 1, released: 3 },
    activeTabTotal: 20,
    cardColumns,
    badgeColors: {
      get: (key: keyof typeof DEFAULT_BADGE_COLORS) => DEFAULT_BADGE_COLORS[key],
      isCustomized: () => false,
      set: () => {},
      reset: () => {},
    },
  };
}

describe('VariantsFilterBar', () => {
  it('shows what share of the filtered cards is owned, only when some are out', () => {
    const { container, rerender } = render(<VariantsFilterBar {...baseProps()} />);
    expect(container.querySelector('.results-count')).toHaveTextContent('Owned: 1 of 3 (33%)');
    rerender(<VariantsFilterBar {...baseProps()} filteredOwnership={{ owned: 0, released: 0 }} />);
    expect(container.querySelector('.results-count')).not.toHaveTextContent('Owned');
  });

  it('shows owned and total variants next to each character', () => {
    render(<VariantsFilterBar {...baseProps()} />);
    const input = screen.getByLabelText('All characters') as HTMLInputElement;
    const labels = [...document.getElementById(input.getAttribute('list')!)!.children].map(
      (o) => `${o.getAttribute('value')} ${o.getAttribute('label')}`
    );
    expect(labels).toEqual(['Iron Man 2/5', 'Spider-Man 0/0']);
  });

  it('shows the filtered/total counts and no clear button when nothing is active', () => {
    const { container } = render(<VariantsFilterBar {...baseProps()} />);
    const counts = container.querySelector('.results-count');
    expect(counts?.textContent?.replace(/\s+/g, ' ').trim()).toBe('Showing: 12 of 20 · Owned: 1 of 3 (33%)');
    expect(screen.queryByTitle('Clear all filters')).not.toBeInTheDocument();
  });

  it('shows a clear-filters button when a filter is active, and wires it up', () => {
    const props = baseProps();
    props.hasActiveFilters = true;
    render(<VariantsFilterBar {...props} />);
    fireEvent.click(screen.getByTitle('Clear all filters'));
    expect(props.onClearFilters).toHaveBeenCalledTimes(1);
  });

  it('reports search input changes to the parent', () => {
    const props = baseProps();
    render(<VariantsFilterBar {...props} />);
    fireEvent.change(screen.getByPlaceholderText(/Spider-Man/), { target: { value: 'venom' } });
    expect(props.onSearchQueryChange).toHaveBeenCalledWith('venom');
  });

  it('only shows the Vault quality chip row while the Vault source is selected', () => {
    const props = baseProps();
    const { rerender } = render(<VariantsFilterBar {...props} />);
    expect(screen.queryByText('Filter by Vault quality')).not.toBeInTheDocument();

    rerender(<VariantsFilterBar {...props} sourceFilter={VAULT_SOURCE_LABEL} />);
    expect(screen.getByText('Filter by Vault quality')).toBeInTheDocument();
    for (const tier of VAULT_QUALITIES) {
      expect(screen.getByRole('button', { name: tier })).toBeInTheDocument();
    }
  });

  it('clears the Vault quality filter when switching away from the Vault source', () => {
    const props = baseProps();
    props.sourceFilter = VAULT_SOURCE_LABEL;
    render(<VariantsFilterBar {...props} />);
    fireEvent.change(selectFor('Source'), { target: { value: 'General Pool' } });
    expect(props.onSourceFilterChange).toHaveBeenCalledWith('General Pool');
    expect(props.onVaultQualityFilterChange).toHaveBeenCalledWith('all');
  });
});
