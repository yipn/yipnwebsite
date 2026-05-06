import { useEffect, useRef, useState } from 'react'

export function useAutosave<T>(
  data: T,
  saveFn: (data: T) => Promise<void>,
  intervalMs: number,
  enabled: boolean = true
) {
  const [lastSaved, setLastSaved] = useState<Date | null>(null)
  const timerRef = useRef<NodeJS.Timeout | null>(null)

  useEffect(() => {
    if (!enabled) return
    timerRef.current = setInterval(async () => {
      await saveFn(data)
      setLastSaved(new Date())
    }, intervalMs)
    return () => {
      if (timerRef.current) clearInterval(timerRef.current)
    }
  }, [data, saveFn, intervalMs, enabled])

  return { lastSaved }
}
