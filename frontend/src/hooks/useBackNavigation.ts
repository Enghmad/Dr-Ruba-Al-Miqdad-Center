import { useEffect, useRef, useState } from 'react';

interface UseBackNavigationOptions {
  /** معرّف فريد للـ hook أو المكون لتتبعه في السجلات والتصحيح */
  navigationId?: string;
  currentScreenKey: string;
  canGoBackInApp: boolean;
  onStepBack: () => void;
  onConfirmExit: () => void;
}

interface UseBackNavigationReturn {
  navigationId: string;
  showExitConfirm: boolean;
  openExitConfirm: () => void;
  cancelExit: () => void;
  confirmExit: () => void;
}

const GUARD_STATE_KEY = '__mc_back_guard__';

export const useBackNavigation = ({
  navigationId = 'mc-back-nav',
  currentScreenKey,
  canGoBackInApp,
  onStepBack,
  onConfirmExit,
}: UseBackNavigationOptions): UseBackNavigationReturn => {
  const [showExitConfirm, setShowExitConfirm] = useState(false);

  const canGoBackRef = useRef(canGoBackInApp);
  const onStepBackRef = useRef(onStepBack);
  const onConfirmExitRef = useRef(onConfirmExit);
  const ignoreNextPopRef = useRef(false);

  canGoBackRef.current = canGoBackInApp;
  onStepBackRef.current = onStepBack;
  onConfirmExitRef.current = onConfirmExit;

  // تثبيت حالة حراسة في سجل المتصفح عند تغيّر الشاشة
  useEffect(() => {
    try {
      const currentState = window.history.state as Record<string, unknown> | null;
      if (!currentState || currentState[GUARD_STATE_KEY] !== currentScreenKey) {
        window.history.pushState(
          { ...(currentState || {}), [GUARD_STATE_KEY]: currentScreenKey, navigationId },
          ''
        );
      }
    } catch {
      // تجاهل أي قيود على history في بعض البيئات
    }
  }, [currentScreenKey, navigationId]);

  useEffect(() => {
    const handlePopState = () => {
      if (ignoreNextPopRef.current) {
        ignoreNextPopRef.current = false;
        return;
      }

      if (canGoBackRef.current) {
        setShowExitConfirm(false);
        onStepBackRef.current();
        return;
      }

      // إعادة دفع حالة الحراسة لمنع الخروج المباشر وإظهار نافذة التأكيد
      try {
        ignoreNextPopRef.current = true;
        window.history.pushState(
          { [GUARD_STATE_KEY]: currentScreenKey, navigationId },
          ''
        );
      } catch {
        // ignore
      }
      setShowExitConfirm(true);
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [currentScreenKey, navigationId]);

  const openExitConfirm = () => setShowExitConfirm(true);
  const cancelExit = () => setShowExitConfirm(false);
  const confirmExit = () => {
    setShowExitConfirm(false);
    onConfirmExitRef.current();
  };

  return {
    navigationId,
    showExitConfirm,
    openExitConfirm,
    cancelExit,
    confirmExit,
  };
};
