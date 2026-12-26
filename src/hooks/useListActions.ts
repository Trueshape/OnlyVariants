import { Bookmark, Heart, Star, ThumbsDown } from 'lucide-react';
import type { Variant } from '../types/variant';
import type { TabDef } from './useTabs';
import { useCardConfig } from './useCardConfig';
import { offerUndo } from '../components/undoStore';
import { logEvent } from '../utils/log';

export const LIST_ICONS = {
  wishlist: Heart,
  favorites: Star,
  list: Bookmark,
  disliked: ThumbsDown,
} as const;

const iconFor = (tab: TabDef): keyof typeof LIST_ICONS =>
  tab.kind === 'wishlist' ? 'wishlist' : tab.role === 'favorites' ? 'favorites' : tab.role === 'disliked' ? 'disliked' : 'list';

/** What can be done with a card in each list, for its menu and the Latest page. */
export function useListActions(variant: Variant, isOwned: boolean) {
  const { listTabs, listStore } = useCardConfig();
  const id = variant.id;
  return listTabs
    .filter((tab) => !!tab.listKey)
    .map((tab) => {
      const list = listStore.list(tab.listKey as string);
      const checked = list.has(id);
      return {
        key: tab.id,
        label: tab.name,
        icon: iconFor(tab),
        checked,
        // Owned cards can't be wishlisted - but if one already is (added
        // before being obtained), still allow removing it.
        disabled: tab.kind === 'wishlist' && isOwned && !checked,
        onSelect: () => {
          logEvent(`${variant.cardName} ${checked ? 'removed from' : 'added to'} ${tab.name}`);
          if (!checked) return list.add(id);
          list.remove(id);
          offerUndo({ message: `${variant.cardName} removed from ${tab.name}`, run: () => list.add(id) });
        },
      };
    });
}
