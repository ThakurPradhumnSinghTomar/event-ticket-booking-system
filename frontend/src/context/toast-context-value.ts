import { createContext } from "react";

export type ToastTone = "success" | "error";

export interface ToastContextValue {
  /** Shows a short message that goes away by itself. */
  notify: (message: string, tone?: ToastTone) => void;
}

/**
 * Without a provider, notifying does nothing, so a component that shows a
 * toast still renders on its own.
 */
export const ToastContext = createContext<ToastContextValue>({
  notify: () => undefined,
});
