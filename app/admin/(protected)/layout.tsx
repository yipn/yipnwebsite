import { ReactNode } from 'react';
import { redirect } from 'next/navigation';
import { getAdminFromCookies } from '@/lib/admin/auth';
import AdminShellClient from '@/components/admin/AdminShellClient';

export default async function ProtectedAdminLayout({ children }: { children: ReactNode }) {
  const admin = await getAdminFromCookies();
  
  if (!admin) {
    redirect('/admin/login');
  }

  return <AdminShellClient>{children}</AdminShellClient>;
}