import { useCallback, useEffect, useState } from 'react'
import { getOverview } from '../api/admin'
import type { Overview } from '../types'

export function useAdminOverview() {
  const [data, setData] = useState<Overview | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)

  const reload = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      setData(await getOverview())
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Erreur inconnue')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void reload()
  }, [reload])

  return { data, error, loading, reload }
}
