import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { ApiError } from '../api/client'
import { voltpark, type Driver, type DriverRequest } from '../api/voltpark'
import { readStorage, writeStorage } from '../lib/storage'

const STORAGE_KEY = 'voltpark.driverId'

/**
 * Conducteur choisi pour les opérations d'écriture (démarrage de session, réservation).
 * La consultation des stations reste accessible sans compte.
 */
interface DriverState {
  drivers: Driver[]
  driver: Driver | null
  selectedId: number | null
  loading: boolean
  error: ApiError | null
  selectDriver: (id: number | null) => void
  createDriver: (request: DriverRequest) => Promise<Driver>
  updateDriver: (id: number, request: DriverRequest) => Promise<Driver>
  reload: () => void
}

const DriverContext = createContext<DriverState | null>(null)

function storedDriverId(key = STORAGE_KEY): number | null {
  const value = Number(readStorage(key))
  return Number.isInteger(value) && value > 0 ? value : null
}

export function DriverProvider({ children }: { children: ReactNode }) {
  const [drivers, setDrivers] = useState<Driver[]>([])
  const [driverId, setDriverId] = useState<number | null>(storedDriverId)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<ApiError | null>(null)
  const [version, setVersion] = useState(0)

  useEffect(() => {
    let active = true
    voltpark
      .drivers()
      .then((list) => {
        if (!active) return
        setDrivers(list)
        setError(null)
        setDriverId((current) => {
          if (current != null && list.some((d) => d.id === current)) return current
          writeStorage(STORAGE_KEY, null)
          return null
        })
      })
      .catch((e: unknown) => active && setError(e instanceof ApiError ? e : new ApiError(0, String(e))))
      .finally(() => active && setLoading(false))
    return () => {
      active = false
    }
  }, [version])

  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.key === STORAGE_KEY) setDriverId(storedDriverId())
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

  const selectDriver = useCallback((id: number | null) => {
    setDriverId(id)
    writeStorage(STORAGE_KEY, id === null ? null : String(id))
  }, [])

  const createDriver = useCallback(
    async (request: DriverRequest) => {
      const created = await voltpark.createDriver(request)
      setDrivers((list) => [...list, created])
      selectDriver(created.id ?? null)
      return created
    },
    [selectDriver],
  )

  const updateDriver = useCallback(async (id: number, request: DriverRequest) => {
    const updated = await voltpark.updateDriver(id, request)
    setDrivers((list) => list.map((item) => (item.id === id ? updated : item)))
    return updated
  }, [])

  const resolvedDriver = useMemo(() => {
    if (driverId != null) {
      const found = drivers.find((d) => d.id === driverId)
      if (found) return found
    }
    return null
  }, [drivers, driverId])

  const value = useMemo<DriverState>(
    () => ({
      drivers,
      driver: resolvedDriver,
      selectedId: resolvedDriver?.id ?? driverId,
      loading,
      error,
      selectDriver,
      createDriver,
      updateDriver,
      reload: () => {
        setLoading(true)
        setVersion((v) => v + 1)
      },
    }),
    [drivers, resolvedDriver, driverId, loading, error, selectDriver, createDriver, updateDriver],
  )

  return <DriverContext.Provider value={value}>{children}</DriverContext.Provider>
}

export function useDriver(): DriverState {
  const state = useContext(DriverContext)
  if (!state) throw new Error('useDriver must be used inside DriverProvider')
  return state
}
