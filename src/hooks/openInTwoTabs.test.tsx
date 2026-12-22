// @vitest-environment jsdom
import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { readIds, useListStore } from './useListStore';
import { useTabs } from './useTabs';

const KEY = 'marvelSnapWishlist';

// A browser tells the other tabs about a write; here the test does it.
const tellOtherTabs = (key: string) => act(() => void window.dispatchEvent(new StorageEvent('storage', { key })));

describe('the app open in two browser tabs', () => {
  beforeEach(() => localStorage.clear());

  it('keeps the cards added in both', () => {
    localStorage.setItem(KEY, '["a"]');
    const one = renderHook(() => useListStore([KEY]));
    const two = renderHook(() => useListStore([KEY]));
    act(() => one.result.current.list(KEY).add('b'));
    act(() => two.result.current.list(KEY).add('c'));
    expect(readIds(KEY)).toEqual(['a', 'b', 'c']);
  });

  it('shows a card added in the other one', () => {
    const { result } = renderHook(() => useListStore([KEY]));
    localStorage.setItem(KEY, '["a"]');
    tellOtherTabs(KEY);
    expect(result.current.list(KEY).ids).toEqual(['a']);
  });

  it('keeps the lists created in both', () => {
    const one = renderHook(() => useTabs());
    const two = renderHook(() => useTabs());
    act(() => void one.result.current.addList('Mine'));
    act(() => two.result.current.rename('custom', 'Cover'));
    tellOtherTabs('marvelSnapTabs');
    const names = one.result.current.tabs.map((t) => t.name);
    expect(names).toContain('Mine');
    expect(names).toContain('Cover');
  });

  it('keeps working in memory when the browser refuses to save', () => {
    const { result } = renderHook(() => useListStore([KEY]));
    const setItem = localStorage.setItem;
    localStorage.setItem = () => {
      throw new Error('quota');
    };
    act(() => result.current.list(KEY).add('a'));
    act(() => result.current.list(KEY).add('b'));
    localStorage.setItem = setItem;
    expect(result.current.list(KEY).ids).toEqual(['a', 'b']);
  });
});
