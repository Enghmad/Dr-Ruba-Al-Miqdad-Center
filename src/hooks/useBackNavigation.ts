import { useEffect, useRef, useState, useCallback } from 'react';

interface UseBackNavigationOptions {
  /** مفتاح يمثل الشاشة الحالية (مثلاً: "WELCOME" أو "ADMIN:dentistry" أو "DOCTOR:general") */
  currentScreenKey: string;
  /** دالة تُرجعك للشاشة السابقة منطقياً إذا كان هناك شاشة قبلها */
  onStepBack: () => void;
  /** هل توجد شاشة سابقة داخل التطبيق يمكن الرجوع إليها؟ */
  canGoBackInApp: boolean;
  /** تنفيذ الخروج الفعلي عند الضغط على "نعم" */
  onConfirmExit: () => void;
}

export function useBackNavigation({
  currentScreenKey,
  onStepBack,
  canGoBackInApp,
  onConfirmExit,
}: UseBackNavigationOptions) {
  const [showExitConfirm, setShowExitConfirm] = useState(false);

  const canGoBackRef = useRef(canGoBackInApp);
  const onStepBackRef = useRef(onStepBack);
  const onConfirmExitRef = useRef(onConfirmExit);
  const ignoreNextPopRef = useRef(false);
  const lastScreenKeyRef = useRef(currentScreenKey);

  canGoBackRef.current = canGoBackInApp;
  onStepBackRef.current = onStepBack;
  onConfirmExitRef.current = onConfirmExit;

  // تثبيت نقطة أمان أولية في history
  useEffect(() => {
    try {
      if (!window.history.state?.mcGuard) {
        window.history.replaceState({ mcGuard: 'base' }, '');
        window.history.pushState({ mcGuard: 'screen', key: lastScreenKeyRef.current }, '');
      }
    } catch {
      // ignore
    }
  }, []);

  // كلما تغيّرت الشاشة للأمام نضيف خطوة في history لكي يلتقط المتصفح ضغطة الرجوع
  useEffect(() => {
    if (lastScreenKeyRef.current === currentScreenKey) return;
    lastScreenKeyRef.current = currentScreenKey;

    if (ignoreNextPopRef.current) {
      ignoreNextPopRef.current = false;
      return;
    }

    try {
      window.history.pushState({ mcGuard: 'screen', key: currentScreenKey }, '');
    } catch {
      // ignore
    }
  }, [currentScreenKey]);

  useEffect(() => {
    const handlePopState = () => {
      if (ignoreNextPopRef.current) {
        ignoreNextPopRef.current = false;
        return;
      }

      if (canGoBackRef.current) {
        ignoreNextPopRef.current = true;
        setShowExitConfirm(false);
        onStepBackRef.current();
        return;
      }

      // لا توجد شاشة قبلها -> إظهار رسالة الخروج وإبقاء نقطة الأمان
      setShowExitConfirm(true);
      try {
        window.history.pushState({ mcGuard: 'screen', key: lastScreenKeyRef.current }, '');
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
