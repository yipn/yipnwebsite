import { getFirestore } from 'firebase/firestore';
import { clientAuth } from '@/lib/firebase/client';

export const clientDb = getFirestore(clientAuth.app);
