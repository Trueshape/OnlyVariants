// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderHook, waitFor } from '@testing-library/react';
import { useVariantsData } from './useVariantsData';
import { snapCompleteService } from '../services/snapCompleteService';
import type { Variant } from '../types/variant';

const variant = (over: Partial<Variant>): Variant => ({
  id: 'x',
  cardName: 'Card',
  variantName: 'Variant',
  releaseStatus: 'released',
  addedDate: '2026-01-01',
  ...over,
});

afterEach(() => {
  vi.restoreAllMocks();
  localStorage.clear();
});

describe('useVariantsData', () => {
  it('finishes loading when owned data is missing and its cache is corrupted', async () => {
    vi.spyOn(snapCompleteService, 'getAllVariants').mockResolvedValue([variant({ id: 'a' })]);
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response('', { status: 404 }));
    localStorage.setItem('marvelSnapOwned', '{not json');

    const { result } = renderHook(() => useVariantsData());

    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.loadError).toBe(false);
    expect(result.current.allVariants).toHaveLength(1);
    expect(result.current.ownedIds.size).toBe(0);
  });

  it('treats a release more than 365 days away as an unknown date', async () => {
    const inDays = (n: number) => new Date(Date.now() + n * 24 * 60 * 60 * 1000).toISOString();
    const near = inDays(364);
    vi.spyOn(snapCompleteService, 'getAllVariants').mockResolvedValue([
      variant({ id: 'near', releaseStatus: 'unreleased', releaseDate: near }),
      variant({ id: 'far', releaseStatus: 'unreleased', releaseDate: inDays(366) }),
    ]);
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response('', { status: 404 }));

    const { result } = renderHook(() => useVariantsData());

    await waitFor(() => expect(result.current.loading).toBe(false));
    const [first, second] = result.current.allVariants;
    expect(first).toMatchObject({ releaseStatus: 'unreleased', releaseDate: near });
    expect(second.releaseStatus).toBe('unknown');
    expect(second.releaseDate).toBeUndefined();
  });

  it('marks variants whose release date has passed as released', async () => {
    vi.spyOn(snapCompleteService, 'getAllVariants').mockResolvedValue([
      variant({ id: 'past', releaseStatus: 'unreleased', releaseDate: '2020-01-01T00:00:00Z' }),
      variant({ id: 'future', releaseStatus: 'unreleased', releaseDate: new Date(Date.now() + 86_400_000).toISOString() }),
    ]);
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response('', { status: 404 }));

    const { result } = renderHook(() => useVariantsData());

    await waitFor(() => expect(result.current.loading).toBe(false));
    const status = Object.fromEntries(result.current.allVariants.map((v) => [v.id, v.releaseStatus]));
    expect(status).toEqual({ past: 'released', future: 'unreleased' });
  });
});
