'use client';

import { ReactNode, useCallback, useEffect, useRef } from 'react';

interface DialogProps {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children?: ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  onConfirm?: () => void;
  variant?: 'default' | 'destructive';
  loading?: boolean;
}

export function Dialog({
  open,
  onClose,
  title,
  description,
  children,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  onConfirm,
  variant = 'default',
  loading = false,
}: DialogProps) {
  const panelRef = useRef<HTMLDivElement>(null);

  // Trap focus + Escape key
  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
        return;
      }
      if (e.key === 'Tab' && panelRef.current) {
        const focusable = panelRef.current.querySelectorAll<HTMLElement>(
          'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
        );
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (!first || !last) return;
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    },
    [onClose]
  );

  useEffect(() => {
    if (!open) return;
    document.addEventListener('keydown', handleKeyDown);
    // Auto-focus first button
    setTimeout(() => {
      const btn = panelRef.current?.querySelector<HTMLElement>('button');
      btn?.focus();
    }, 50);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [open, handleKeyDown]);

  if (!open) return null;

  return (
    <div className="dialog-overlay" onClick={onClose} role="dialog" aria-modal="true" aria-label={title}>
      <div
        ref={panelRef}
        className="dialog-panel"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 className="dialog-title">{title}</h2>
        {description && <p className="dialog-description">{description}</p>}
        {children}
        <div className="dialog-actions">
          <button
            className="btn-admin btn-admin-ghost"
            onClick={onClose}
            disabled={loading}
            style={{ height: 38, padding: '0 16px' }}
          >
            {cancelLabel}
          </button>
          {onConfirm && (
            <button
              className={`btn-admin ${variant === 'destructive' ? 'btn-admin-destructive' : 'btn-admin-primary'}`}
              onClick={onConfirm}
              disabled={loading}
              style={{ height: 38, padding: '0 16px' }}
            >
              {loading ? 'Processing...' : confirmLabel}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
