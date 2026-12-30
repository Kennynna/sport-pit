"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";

/** Подтверждение удаления. Пока операция выполняется, диалог нельзя закрыть или отправить повторно. */
export function ConfirmDialog({ open, title, children, confirmLabel, busy = false, error, onConfirm, onCancel }: {
  open: boolean;
  title: string;
  children?: ReactNode;
  confirmLabel: string;
  busy?: boolean;
  error?: string;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const id = useId();

  useEffect(() => {
    if (open) dialog.current?.showModal();
    else dialog.current?.close();
  }, [open]);

  return <dialog ref={dialog} className="confirm-dialog" aria-labelledby={id} onCancel={(event) => { event.preventDefault(); if (!busy) onCancel(); }}>
    {open && <>
      <h2 id={id}>{title}</h2>
      {children}
      {error && <p className="form-error" role="alert">{error}</p>}
      <div className="confirm-actions">
        <button className="button button-outline" type="button" disabled={busy} onClick={onCancel}>Отмена</button>
        <button className="button button-primary" type="button" disabled={busy} onClick={onConfirm}>{busy ? "Подождите…" : confirmLabel}</button>
      </div>
    </>}
  </dialog>;
}
