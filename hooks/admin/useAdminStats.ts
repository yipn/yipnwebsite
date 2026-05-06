import { useState, useEffect } from 'react'
import { collection, getDocs, query, where, Timestamp } from 'firebase/firestore'
import { clientDb as db } from '@/lib/firebase/firestore'

export type StatPeriod = '24h' | '7d' | '30d' | '90d' | '1y';

export function useAdminStats(period: StatPeriod = '30d') {
  const [data, setData] = useState<{
    totalRevenue: number;
    subscribers: number;
    sales: number;
    revenueByDay: { date: string; amount: number }[];
    revenueByCategory: { label: string; amount: number; color: string }[];
  }>({
    totalRevenue: 0,
    subscribers: 0,
    sales: 0,
    revenueByDay: [],
    revenueByCategory: []
  });
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true)
      try {
        const now = new Date();
        let startDate = new Date();
        if (period === '24h') startDate.setHours(now.getHours() - 24);
        else if (period === '7d') startDate.setDate(now.getDate() - 7);
        else if (period === '30d') startDate.setDate(now.getDate() - 30);
        else if (period === '90d') startDate.setDate(now.getDate() - 90);
        else if (period === '1y') startDate.setFullYear(now.getFullYear() - 1);

        const startTimestamp = Timestamp.fromDate(startDate);

        const [paymentsSnap, subSnap] = await Promise.all([
          getDocs(query(collection(db, 'payments'), where('timestamp', '>=', startTimestamp))),
          getDocs(collection(db, 'newsletter_subscribers'))
        ]);

        const payments = paymentsSnap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        
        let totalRev = 0;
        const dayMap: Record<string, number> = {};
        const catMap = { 'Tickets': 0, 'Products': 0, 'Classes': 0 };

        payments.forEach((p: any) => {
          const amount = Number(p.amount || 0);
          totalRev += amount;
          
          const dateStr = p.timestamp?.toDate ? p.timestamp.toDate().toLocaleDateString() : 'N/A';
          dayMap[dateStr] = (dayMap[dateStr] || 0) + amount;

          const type = p.metadata?.type || p.type || 'other';
          if (type === 'ticket' || type === 'event') catMap['Tickets'] += amount;
          else if (type === 'product' || type === 'merchandise') catMap['Products'] += amount;
          else if (type === 'class') catMap['Classes'] += amount;
        });

        const revenueByDay = Object.entries(dayMap).map(([date, amount]) => ({ date, amount })).sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
        const revenueByCategory = [
          { label: 'Products', amount: catMap['Products'], color: '#66371B' },
          { label: 'Tickets', amount: catMap['Tickets'], color: '#D98D5E' },
          { label: 'Classes', amount: catMap['Classes'], color: '#A5A58D' }
        ];

        setData({
          totalRevenue: totalRev,
          subscribers: subSnap.size,
          sales: payments.length,
          revenueByDay,
          revenueByCategory
        });
      } catch (err) {
        setError(err instanceof Error ? err.message : String(err))
      } finally {
        setLoading(false)
      }
    }
    fetchData()
  }, [period])

  return { ...data, loading, error }
}
