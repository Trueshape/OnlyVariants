// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { afterEach, beforeEach, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import CardStyleSettings from './CardStyleSettings';
import { CardConfigProvider } from '../contexts/CardConfigContext';
import { useCardFrame } from '../hooks/useCardFrame';
import { useStatusStyles } from '../hooks/useStatusStyles';
import type { TabDef } from '../hooks/useTabs';
import type { Variant } from '../types/variant';

beforeEach(() => localStorage.clear());
afterEach(() => cleanup());

const wishlist: TabDef = { id: 'wishlist', name: 'Wishlist', kind: 'wishlist', listKey: 'w' };
const base = { variantName: 'Cyber', addedDate: '2024-01-01' };
const variants: Variant[] = [
  { ...base, id: 'out', cardName: 'Iron Man', releaseStatus: 'released' },
  { ...base, id: 'soon', cardName: 'Thor', releaseStatus: 'unreleased', releaseDate: '2999-01-05T12:00:00Z' },
];

function Harness() {
  const [cardFrame, setCardFrame] = useCardFrame();
  const statusStyles = useStatusStyles();
  return (
    <CardConfigProvider
      value={{
        listTabs: [wishlist],
        listStore: {
          list: () => ({ has: () => false, add: () => {}, remove: () => {}, size: 0, ids: [] }),
          destroy: () => {},
        },
        statusStyles,
        badgeColors: { get: () => '#dfe2e8', isCustomized: () => false, set: () => {}, reset: () => {} },
      }}
    >
      <CardStyleSettings
        allVariants={variants}
        allTabs={[wishlist]}
        listTabs={[wishlist]}
        statusStyles={statusStyles}
        cardFrame={cardFrame}
        onCardFrameChange={setCardFrame}
      />
    </CardConfigProvider>
  );
}

it('previews the status whose row is being edited, live', () => {
  const { container } = render(<Harness />);
  const indicator = () => container.querySelector('.css-live-preview .card-hero-ribbon')?.textContent;

  fireEvent.change(screen.getByLabelText('Unreleased indicator style'), { target: { value: 'ribbon' } });
  expect(indicator()).toBe('Jan 5, 2999');

  fireEvent.change(screen.getByLabelText('Wishlist indicator style'), { target: { value: 'ribbon' } });
  expect(indicator()).toBe('Wishlist');
  expect(screen.getByLabelText('Live preview')).toHaveValue('wishlist');
});

it('remembers the ribbon size, defaulting to 100% for settings saved without one', () => {
  localStorage.setItem('marvelSnapCardFrame', '{"background":true,"border":false}');
  render(<Harness />);
  expect(screen.getByLabelText(/Ribbon size/)).toHaveValue('1');

  fireEvent.change(screen.getByLabelText(/Ribbon size/), { target: { value: '1.5' } });
  cleanup();
  render(<Harness />);
  expect(screen.getByLabelText(/Ribbon size/)).toHaveValue('1.5');
  expect(screen.getByLabelText('Card background')).toBeChecked();
});

it('allows changing the bar width only while the card background is off', () => {
  render(<Harness />);
  const barWidth = () => screen.getByLabelText(/Bar width/);
  fireEvent.change(barWidth(), { target: { value: '0.8' } });
  expect(barWidth()).toHaveValue('0.8');

  fireEvent.click(screen.getByLabelText('Card background'));
  expect(barWidth()).toBeDisabled();
  expect(barWidth()).toHaveValue('1');

  fireEvent.click(screen.getByLabelText('Card background'));
  expect(barWidth()).toHaveValue('0.8');
});
