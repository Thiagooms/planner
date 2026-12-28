"use client";

import { useEffect, useId, useState, type MouseEvent, type ReactNode } from "react";
import { Icon } from "./icon";

type DialogProps = {
  title: string;
  onClose: () => void;
  step?: string;
  ignoresBackdrop?: boolean;
  children: (close: () => void) => ReactNode;
};

export function Dialog({ title, onClose, step, ignoresBackdrop = false, children }: DialogProps) {
  const titleId = useId();
  const [dialog, setDialog] = useState<HTMLDialogElement | null>(null);
  const close = () => dialog?.close();

  useEffect(() => {
    if (!dialog) return;
    if (!dialog.open) dialog.showModal();
    const target = dialog.querySelector<HTMLElement>("[data-autofocus]") ?? dialog.querySelector("h2");
    target?.focus();
  }, [dialog, step]);

  function closeOnBackdrop({ target, currentTarget, clientX, clientY }: MouseEvent<HTMLDialogElement>) {
    if (ignoresBackdrop || target !== currentTarget) return;
    const { left, right, top, bottom } = currentTarget.getBoundingClientRect();
    if (clientX < left || clientX > right || clientY < top || clientY > bottom) close();
  }

  return (
    <dialog ref={setDialog} className="dialog" aria-labelledby={titleId} onClose={onClose} onMouseDown={closeOnBackdrop}>
      <div className="dialog-header">
        <h2 className="display dialog-title" id={titleId} tabIndex={-1}>
          {title}
        </h2>
        <button className="icon-button" type="button" onClick={close} aria-label="Fechar">
          <Icon name="close" />
        </button>
      </div>
      {children(close)}
    </dialog>
  );
}
