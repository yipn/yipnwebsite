'use client';

import { useState } from 'react';
import { useAdminToast } from '@/components/admin/ui';

interface UseActionOptions<T, Args extends any[]> {
  action: (...args: Args) => Promise<{ success: boolean; error?: string; data?: T } | any>;
  onSuccess?: (data?: T) => void;
  onError?: (error: string) => void;
  successMessage?: string;
  errorMessage?: string;
}

export function useAction<T, Args extends any[]>({
  action,
  onSuccess,
  onError,
  successMessage,
  errorMessage = 'An error occurred',
}: UseActionOptions<T, Args>) {
  const [loading, setLoading] = useState(false);
  const { showToast } = useAdminToast();

  const execute = async (...args: Args) => {
    setLoading(true);
    try {
      const result = await action(...args);
      if (result?.success) {
        if (successMessage) showToast(successMessage, 'success');
        onSuccess?.(result.data);
        return result;
      } else {
        const errorMsg = result?.error || errorMessage;
        showToast(errorMsg, 'error');
        onError?.(errorMsg);
        return { success: false, error: errorMsg };
      }
    } catch (err: any) {
      const errorMsg = err.message || errorMessage;
      showToast(errorMsg, 'error');
      onError?.(errorMsg);
      return { success: false, error: errorMsg };
    } finally {
      setLoading(false);
    }
  };

  return { execute, loading };
}
