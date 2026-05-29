import { useState, useCallback, useRef, useEffect } from 'react';

interface Notification {
  message: string;
  type: 'error' | 'success';
}

interface UseNotificationReturn {
  notification: Notification | null;
  showNotification: (message: string, type: 'error' | 'success') => void;
  dismissNotification: () => void;
}

const AUTO_DISMISS_MS = 5000;

export function useNotification(): UseNotificationReturn {
  const [notification, setNotification] = useState<Notification | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearTimer = useCallback(() => {
    if (timerRef.current !== null) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const dismissNotification = useCallback(() => {
    clearTimer();
    setNotification(null);
  }, [clearTimer]);

  const showNotification = useCallback(
    (message: string, type: 'error' | 'success') => {
      clearTimer();
      setNotification({ message, type });
      timerRef.current = setTimeout(() => {
        setNotification(null);
        timerRef.current = null;
      }, AUTO_DISMISS_MS);
    },
    [clearTimer],
  );

  // Cleanup timer on unmount
  useEffect(() => {
    return () => {
      clearTimer();
    };
  }, [clearTimer]);

  return { notification, showNotification, dismissNotification };
}
