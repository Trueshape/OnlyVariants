// @vitest-environment jsdom
import { expect, it } from 'vitest';
import { act, render } from '@testing-library/react';
import LightboxHost from './LightboxHost';
import { getLightboxState, openLightbox } from './lightboxStore';

it('closes the enlarged card when its page is left', () => {
  const { unmount } = render(<LightboxHost />);
  act(() => openLightbox([{ id: 'v', cardName: 'Thor', variantName: 'Pixel', releaseStatus: 'released', addedDate: '' }], 0));
  expect(getLightboxState()).not.toBeNull();
  unmount();
  expect(getLightboxState()).toBeNull();
});
