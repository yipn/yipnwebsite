import React, { InputHTMLAttributes, TextareaHTMLAttributes, SelectHTMLAttributes, ReactNode } from 'react';

interface BaseFieldProps {
  label: string;
  error?: string;
  helperText?: string;
  required?: boolean;
  className?: string;
  id?: string;
  /** @deprecated handled via layout now, but kept for compat */
  icon?: boolean | ReactNode;
}

type InputProps = BaseFieldProps & InputHTMLAttributes<HTMLInputElement> & { as?: 'input' };
type TextareaProps = BaseFieldProps & TextareaHTMLAttributes<HTMLTextAreaElement> & { as: 'textarea' };
type SelectProps = BaseFieldProps & SelectHTMLAttributes<HTMLSelectElement> & {
  as: 'select';
  options: { label: string; value: string }[];
};

type FormFieldProps = InputProps | TextareaProps | SelectProps;

export function FormField(props: FormFieldProps) {
  const {
    label,
    error,
    helperText,
    required,
    className = '',
    as = 'input',
    id: fieldId,
    ...rest
  } = props as BaseFieldProps & { as?: string; options?: { label: string; value: string }[]; [key: string]: unknown };

  const inputId = fieldId ?? `field-${label.toLowerCase().replace(/\s+/g, '-')}`;

  const baseStyle: React.CSSProperties = {
    width: '100%',
    height: as === 'textarea' ? undefined : 44,
    minHeight: as === 'textarea' ? 100 : undefined,
    border: `1px solid ${error ? 'var(--color-alert)' : 'var(--color-pale)'}`,
    borderRadius: 8,
    padding: as === 'textarea' ? '12px 14px' : '0 14px',
    background: 'var(--color-white)',
    fontSize: 13,
    color: 'var(--color-dark)',
    outline: 'none',
    transition: 'all 150ms ease',
  };

  // Filter out non-DOM props
  const { options, ...domRest } = rest as Record<string, unknown> & { options?: { label: string; value: string }[] };

  return (
    <div className={className} style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
      {label && (
        <label
          htmlFor={inputId}
          style={{
            fontSize: 12,
            fontWeight: 500,
            color: 'var(--color-dark)',
            textTransform: 'uppercase',
            letterSpacing: '0.06em',
          }}
        >
          {label}
          {required && <span style={{ color: 'var(--color-accent)', marginLeft: 4 }}>*</span>}
        </label>
      )}

      {as === 'textarea' ? (
        <textarea
          id={inputId}
          style={baseStyle}
          {...(domRest as TextareaHTMLAttributes<HTMLTextAreaElement>)}
        />
      ) : as === 'select' ? (
        <select
          id={inputId}
          style={baseStyle}
          {...(domRest as SelectHTMLAttributes<HTMLSelectElement>)}
        >
          <option value="" disabled>
            Select {label.toLowerCase()}
          </option>
          {(options ?? []).map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      ) : (
        <input
          id={inputId}
          style={baseStyle}
          {...(domRest as InputHTMLAttributes<HTMLInputElement>)}
        />
      )}

      {error && (
        <p style={{ fontSize: 11, color: 'var(--color-alert)', margin: 0 }}>{error}</p>
      )}
      {helperText && !error && (
        <p style={{ fontSize: 11, color: 'var(--color-muted)', margin: 0 }}>{helperText}</p>
      )}
    </div>
  );
}
