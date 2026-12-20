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
function baseProps() {
  return {
    searchQuery: '',
    onSearchQueryChange: vi.fn(),
    characterFilter: [] as string[],
    onCharacterFilterChange: vi.fn(),
    characterOptions: ['Iron Man', 'Spider-Man'],
    characterCounts: new Map([['Iron Man', { owned: 2, total: 5 }]]),
    artistFilter: [] as string[],
    onArtistFilterChange: vi.fn(),
    artistOptions: ['Dan Hipp'],
    artistCounts: new Map([['Dan Hipp', { owned: 1, total: 4 }]]),
    themeFilter: [] as string[],
    onThemeFilterChange: vi.fn(),
    themeOptions: ['Cyber'],
    sourceFilter: [] as string[],
    onSourceFilterChange: vi.fn(),
    sourceOptions: ['General Pool', VAULT_SOURCE_LABEL],
    rarityFilter: [] as string[],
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

  it('shows owned and total variants next to characters and artists, and adds choices', () => {
    const props = baseProps();
    props.characterFilter = ['Iron Man'];
    render(<VariantsFilterBar {...props} />);
    const rows = () => [...document.querySelectorAll('.multi-select-list label')].map((l) => l.textContent);
    fireEvent.click(screen.getByRole('button', { name: 'Character' }));
    expect(rows()).toEqual(['Iron Man2/5', 'Spider-Man0/0']);
    fireEvent.click(screen.getByLabelText(/Spider-Man/));
    expect(props.onCharacterFilterChange).toHaveBeenCalledWith(['Iron Man', 'Spider-Man']);
    fireEvent.click(screen.getByRole('button', { name: 'Character' }));
    fireEvent.click(screen.getByRole('button', { name: 'Artist' }));
    expect(rows()).toEqual(['Dan Hipp1/4']);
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

    rerender(<VariantsFilterBar {...props} sourceFilter={[VAULT_SOURCE_LABEL]} />);
    expect(screen.getByText('Filter by Vault quality')).toBeInTheDocument();
    for (const tier of VAULT_QUALITIES) {
      expect(screen.getByRole('button', { name: tier })).toBeInTheDocument();
    }
  });

  it('adds sources and clears the Vault quality when the Vault is unchecked', () => {
    const props = baseProps();
    props.sourceFilter = [VAULT_SOURCE_LABEL];
    render(<VariantsFilterBar {...props} />);
    fireEvent.click(screen.getByRole('button', { name: 'Source' }));
    fireEvent.click(screen.getByLabelText('General Pool'));
    expect(props.onSourceFilterChange).toHaveBeenCalledWith([VAULT_SOURCE_LABEL, 'General Pool']);
    expect(props.onVaultQualityFilterChange).not.toHaveBeenCalled();
    fireEvent.click(screen.getByLabelText(VAULT_SOURCE_LABEL));
    expect(props.onSourceFilterChange).toHaveBeenLastCalledWith([]);
    expect(props.onVaultQualityFilterChange).toHaveBeenCalledWith('all');
  });
});
