interface SkeletonProps {
  width?: string | number;
  height?: string | number;
  radius?: number;
  className?: string;
}

export function Skeleton({ width = '100%', height = 16, radius = 8, className = '' }: SkeletonProps) {
  return (
    <div
      className={`skel ${className}`}
      style={{
        width: typeof width === 'number' ? `${width}px` : width,
        height: typeof height === 'number' ? `${height}px` : height,
        borderRadius: radius,
      }}
    />
  );
}

/** Pre-composed skeleton for a dashboard KPI card */
export function DashboardSkeleton() {
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 16 }}>
      {Array.from({ length: 4 }).map((_, i) => (
        <div key={i} className="admin-card" style={{ padding: 20 }}>
          <Skeleton width={40} height={40} radius={20} />
          <Skeleton width="60%" height={12} className="mt-3" />
          <Skeleton width="40%" height={28} className="mt-2" />
        </div>
      ))}
    </div>
  );
}

/** Pre-composed skeleton for a list page */
export function ListSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <div className="admin-card" style={{ padding: 0 }}>
      <div style={{ padding: '12px 16px', background: 'var(--color-light-cream)' }}>
        <Skeleton width="100%" height={12} />
      </div>
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} style={{ padding: '14px 16px', borderBottom: '1px solid var(--color-pale)' }}>
          <Skeleton width={`${60 + Math.random() * 30}%`} height={14} />
        </div>
      ))}
    </div>
  );
}

/** Revenue panel skeleton */
export function RevenueSkeleton() {
  return (
    <div className="admin-card" style={{ padding: 20 }}>
      <Skeleton width="50%" height={14} />
      <Skeleton width="30%" height={28} className="mt-3" />
      <Skeleton width="100%" height={4} radius={4} className="mt-4" />
      <div style={{ marginTop: 16, display: 'flex', flexDirection: 'column', gap: 8 }}>
        {Array.from({ length: 3 }).map((_, i) => (
          <Skeleton key={i} width="100%" height={14} />
        ))}
      </div>
    </div>
  );
}
