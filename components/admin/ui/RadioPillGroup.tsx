'use client';

interface RadioPillOption {
  label: string;
  value: string;
}

interface RadioPillGroupProps {
  options: RadioPillOption[];
  value: string;
  onChange: (value: string) => void;
  name?: string;
}

export function RadioPillGroup({ options, value, onChange, name }: RadioPillGroupProps) {
  return (
    <div className="radio-pill-group" role="radiogroup" aria-label={name}>
      {options.map((opt) => (
        <button
          key={opt.value}
          type="button"
          role="radio"
          aria-checked={value === opt.value}
          data-active={String(value === opt.value)}
          className="radio-pill"
          onClick={() => onChange(opt.value)}
        >
          {opt.label}
        </button>
      ))}
    </div>
  );
}
