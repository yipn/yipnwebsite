'use client';

import { useRef, useState, DragEvent, ChangeEvent } from 'react';
import { Upload } from 'lucide-react';

interface UploadZoneProps {
  accept?: string;
  maxSizeMB?: number;
  multiple?: boolean;
  onFiles: (files: File[]) => void;
  label?: string;
  height?: number;
  className?: string;
}

export function UploadZone({
  accept = 'image/jpeg,image/png,image/webp',
  maxSizeMB = 10,
  multiple = false,
  onFiles,
  label = 'Choose image',
  height = 120,
  className = '',
}: UploadZoneProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragover, setDragover] = useState(false);

  function handleDrop(e: DragEvent) {
    e.preventDefault();
    setDragover(false);
    const files = Array.from(e.dataTransfer.files).filter(
      (f) => f.size <= maxSizeMB * 1024 * 1024
    );
    if (files.length > 0) onFiles(files);
  }

  function handleChange(e: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []).filter(
      (f) => f.size <= maxSizeMB * 1024 * 1024
    );
    if (files.length > 0) onFiles(files);
    if (inputRef.current) inputRef.current.value = '';
  }

  return (
    <div
      className={`upload-zone${dragover ? ' dragover' : ''} ${className}`}
      style={{ minHeight: height }}
      onClick={() => inputRef.current?.click()}
      onDragOver={(e) => {
        e.preventDefault();
        setDragover(true);
      }}
      onDragLeave={() => setDragover(false)}
      onDrop={handleDrop}
      role="button"
      tabIndex={0}
      aria-label={label}
    >
      <Upload size={24} style={{ color: 'var(--color-tan)', margin: '0 auto 8px' }} />
      <p style={{ fontSize: 13, color: 'var(--color-muted)', margin: 0 }}>{label}</p>
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        multiple={multiple}
        onChange={handleChange}
        style={{ display: 'none' }}
      />
    </div>
  );
}
