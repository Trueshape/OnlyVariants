import { beforeEach, describe, expect, it, vi } from 'vitest';
import { importLists } from './listBackup';

describe('importLists', () => {
  beforeEach(() => localStorage.clear());

  it.each([null, [], 'x'])('rejects data = %j without touching the saved lists', async (data) => {
    localStorage.setItem('marvelSnapWishlist', '["a"]');
    const file = new File([JSON.stringify({ app: 'OnlyVariants', data })], 'b.json');
    await expect(importLists(file)).rejects.toThrow('backup');
    expect(localStorage.getItem('marvelSnapWishlist')).toBe('["a"]');
  });

  it('restores the saved lists when writing the backup fails', async () => {
    localStorage.setItem('marvelSnapWishlist', '["a"]');
    const setItem = vi.spyOn(localStorage, 'setItem').mockImplementationOnce(() => {
      throw new Error('QuotaExceededError');
    });
    const data = { marvelSnapWishlist: '["b"]', marvelSnapFavorites: '["c"]' };
    const file = new File([JSON.stringify({ app: 'OnlyVariants', data })], 'b.json');
    await expect(importLists(file)).rejects.toThrow('Quota');
    setItem.mockRestore();
    expect(localStorage.getItem('marvelSnapWishlist')).toBe('["a"]');
    expect(localStorage.getItem('marvelSnapFavorites')).toBeNull();
  });
});
