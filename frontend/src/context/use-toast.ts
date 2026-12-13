import { useContext } from "react";

import { ToastContext } from "./toast-context-value";

export function useToast() {
  return useContext(ToastContext);
}
