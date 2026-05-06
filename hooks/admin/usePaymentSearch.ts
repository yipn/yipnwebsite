import { useState } from 'react'
import { useDebounce } from './useDebounce'
import { useFirestoreCollection } from './useFirestoreCollection'

type PaymentCategory = 'merch' | 'tickets' | 'classes'

// Map category to your existing Firestore collection path
const COLLECTION_MAP: Record<PaymentCategory, string> = {
  merch: 'payments/merchandise/transactions',
  tickets: 'payments/tickets/transactions',
  classes: 'payments/classes/transactions',
}

export function usePaymentSearch(category: PaymentCategory) {
  const [query, setQuery] = useState('')
  const debouncedQuery = useDebounce(query, 300)
  const { data, loading } = useFirestoreCollection<any>(COLLECTION_MAP[category])

  const results = data.filter((item: any) => {
    if (!debouncedQuery) return true
    const q = debouncedQuery.toLowerCase()
    return (
      item.customerEmail?.toLowerCase().includes(q) ||
      item.mpesaReceiptId?.toLowerCase().includes(q) ||
      item.customerName?.toLowerCase().includes(q)
    );
  })

  return { results, query, setQuery, isLoading: loading }
}
