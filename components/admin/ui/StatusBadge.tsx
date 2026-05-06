import { ReactNode } from 'react';

type StatusVariant = 'active' | 'draft' | 'done' | 'failed' | 'success' | 'warning' | 'error' | 'info' | 'neutral';

interface StatusBadgeProps {
  status: string;
  variant?: StatusVariant;
  icon?: ReactNode;
  className?: string;
}

/**
 * Map common status strings to the correct variant automatically.
 */
function autoVariant(status: string): StatusVariant {
  const s = status.toLowerCase();
  if (['published', 'active', 'live', 'sent', 'completed', 'checked in', 'confirmed', 'success'].includes(s))
    return 'active';
  if (['draft', 'pending', 'not yet', 'pending_verification'].includes(s))
    return 'draft';
  if (['done', 'past event', 'unsubscribed'].includes(s))
    return 'done';
  if (['failed', 'out of stock', 'low stock'].includes(s))
    return 'failed';
  return 'draft';
}

const VARIANT_CLASS: Record<StatusVariant, string> = {
  active: 'badge-pill badge-pill-green',
  success: 'badge-pill badge-pill-green',
  draft: 'badge-pill badge-pill-gray',
  neutral: 'badge-pill badge-pill-gray',
  info: 'badge-pill badge-pill-gray',
  done: 'badge-pill badge-pill-tan',
  failed: 'badge-pill badge-pill-red',
  error: 'badge-pill badge-pill-red',
  warning: 'badge-pill badge-pill-tan',
};

export function StatusBadge({ status, variant, icon, className = '' }: StatusBadgeProps) {
  const v = variant ?? autoVariant(status);
  return (
    <span className={`${VARIANT_CLASS[v]} ${className}`}>
      {icon && <span>{icon}</span>}
      {status}
    </span>
  );
}
