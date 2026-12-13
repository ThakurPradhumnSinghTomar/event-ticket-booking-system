import { CheckCircle2, X, XCircle } from "lucide-react";

import type { ToastTone } from "../../context/toast-context-value";

export interface ToastItem {
  id: number;
  message: string;
  tone: ToastTone;
  /** True while the exit animation plays, just before removal. */
  isLeaving?: boolean;
}

interface ToastViewportProps {
  toasts: ToastItem[];
  onDismiss: (id: number) => void;
}

export default function ToastViewport({
  toasts,
  onDismiss,
}: ToastViewportProps) {
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-[60] flex flex-col items-center gap-2 p-4">
      {toasts.map((toast) => {
        const isError = toast.tone === "error";
        const Icon = isError ? XCircle : CheckCircle2;

        return (
          <div
            key={toast.id}
            role={isError ? "alert" : "status"}
            className={`pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-xl border bg-surface-elevated px-4 py-3 text-sm shadow-lg ${
              toast.isLeaving ? "anim-toast-out" : "anim-toast-in"
            } ${isError ? "border-danger" : "border-success"}`}
          >
            <Icon
              size={18}
              aria-hidden="true"
              className={`mt-0.5 shrink-0 ${isError ? "text-danger" : "text-success"}`}
            />
            <p className="min-w-0 flex-1 break-words">{toast.message}</p>
            <button
              type="button"
              aria-label="Dismiss notification"
              onClick={() => onDismiss(toast.id)}
              className="-m-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-foreground-secondary hover:bg-surface-hover hover:text-foreground"
            >
              <X size={16} aria-hidden="true" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
