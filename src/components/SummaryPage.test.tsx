// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import SummaryPage from './SummaryPage';
import type { Variant } from '../types/variant';

afterEach(() => cleanup());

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
          onShowMissing={onShowMissing}
        />
      </MemoryRouter>
    );
    const bundle = screen.getByText('Bundle').closest('a')!;
    expect(bundle).toHaveTextContent('1/2');
    expect(bundle).toHaveTextContent('50%');
    fireEvent.click(bundle);
    expect(onShowMissing).toHaveBeenCalledWith({ sourceFilter: 'Bundle' });
  });
});
