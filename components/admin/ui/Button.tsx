import { ReactNode } from 'react';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'ghost' | 'destructive' | 'icon';
  size?: 'sm' | 'md' | 'lg';
  loading?: boolean;
  icon?: ReactNode;
  children?: ReactNode;
}

export function Button({
  variant = 'primary',
  size = 'md',
  loading = false,
  icon,
  children,
  className = '',
  disabled,
  ...rest
}: ButtonProps) {
  const variantClass =
    variant === 'primary'
      ? 'btn-admin btn-admin-primary'
      : variant === 'ghost'
        ? 'btn-admin btn-admin-ghost'
        : variant === 'destructive'
          ? 'btn-admin btn-admin-destructive'
          : 'icon-btn icon-btn-default';

  const sizeClass = size === 'sm' ? 'text-[11px] py-1 px-2' : size === 'lg' ? 'text-[15px] py-3 px-6' : '';

  if (variant === 'icon') {
    return (
      <button
        className={`${variantClass} ${sizeClass} ${className}`}
        disabled={disabled || loading}
        {...rest}
      >
        {icon}
      </button>
    );
  }
  return (
    <button
      className={`
        ${variantClass} 
        ${sizeClass} 
        ${className} 
        flex items-center justify-center 
        ${!children ? 'aspect-square p-0' : 'gap-2'}
      `}
      disabled={disabled || loading}
      {...rest}
    >
      {icon && (
        <span className="flex items-center justify-center shrink-0" style={{ pointerEvents: 'none' }}>
          {icon}
        </span>
      )}
      {loading ? (children ? <span className="truncate">Loading...</span> : null) : children}
    </button>
  );
}
