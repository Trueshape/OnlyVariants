import { useEffect, useSyncExternalStore } from 'react';
import CardLightbox from './CardLightbox';
import { closeLightbox, getLightboxState, navigateLightbox, subscribeLightbox } from './lightboxStore';

export default function LightboxHost() {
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
    />
  );
}
