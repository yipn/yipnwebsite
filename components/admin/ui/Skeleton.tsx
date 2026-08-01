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
    <div className="max-w-[1200px] mx-auto animate-pulse">
      {/* Action Bar Skeleton */}
      <div className="flex justify-between items-end mb-8">
        <div>
          <Skeleton width={200} height={28} />
          <Skeleton width={300} height={14} className="mt-2" />
        </div>
        <Skeleton width={240} height={32} radius={8} />
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mt-8">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="admin-card" style={{ padding: 24 }}>
            <div className="flex justify-between items-start mb-4">
              <Skeleton width={40} height={40} radius={12} />
              <Skeleton width={40} height={20} radius={10} />
            </div>
            <Skeleton width="60%" height={12} className="mt-3" />
            <Skeleton width="40%" height={28} className="mt-2" />
          </div>
        ))}
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mt-8">
        <div className="admin-card lg:col-span-2" style={{ padding: 32 }}>
          <div className="flex justify-between items-center mb-8">
            <div>
              <Skeleton width={150} height={20} />
              <Skeleton width={250} height={12} className="mt-2" />
            </div>
            <Skeleton width={120} height={24} />
          </div>
          <Skeleton width="100%" height={240} radius={8} />
        </div>
        <div className="admin-card" style={{ padding: 32 }}>
          <Skeleton width={120} height={20} className="mb-6" />
          <div className="flex justify-center mb-8">
            <Skeleton width={180} height={180} radius={90} />
          </div>
          <div className="space-y-4">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="flex justify-between">
                <Skeleton width={80} height={14} />
                <Skeleton width={40} height={14} />
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="mt-8">
        <Skeleton width={100} height={16} className="mb-4 ml-1" />
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="admin-card" style={{ padding: 20 }}>
              <div className="flex items-center gap-4">
                <Skeleton width={40} height={40} radius={12} />
                <div>
                  <Skeleton width={100} height={14} />
                  <Skeleton width={140} height={10} className="mt-1" />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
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
