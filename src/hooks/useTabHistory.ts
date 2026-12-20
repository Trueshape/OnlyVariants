import { useCallback, useEffect } from 'react';

/**
 * Puts each tab change in the browser history, so Back returns to the previous
 * tab. Returns the setter to use instead of `setTabId`.
 */
export function useTabHistory(tabId: string, setTabId: (id: string) => void) {
  useEffect(() => {
    const onPop = (e: PopStateEvent) => {
      if (typeof e.state?.tab === 'string') setTabId(e.state.tab);
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, [setTabId]);

  return useCallback(
    (next: string) => {
      if (next !== tabId) {
        window.history.replaceState({ ...window.history.state, tab: tabId }, '');
        window.history.pushState({ ...window.history.state, tab: next }, '');
      }
      setTabId(next);
    },
    [tabId, setTabId]
  );
}
