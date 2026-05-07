import { ReactNode } from 'react';
import { Search } from 'lucide-react';

interface ActionBarProps {
  title: string;
  description?: string;
  /** @deprecated micro-labels removed per spec — this prop is ignored */
  subtitle?: string;
  search?: {
    value: string;
    onChange: (value: string) => void;
    placeholder?: string;
  };
  actions?: ReactNode;
  filters?: ReactNode;
}

export function ActionBar({ title, description, search, actions, filters }: ActionBarProps) {
  return (
    <div style={{ marginBottom: 24 }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16, flexWrap: 'wrap' }}>
        <div>
          <h1 style={{ fontSize: 22, fontWeight: 500, color: 'var(--color-dark)', margin: 0 }}>{title}</h1>
          {description && (
            <p style={{ fontSize: 14, color: 'var(--color-muted)', marginTop: 4, marginBottom: 0 }}>{description}</p>
          )}
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
          {search && (
            <div style={{ position: 'relative' }}>
              <Search
                size={16}
                style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--color-muted)' }}
              />
              <input
                type="text"
                value={search.value}
                onChange={(e) => search.onChange(e.target.value)}
                placeholder={search.placeholder ?? 'Search...'}
                style={{
                  height: 40,
                  borderRadius: 8,
                  border: '1px solid var(--color-pale)',
                  paddingLeft: 36,
                  paddingRight: 14,
                  fontSize: 13,
                  width: '100%',
                  minWidth: 180,
                  maxWidth: 320,
                  background: 'var(--color-white)',
                  color: 'var(--color-dark)',
                  outline: 'none',
                  transition: 'all 150ms ease',
                }}
                className="field-input-v2"
                aria-label="Search"
              />
            </div>
          )}
          {actions}
        </div>
      </div>
      {filters && <div style={{ marginTop: 12 }}>{filters}</div>}
    </div>
  );
}
