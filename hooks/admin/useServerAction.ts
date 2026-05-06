import { useState, useCallback } from 'react'

type ActionResult<T> = { success: boolean; data?: T; error?: string }

export function useServerAction<TInput, TOutput>(
  action: (input: TInput) => Promise<ActionResult<TOutput>>
) {
  const [isPending, setIsPending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [data, setData] = useState<TOutput | null>(null)

  const execute = useCallback(
    async (input: TInput) => {
      setIsPending(true)
      setError(null)
      try {
        const result = await action(input)
        if (result.success && result.data !== undefined) {
          setData(result.data)
        } else if (!result.success) {
          setError(result.error ?? 'Unknown error')
        }
        return result
      } catch (err) {
        const message = err instanceof Error ? err.message : String(err)
        setError(message)
        return { success: false, error: message }
      } finally {
        setIsPending(false)
      }
    },
    [action]
  )

  return { execute, isPending, error, data }
}
