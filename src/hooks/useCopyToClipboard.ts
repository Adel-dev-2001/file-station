import { useCallback, useEffect, useRef, useState } from 'react';

import { copyTextToClipboard } from '@/lib/clipboard';

export type CopyStatus = 'idle' | 'copied' | 'failed';

export function useCopyToClipboard(timeout = 2000) {
  const [status, setStatus] = useState<CopyStatus>('idle');
  const timerRef = useRef<number | null>(null);
  const mountedRef = useRef(true);

  const scheduleReset = useCallback(
    (nextStatus: Exclude<CopyStatus, 'idle'>) => {
      if (!mountedRef.current) return;
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
      setStatus(nextStatus);
      timerRef.current = window.setTimeout(() => {
        if (mountedRef.current) {
          setStatus('idle');
        }
        timerRef.current = null;
      }, timeout);
    },
    [timeout],
  );

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
        timerRef.current = null;
      }
    };
  }, []);

  const copy = useCallback(
    (text: string) => {
      if (!text) return;

      void copyTextToClipboard(text).then((succeeded) => {
        scheduleReset(succeeded ? 'copied' : 'failed');
      });
    },
    [scheduleReset],
  );

  return {
    isCopied: status === 'copied',
    copyFailed: status === 'failed',
    copy,
  };
}
