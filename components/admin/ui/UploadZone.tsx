'use client';

import { useRef, useState, DragEvent, ChangeEvent } from 'react';
import { Upload, Loader2 } from 'lucide-react';
import { compressImage } from '@/lib/media';

interface UploadZoneProps {
  accept?: string;
  maxSizeMB?: number;
  multiple?: boolean;
  onFiles: (files: File[]) => void;
  label?: string;
  height?: number;
  className?: string;
  compress?: boolean;
}

export function UploadZone({
  accept = 'image/jpeg,image/png,image/webp',
  maxSizeMB = 20,
  multiple = false,
  onFiles,
  label = 'Choose image',
  height = 120,
  className = '',
  compress = true,
}: UploadZoneProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragover, setDragover] = useState(false);
  const [processing, setProcessing] = useState(false);

  async function processFiles(rawFiles: FileList | File[]) {
    const filesArray = Array.from(rawFiles).filter(
      (f) => f.size <= maxSizeMB * 1024 * 1024
    );
    
    if (filesArray.length === 0) return;

    if (compress) {
      setProcessing(true);
      try {
        const processedFiles = await Promise.all(
          filesArray.map(async (file) => {
            if (file.type.startsWith('image/')) {
              try {
                const blob = await compressImage(file);
                return new File([blob], file.name.replace(/\.[^.]+$/, '.webp'), {
                  type: 'image/webp',
                });
              } catch (err) {
                console.error('Compression failed for', file.name, err);
                return file; // Fallback to original
              }
            }
            return file;
          })
        );
        onFiles(processedFiles);
      } finally {
        setProcessing(false);
      }
    } else {
      onFiles(filesArray);
    }
  }

  function handleDrop(e: DragEvent) {
    e.preventDefault();
    setDragover(false);
    if (processing) return;
    processFiles(e.dataTransfer.files);
  }

  function handleChange(e: ChangeEvent<HTMLInputElement>) {
    if (processing) return;
    processFiles(e.target.files ?? []);
    if (inputRef.current) inputRef.current.value = '';
  }

  return (
    <div
      className={`upload-zone${dragover ? ' dragover' : ''} ${className} ${processing ? 'processing' : ''}`}
      style={{ minHeight: height, position: 'relative' }}
      onClick={() => !processing && inputRef.current?.click()}
      onDragOver={(e) => {
        e.preventDefault();
        if (!processing) setDragover(true);
      }}
      onDragLeave={() => setDragover(false)}
      onDrop={handleDrop}
      role="button"
      tabIndex={0}
      aria-label={label}
    >
      {processing ? (
        <div className="flex flex-col items-center justify-center">
          <Loader2 size={24} className="animate-spin text-[var(--color-tan)] mb-2" />
          <p style={{ fontSize: 13, color: 'var(--color-muted)', margin: 0 }}>Compressing...</p>
        </div>
      ) : (
        <>
          <Upload size={24} style={{ color: 'var(--color-tan)', margin: '0 auto 8px' }} />
          <p style={{ fontSize: 13, color: 'var(--color-muted)', margin: 0 }}>{label}</p>
        </>
      )}
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        multiple={multiple}
        onChange={handleChange}
        style={{ display: 'none' }}
        disabled={processing}
      />
    </div>
  );
}
