interface UploadProgressProps {
  progress: number; // 0-100
  filename?: string;
  error?: string;
  onRetry?: () => void;
}

export function UploadProgress({ progress, filename, error, onRetry }: UploadProgressProps) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '8px 0' }}>
      {filename && (
        <span style={{ fontSize: 12, color: 'var(--color-muted)', minWidth: 80, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          {filename}
        </span>
      )}
      <div style={{ flex: 1 }}>
        {error ? (
          <span style={{ fontSize: 12, color: 'var(--color-alert)' }}>
            Upload failed.{' '}
            {onRetry && (
              <button onClick={onRetry} style={{ color: 'var(--color-alert)', textDecoration: 'underline', background: 'none', border: 'none', cursor: 'pointer', fontSize: 12, padding: 0 }}>
                Retry
              </button>
            )}
          </span>
        ) : (
          <div className="upload-progress-track">
            <div className="upload-progress-fill" style={{ width: `${progress}%` }} />
          </div>
        )}
      </div>
    </div>
  );
}
