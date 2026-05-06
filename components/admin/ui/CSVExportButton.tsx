'use client';

import { Download } from 'lucide-react';

interface CSVExportButtonProps {
  data: Record<string, unknown>[];
  filename: string;
  columns?: { key: string; header: string }[];
  label?: string;
}

export function CSVExportButton({ data, filename, columns, label = 'Export CSV' }: CSVExportButtonProps) {
  function exportCSV() {
    if (data.length === 0) return;

    const cols = columns ?? Object.keys(data[0] ?? {}).map((k) => ({ key: k, header: k }));
    const header = cols.map((c) => c.header).join(',');
    const rows = data.map((row) =>
      cols
        .map((c) => {
          const val = row[c.key];
          const str = val === null || val === undefined ? '' : String(val);
          return `"${str.replace(/"/g, '""')}"`;
        })
        .join(',')
    );

    const csv = [header, ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <button className="btn-admin btn-admin-ghost" onClick={exportCSV} aria-label={label}>
      <Download size={16} />
      <span>{label}</span>
    </button>
  );
}
