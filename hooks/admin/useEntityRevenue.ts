import { useState, useEffect } from 'react'
import { collection, query, where, getDocs } from 'firebase/firestore'
import { clientDb as db } from '@/lib/firebase/firestore'

type EntityType = 'event' | 'product' | 'class'

interface RevenueData {
  revenue: number
  unitsSold: number
  recentTransactions: Array<{
    email: string
    amount: number
    date: Date
    receiptId: string
  }>
}

// Collection paths — DO NOT change these. Match existing Firestore structure.
const COLLECTION_MAP: Record<EntityType, string> = {
  event: 'payments/tickets/transactions',    // adjust to your actual path
  product: 'payments/merchandise/transactions', // adjust to your actual path
  class: 'payments/classes/transactions',    // adjust to your actual path
}

// Field name that references the entity — DO NOT change. Use existing field.
const ENTITY_FIELD_MAP: Record<EntityType, string> = {
  event: 'eventId',      // existing field in ticket payment docs
  product: 'productId',  // existing field in merchandise payment docs
  class: 'classId',      // existing field in class payment docs
}

export function useEntityRevenue(entityType: EntityType, entityId: string) {
  const [revenue, setRevenue] = useState(0)
  const [unitsSold, setUnitsSold] = useState(0)
  const [recentTransactions, setRecentTransactions] = useState<
    RevenueData['recentTransactions']
  >([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!entityId) return
    const fetch = async () => {
      setLoading(true)
      try {
        const collectionPath = COLLECTION_MAP[entityType]
        const entityField = ENTITY_FIELD_MAP[entityType]
        const q = query(
          collection(db, collectionPath),
          where(entityField, '==', entityId)
        )
        const snapshot = await getDocs(q)
        let total = 0
        let units = 0
        const recent: RevenueData['recentTransactions'] = []
        snapshot.docs.forEach(doc => {
          const d = doc.data()
          total += d.amount ?? 0
          units += d.quantity ?? 1
          if (recent.length < 3) {
            recent.push({
              email: d.customerEmail ?? d.email ?? '',
              amount: d.amount ?? 0,
              date: d.createdAt?.toDate() ?? new Date(),
              receiptId: d.mpesaReceiptId ?? d.mpesaReceiptNumber ?? '',
            })
          }
        })
        setRevenue(total)
        setUnitsSold(units)
        setRecentTransactions(recent)
      } catch (err) {
        setError(err instanceof Error ? err.message : String(err))
      } finally {
        setLoading(false)
      }
    }
    fetch()
  }, [entityType, entityId])

  return { revenue, unitsSold, recentTransactions, loading, error }
}
