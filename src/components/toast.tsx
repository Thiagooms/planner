"use client";

import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { Icon } from "./icon";

type Toast = { id: number; message: string; undo?: () => void };
type Notify = (message: string, undo?: () => void) => void;

const VISIBLE_MS = 10_000;
const ToastContext = createContext<Notify>(() => {});

export const useToast = () => useContext(ToastContext);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<Toast | null>(null);
  const notify = useCallback<Notify>((message, undo) => {
    setToast((previous) => ({ id: (previous?.id ?? 0) + 1, message, undo }));
  }, []);
  const dismiss = useCallback(() => setToast(null), []);

  return (
    <ToastContext value={notify}>
      {children}
      <div className="toast-region" role="status">
        {toast && <ToastMessage key={toast.id} toast={toast} onDismiss={dismiss} />}
      </div>
    </ToastContext>
  );
}

function ToastMessage({ toast, onDismiss }: { toast: Toast; onDismiss: () => void }) {
  const [isPaused, setIsPaused] = useState(false);

  useEffect(() => {
    if (isPaused) return;
    const timer = setTimeout(onDismiss, VISIBLE_MS);
    return () => clearTimeout(timer);
  }, [isPaused, onDismiss]);

  const pause = () => setIsPaused(true);
  const resume = () => setIsPaused(false);

  return (
    <div className="toast" onPointerEnter={pause} onPointerLeave={resume} onFocus={pause} onBlur={resume}>
      <Icon name="check" />
      <p>{toast.message}</p>
      {toast.undo && (
        <button
          className="button button-quiet button-compact"
          type="button"
          onClick={() => {
            onDismiss();
            toast.undo?.();
          }}
        >
          Desfazer
        </button>
      )}
    </div>
  );
}
