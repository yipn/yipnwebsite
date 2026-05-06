import { useState, useEffect } from 'react'
import {
  collection,
  query,
  getDocs,
  QueryConstraint,
} from 'firebase/firestore'
import { clientDb as db } from '@/lib/firebase/firestore'

export function useFirestoreCollection<T>(
  path: string,
  constraints: QueryConstraint[] = []
) {
  const [data, setData] = useState<T[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetch = async () => {
    setLoading(true)
    try {
      const q = query(collection(db, path), ...constraints)
      const snapshot = await getDocs(q)
      setData(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as T)))
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { fetch() }, [path])

  return { data, loading, error, refetch: fetch }
}
