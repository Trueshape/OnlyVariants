import { useEffect, useSyncExternalStore } from 'react';
import type { Facet } from '../utils/listFilters';
import CardLightbox from './CardLightbox';
import { closeLightbox, getLightboxState, navigateLightbox, subscribeLightbox } from './lightboxStore';

export default function LightboxHost({ onFilter }: { onFilter: (facet: Facet, value: string) => void }) {
  const lightbox = useSyncExternalStore(subscribeLightbox, getLightboxState);
  // Leaving the page closes it, or it would still be open on coming back.
  useEffect(() => closeLightbox, []);
  if (!lightbox) return null;
  return (
    <CardLightbox
      variants={lightbox.variants}
      index={lightbox.index}
      onNavigate={navigateLightbox}
      onClose={closeLightbox}
      onFilter={onFilter}
    />
  );
}
