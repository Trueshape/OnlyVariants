// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest';
import { act, renderHook } from '@testing-library/react';
import { useListView } from './useListView';

describe('useListView', () => {
  // Each test starts from a clean slate - the hook persists to
  // localStorage and reads it back on mount, so a prior test's state
  // would otherwise leak into the next one.
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
  });

  it('keeps the chosen Owned sort after the list is remounted (page change)', () => {
    const first = renderHook(() => useListView('owned'));
    act(() => first.result.current.setSortBy('name-asc'));
    first.unmount();
    expect(renderHook(() => useListView('owned')).result.current.sortBy).toBe('name-asc');
  });

  it('remembers the acquisition sort across a remount on another tab', () => {
    const first = renderHook(({ tabId }) => useListView(tabId), { initialProps: { tabId: 'owned' } });
    first.rerender({ tabId: 'all' });
    first.unmount();
    expect(renderHook(() => useListView('owned')).result.current.sortBy).toBe('date-added');
  });

  it('defaults the Owned tab to acquisition-date sort the first time it opens each session', () => {
    const { result } = renderHook(({ tabId }) => useListView(tabId), {
      initialProps: { tabId: 'owned' },
    });
    expect(result.current.sortBy).toBe('date-added');
  });

  it('still defaults to acquisition-date the first time Owned is reached via a tab switch', () => {
    const { result, rerender } = renderHook(({ tabId }) => useListView(tabId), {
      initialProps: { tabId: 'wishlist' },
    });
    expect(result.current.sortBy).toBe('name-asc');

    rerender({ tabId: 'owned' });
    expect(result.current.sortBy).toBe('date-added');
  });

  it('does not re-force acquisition-date on a second visit to Owned after the user changed it', () => {
    const { result, rerender } = renderHook(({ tabId }) => useListView(tabId), {
      initialProps: { tabId: 'owned' },
    });
    expect(result.current.sortBy).toBe('date-added');

    act(() => result.current.setSortBy('rarity'));
    rerender({ tabId: 'all' });
    rerender({ tabId: 'owned' });
    expect(result.current.sortBy).toBe('rarity');
  });

  it('keeps an acquisition-date sort while on the Owned tab', () => {
    const { result } = renderHook(({ tabId }) => useListView(tabId), {
      initialProps: { tabId: 'owned' },
    });
    act(() => result.current.setSortBy('date-added'));
    expect(result.current.sortBy).toBe('date-added');
  });

  it('resets an acquisition-date sort to name-asc when leaving the Owned tab', () => {
    const { result, rerender } = renderHook(({ tabId }) => useListView(tabId), {
      initialProps: { tabId: 'owned' },
    });
    act(() => result.current.setSortBy('date-added-oldest'));
    expect(result.current.sortBy).toBe('date-added-oldest');

    rerender({ tabId: 'all' });
    expect(result.current.sortBy).toBe('name-asc');
  });

  it('leaves an ordinary sort untouched when switching tabs', () => {
    const { result, rerender } = renderHook(({ tabId }) => useListView(tabId), {
      initialProps: { tabId: 'owned' },
    });
    act(() => result.current.setSortBy('rarity'));
    rerender({ tabId: 'all' });
    expect(result.current.sortBy).toBe('rarity');
  });

  it('ignores the release choice on the tabs that have no buttons for it', () => {
    const { result, rerender } = renderHook(({ tabId }) => useListView(tabId), {
      initialProps: { tabId: 'all' },
    });
    act(() => result.current.setReleaseFilter('unreleased'));
    rerender({ tabId: 'owned' });
    expect(result.current.releaseFilter).toBe('all');
    expect(result.current.showReleaseFilter).toBe(false);
    rerender({ tabId: 'all' });
    expect(result.current.releaseFilter).toBe('unreleased');
  });
});
