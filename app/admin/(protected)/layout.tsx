import { ReactNode } from 'react';
import AdminShellClient from '@/components/admin/AdminShellClient';

export default function ProtectedAdminLayout({ children }: { children: ReactNode }) {
  return <AdminShellClient>{children}</AdminShellClient>;
}