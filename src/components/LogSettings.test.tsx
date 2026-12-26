// @vitest-environment jsdom
import { act, fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, expect, it } from 'vitest';
import { getLog, logError, logEvent } from '../utils/log';
import LogSettings from './LogSettings';

beforeEach(() => localStorage.clear());

it('shows events and errors as they happen, and clears them', () => {
  render(<LogSettings />);
  act(() => {
    logEvent('Lists exported');
    logError('Sync', new Error('no network'));
  });
  expect(screen.getByRole('log').textContent).toMatch(/^\d{4}-\d\d-\d\d [\d:]{8} {2}Lists exported\n.* {2}ERROR Sync: no network\n$/);
  fireEvent.click(screen.getByRole('button', { name: 'Clear' }));
  expect(getLog()).toBe('');
});

it('drops the oldest lines when it gets long', () => {
  for (let i = 0; i < 12; i++) logEvent(`${i} ${'x'.repeat(10_000)}`);
  expect(getLog().length).toBeLessThan(100_000);
  expect(getLog()).toContain('  11 x');
});
