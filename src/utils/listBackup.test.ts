import { beforeEach, describe, expect, it } from 'vitest';
import { importLists } from './listBackup';

describe('importLists', () => {
  beforeEach(() => localStorage.clear());

  it.each([null, [], 'x'])('rejects data = %j without touching the saved lists', async (data) => {
    localStorage.setItem('marvelSnapWishlist', '["a"]');
    const file = new File([JSON.stringify({ app: 'OnlyVariants', data })], 'b.json');
    await expect(importLists(file)).rejects.toThrow('backup');
    expect(localStorage.getItem('marvelSnapWishlist')).toBe('["a"]');
  });
});
