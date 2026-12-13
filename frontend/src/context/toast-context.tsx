import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";

import { EXIT_DURATION_MS, prefersReducedMotion } from "../lib/motion";
import ToastViewport, {
  type ToastItem,
} from "../components/ui/toast-viewport";
import { ToastContext, type ToastTone } from "./toast-context-value";

const TOAST_DURATION_MS = 5000;

interface ToastProviderProps {
  children: ReactNode;
}

export function ToastProvider({ children }: ToastProviderProps) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const nextId = useRef(1);
  const timers = useRef(new Map<number, ReturnType<typeof setTimeout>>());

  const leaving = useRef(new Set<number>());

  const remove = useCallback((id: number) => {
    timers.current.delete(id);
    leaving.current.delete(id);
    setToasts((current) => current.filter((toast) => toast.id !== id));
  }, []);

  /** Plays the exit animation, then removes the toast. */
  const dismiss = useCallback(
    (id: number) => {
      if (leaving.current.has(id)) {
        return;
      }

      clearTimeout(timers.current.get(id));

      if (prefersReducedMotion()) {
        remove(id);
        return;
      }

      leaving.current.add(id);
      setToasts((current) =>
        current.map((toast) =>
          toast.id === id ? { ...toast, isLeaving: true } : toast,
        ),
      );
      timers.current.set(
        id,
        setTimeout(() => remove(id), EXIT_DURATION_MS),
      );
    },
    [remove],
  );

  const notify = useCallback(
    (message: string, tone: ToastTone = "success") => {
      const id = nextId.current++;

      setToasts((current) => [...current, { id, message, tone }]);
      timers.current.set(
        id,
        setTimeout(() => dismiss(id), TOAST_DURATION_MS),
      );
    },
    [dismiss],
  );

  useEffect(() => {
    const pending = timers.current;

    return () => pending.forEach((timer) => clearTimeout(timer));
  }, []);

  const value = useMemo(() => ({ notify }), [notify]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <ToastViewport toasts={toasts} onDismiss={dismiss} />
    </ToastContext.Provider>
  );
}
