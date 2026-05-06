'use client';

import { useState } from 'react';

interface DateRangePickerProps {
  onApply: (from: string, to: string) => void;
}

export function DateRangePicker({ onApply }: DateRangePickerProps) {
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');

  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
      <input
        type="date"
        value={from}
        onChange={(e) => setFrom(e.target.value)}
        className="field-input-v2"
        style={{ width: 160, height: 40, padding: '0 10px', fontSize: 13 }}
        aria-label="From date"
      />
      <span style={{ fontSize: 12, color: 'var(--color-muted)' }}>to</span>
      <input
        type="date"
        value={to}
        onChange={(e) => setTo(e.target.value)}
        className="field-input-v2"
        style={{ width: 160, height: 40, padding: '0 10px', fontSize: 13 }}
        aria-label="To date"
      />
      <button
        className="btn-admin btn-admin-primary"
        style={{ height: 40, padding: '0 16px' }}
        onClick={() => onApply(from, to)}
        disabled={!from || !to}
      >
        Apply
      </button>
    </div>
  );
}
