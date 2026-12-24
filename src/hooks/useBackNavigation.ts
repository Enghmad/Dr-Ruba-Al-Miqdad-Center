import { useEffect, useRef, useState, useCallback } from 'react';

interface UseBackNavigationOptions {
  hasOpenOverlay: boolean;
  closeTopOverlay: () => void;
  onConfirmExit: () => void;
}

export function useBackNavigation({
  hasOpenOverlay,
  closeTopOverlay,
  onConfirmExit,
}: UseBackNavigationOptions) {
  const [showExitConfirm, setShowExitConfirm] = useState(false);

  const hasOpenOverlayRef = useRef(hasOpenOverlay);
  const closeTopOverlayRef = useRef(closeTopOverlay);
  const onConfirmExitRef = useRef(onConfirmExit);
  const ignoreNextPopRef = useRef(false);

  hasOpenOverlayRef.current = hasOpenOverlay;
  closeTopOverlayRef.current = closeTopOverlay;
  onConfirmExitRef.current = onConfirmExit;

  useEffect(() => {
    try {
      if (!window.history.state?.mcGuard) {
        window.history.replaceState({ mcGuard: 'base' }, '');
        window.history.pushState({ mcGuard: 'active' }, '');
      }
    } catch {
      // ignore
    }

    const handlePopState = () => {
      if (ignoreNextPopRef.current) {
        ignoreNextPopRef.current = false;
        return;
      }

      if (hasOpenOverlayRef.current) {
        closeTopOverlayRef.current();
        try {
          window.history.pushState({ mcGuard: 'active' }, '');
        } catch {
          // ignore
        }
        return;
      }

      setShowExitConfirm(true);
      try {
        window.history.pushState({ mcGuard: 'active' }, '');
      } catch {
        // ignore
      }
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const cancelExit = useCallback(() => {
    setShowExitConfirm(false);
  }, []);

  const confirmExit = useCallback(() => {
    setShowExitConfirm(false);
    ignoreNextPopRef.current = true;
    onConfirmExitRef.current();
  }, []);

  return {
    showExitConfirm,
    cancelExit,
    confirmExit,
  };
}
