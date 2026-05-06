import { useState, useEffect } from 'react'
import { collection, query, orderBy, limit, onSnapshot } from 'firebase/firestore'
import { clientDb as db } from '@/lib/firebase/firestore'

const LAST_READ_KEY = 'yipn-bell-last-read'

export function useNotifications() {
  const [notifications, setNotifications] = useState<any[]>([])
  const [unreadCount, setUnreadCount] = useState(0)

  const markAllRead = () => {
    localStorage.setItem(LAST_READ_KEY, new Date().toISOString())
    setUnreadCount(0)
  }

  useEffect(() => {
    const lastRead = localStorage.getItem(LAST_READ_KEY)
    // Replace 'notifications' with your actual collection path
    const q = query(
      collection(db, 'notifications'),
      orderBy('createdAt', 'desc'),
      limit(10)
    )
    const unsubscribe = onSnapshot(q, snapshot => {
      const items = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }))
      setNotifications(items)
      if (lastRead) {
        const unread = items.filter(
          (n: any) => {
            const date = n.createdAt?.toDate ? n.createdAt.toDate() : new Date(n.createdAt);
            return date > new Date(lastRead);
          }
        )
        setUnreadCount(unread.length)
      } else {
        setUnreadCount(items.length)
      }
    }, (err) => {
      console.error('Notifications listener error:', err);
    })
    return unsubscribe
  }, [])

  return { notifications, unreadCount, markAllRead }
}
