'use client';

interface ToggleSwitchProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label?: string;
  disabled?: boolean;
  id?: string;
}

export function ToggleSwitch({ checked, onChange, label, disabled = false, id }: ToggleSwitchProps) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        data-state={checked ? 'on' : 'off'}
        className="toggle-switch"
        disabled={disabled}
        onClick={() => !disabled && onChange(!checked)}
      >
        <div className="toggle-thumb" />
      </button>
      {label && (
        <span style={{ fontSize: 13, color: 'var(--color-dark)' }}>{label}</span>
      )}
    </div>
  );
}
