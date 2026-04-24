import { getStorage } from 'firebase/storage';
import { clientAuth } from '@/lib/firebase/client';

export const clientStorage = getStorage(clientAuth.app);
