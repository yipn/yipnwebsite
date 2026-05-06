import { ReactNode } from 'react';

interface CardProps {
  children: ReactNode;
  className?: string;
  noPadding?: boolean;
  onClick?: () => void;
  id?: string;
}

export function Card({ children, className = '', noPadding = false, onClick, id }: CardProps) {
  return (
    <div
      id={id}
      className={`admin-card ${noPadding ? '' : 'p-5'} ${className}`}
      onClick={onClick}
      style={{ padding: noPadding ? undefined : '20px' }}
    >
      {children}
    </div>
  );
}
