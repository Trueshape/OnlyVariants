import { beforeEach, describe, expect, it, vi } from 'vitest';
import { isSyncKey, mergeValue, sync } from './sync';

const list = (...ids: string[]) => JSON.stringify(ids);

describe('mergeValue', () => {
  it('joins lists on the first sync', () => {
    expect(mergeValue(undefined, list('a'), list('b'))).toBe(list('b', 'a'));
  });

  it('keeps additions and removals from both sides', () => {
    expect(mergeValue(list('a', 'b'), list('a', 'b', 'c'), list('b', 'd'))).toBe(list('b', 'd', 'c'));
  });

  it('gives other values to the side that changed', () => {
    expect(mergeValue('1', '2', '1')).toBe('2');
    expect(mergeValue('1', '1', '2')).toBe('2');
  });

  it('leaves the view of this device alone', () => {
    expect(isSyncKey('marvelSnapListView')).toBe(false);
    expect(isSyncKey('marvelSnapCardColumns')).toBe(true);
    expect(isSyncKey('marvelSnapStatusStyles')).toBe(true);
    expect(isSyncKey('marvelSnapSyncPassword')).toBe(false);
    expect(isSyncKey('marvelSnapList:x')).toBe(true);
    expect(isSyncKey('marvelSnapOwned')).toBe(true);
  });
});

describe('sync', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.unstubAllGlobals();
    vi.stubGlobal('window', { location: { hostname: 'localhost' } });
  });

  it('never wipes local lists when the database is empty', async () => {
    localStorage.setItem('marvelSnapSyncBase', JSON.stringify({ marvelSnapWishlist: list('a') }));
    localStorage.setItem('marvelSnapWishlist', list('a'));
    const fetch = vi.fn(async (_url: string, init?: RequestInit) =>
      new Response(JSON.stringify(init?.method === 'PUT' ? {} : { data: {} }))
    );
    vi.stubGlobal('fetch', fetch);
    expect(await sync()).toBe(false);
    expect(localStorage.getItem('marvelSnapWishlist')).toBe(list('a'));
    expect(JSON.parse(String(fetch.mock.calls[1][1]!.body)).data.marvelSnapWishlist).toBe(list('a'));
  });

  describe('with a change on both sides', () => {
    const wishlist = 'marvelSnapWishlist';
    const details = 'marvelSnapHideCardDetails';
    let online: Record<string, string>;
    // What happens while the upload is on its way.
    let duringUpload: () => Response | void;

    beforeEach(() => {
      online = { [wishlist]: list('a', 'b'), [details]: '0' };
      duringUpload = () => {};
      localStorage.setItem('marvelSnapSyncBase', JSON.stringify({ [wishlist]: list('a'), [details]: '0' }));
      localStorage.setItem(wishlist, list('a'));
      localStorage.setItem(details, '1');
      vi.stubGlobal('fetch', async (_url: string, init?: RequestInit) => {
        if (init?.method !== 'PUT') return new Response(JSON.stringify({ data: online }));
        const failed = duringUpload();
        if (failed) return failed;
        online = { ...online, ...JSON.parse(String(init.body)).data };
        return new Response('{}');
      });
    });

    it('asks for a reload once a failed upload goes through', async () => {
      duringUpload = () => new Response('', { status: 502 });
      await expect(sync()).rejects.toThrow();
      expect(localStorage.getItem(wishlist)).toBe(list('a'));
      duringUpload = () => {};
      expect(await sync()).toBe(true);
      expect(localStorage.getItem(wishlist)).toBe(list('a', 'b'));
    });

    it('keeps a card added during the upload', async () => {
      duringUpload = () => localStorage.setItem(wishlist, list('a', 'c'));
      expect(await sync()).toBe(true);
      expect(localStorage.getItem(wishlist)).toBe(list('a', 'b', 'c'));
      duringUpload = () => {};
      await sync();
      expect(online[wishlist]).toBe(list('a', 'b', 'c'));
    });
  });
});
