import { useEffect, useRef, useState } from 'react'

export function useSessionTimeout(
  timeoutMs: number,
  warnMs: number,
  onTimeout: () => void
) {
  const [showWarning, setShowWarning] = useState(false)
  const [secondsLeft, setSecondsLeft] = useState(Math.floor(warnMs / 1000))
  const timerRef = useRef<NodeJS.Timeout | null>(null)
  const warnTimerRef = useRef<NodeJS.Timeout | null>(null)
  const countdownRef = useRef<NodeJS.Timeout | null>(null)

  const reset = () => {
    setShowWarning(false)
    setSecondsLeft(Math.floor(warnMs / 1000))
    if (timerRef.current) clearTimeout(timerRef.current)
    if (warnTimerRef.current) clearTimeout(warnTimerRef.current)
    if (countdownRef.current) clearInterval(countdownRef.current)
    
    warnTimerRef.current = setTimeout(() => {
      setShowWarning(true)
      let s = Math.floor(warnMs / 1000)
      countdownRef.current = setInterval(() => {
        s -= 1
        setSecondsLeft(s)
        if (s <= 0) {
          if (countdownRef.current) clearInterval(countdownRef.current)
        }
      }, 1000)
    }, timeoutMs - warnMs)
    
    timerRef.current = setTimeout(onTimeout, timeoutMs)
  }

  useEffect(() => {
    const events = ['mousemove', 'keydown', 'touchstart', 'click']
    const handleEvent = () => reset()
    events.forEach(e => window.addEventListener(e, handleEvent))
    
    // Defer the initial reset to avoid synchronous setState inside useEffect
    setTimeout(reset, 0)
    
    return () => {
      events.forEach(e => window.removeEventListener(e, handleEvent))
      if (timerRef.current) clearTimeout(timerRef.current)
      if (warnTimerRef.current) clearTimeout(warnTimerRef.current)
      if (countdownRef.current) clearInterval(countdownRef.current)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return { showWarning, secondsLeft, reset }
}
