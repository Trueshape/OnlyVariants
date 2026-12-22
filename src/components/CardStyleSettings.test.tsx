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
  expect(indicator()).toMatch(/^In \d+ days$/);

  fireEvent.change(screen.getByLabelText('Wishlist indicator style'), { target: { value: 'ribbon' } });
  expect(indicator()).toBe('Wishlist');
  expect(screen.getByLabelText('Live preview')).toHaveValue('wishlist');
});

it('remembers the ribbon size, defaulting to 150% for settings saved without one', () => {
  localStorage.setItem('marvelSnapCardFrame', '{"background":true,"border":false}');
  render(<Harness />);
  expect(screen.getByLabelText(/Ribbon size/)).toHaveValue('1.5');

  fireEvent.change(screen.getByLabelText(/Ribbon size/), { target: { value: '1.2' } });
  cleanup();
  render(<Harness />);
  expect(screen.getByLabelText(/Ribbon size/)).toHaveValue('1.2');
  expect(screen.getByLabelText('Card background')).toBeChecked();
});

it('allows changing the bar width only while the card background is off', () => {
  render(<Harness />);
  const barWidth = () => screen.getByLabelText(/Bar width/);
  // The background starts on, which keeps the bar as wide as the card.
  expect(barWidth()).toBeDisabled();
  fireEvent.click(screen.getByLabelText('Card background'));
  fireEvent.change(barWidth(), { target: { value: '0.8' } });
  expect(barWidth()).toHaveValue('0.8');

  fireEvent.click(screen.getByLabelText('Card background'));
  expect(barWidth()).toBeDisabled();
  expect(barWidth()).toHaveValue('1');

  fireEvent.click(screen.getByLabelText('Card background'));
  expect(barWidth()).toHaveValue('0.8');
});

it('closes "Show on" with Escape or a click outside, not when a press started inside', () => {
  const { container } = render(<Harness />);
  const details = container.querySelector('details')!;
  const open = () => {
    details.open = true;
    fireEvent(details, new Event('toggle'));
  };
  open();
  fireEvent.keyDown(window, { key: 'Escape' });
  expect(details.open).toBe(false);

  open();
  fireEvent.pointerDown(details);
  fireEvent.pointerUp(document.body);
  expect(details.open).toBe(true);
  fireEvent.pointerDown(document.body);
  fireEvent.pointerUp(document.body);
  expect(details.open).toBe(false);
});
