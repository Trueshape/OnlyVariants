import { useSyncExternalStore } from 'react';
import CardLightbox from './CardLightbox';
import { closeLightbox, getLightboxState, navigateLightbox, subscribeLightbox } from './lightboxStore';

export default function LightboxHost() {
  const lightbox = useSyncExternalStore(subscribeLightbox, getLightboxState);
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
