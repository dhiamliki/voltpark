import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { ApiError } from '../api/client'
import { voltpark, type Invoice, type Reservation, type Session, type Station } from '../api/voltpark'
import { useLiveSession, type LiveView } from '../lib/useLiveSession'
import { useDriver } from './DriverContext'

/** Frequence de rafraichissement : rapide pendant une charge, plus lente sinon. */
const FAST_POLL_MS = 5_000
const SLOW_POLL_MS = 20_000
const CHANNEL = 'voltpark'

/**
 * Etat partage par toutes les pages : stations, bornes, charge en cours (ACTIVE ou PENDING_START),
 * reservations et factures. Charge directement sans authentification requise.
 */
interface ChargeState {
  /** charge en cours ou en attente de demarrage, sinon null */
  current: Session | null
  sessions: Session[]
  reservations: Reservation[]
  invoices: Invoice[]
  stations: Station[]
  loaded: boolean
  stationsError: ApiError | null
  /** mesures en direct ; la puissance ne depasse jamais la puissance max de la borne */
  live: LiveView
  /** recharge tout ; a appeler apres une action (demarrage, arret, reservation...) */
  refresh: () => Promise<void>
  stationOf: (chargerId?: string) => Station | undefined
}

const ChargeContext = createContext<ChargeState | null>(null)

function byStartDesc(a: Session, b: Session) {
  return (b.startedAt ?? '').localeCompare(a.startedAt ?? '')
}

export function ChargeProvider({ children }: { children: ReactNode }) {
  const { selectedId } = useDriver()
  const [data, setData] = useState<{ sessions: Session[]; reservations: Reservation[]; invoices: Invoice[] }>({
    sessions: [],
    reservations: [],
    invoices: [],
  })
  const [stations, setStations] = useState<Station[]>([])
  const [stationsError, setStationsError] = useState<ApiError | null>(null)
  const [loaded, setLoaded] = useState(false)
  const channel = useRef<BroadcastChannel | null>(null)

  const load = useCallback(async () => {
    const [stationResult, activityResult] = await Promise.all([
      voltpark
        .stations()
        .then((list) => ({ ok: true as const, list }))
        .catch((err: unknown) => ({
          ok: false as const,
          error: err instanceof ApiError ? err : new ApiError(0, String(err)),
        })),
      selectedId == null
        ? Promise.resolve([[], [], []] as [Session[], Reservation[], Invoice[]])
        : Promise.all([voltpark.sessions(selectedId), voltpark.reservations(selectedId), voltpark.invoices(selectedId)]).catch(() => null),
    ])

    if (stationResult.ok) {
      setStations(stationResult.list)
      setStationsError(null)
    } else {
      setStationsError(stationResult.error)
    }

    if (activityResult) {
      const [sessions, reservations, invoices] = activityResult
      setData({ sessions: [...sessions].sort(byStartDesc), reservations, invoices })
    }
    setLoaded(true)
  }, [selectedId])

  const refresh = useCallback(async () => {
    await load()
    channel.current?.postMessage('changed')
  }, [load])

  useEffect(() => {
    void load()
  }, [load])

  // autres onglets : rechargement quand l'un d'eux signale une action
  useEffect(() => {
    if (typeof BroadcastChannel === 'undefined') return
    const bc = new BroadcastChannel(CHANNEL)
    bc.onmessage = () => void load()
    channel.current = bc
    return () => {
      bc.close()
      channel.current = null
    }
  }, [load])

  const current =
    data.sessions.find((s) => s.status === 'ACTIVE') ??
    data.sessions.find((s) => s.status === 'PENDING_START') ??
    null

  // rafraichissement regulier et au retour sur l'onglet
  useEffect(() => {
    const timer = setInterval(() => {
      if (document.visibilityState === 'visible') void load()
    }, current ? FAST_POLL_MS : SLOW_POLL_MS)
    const onVisible = () => document.visibilityState === 'visible' && void load()
    document.addEventListener('visibilitychange', onVisible)
    window.addEventListener('focus', onVisible)
    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', onVisible)
      window.removeEventListener('focus', onVisible)
    }
  }, [load, current])

  // un seul flux SSE pour toute l'application (barre de charge, carte, Ma charge)
  const rawLive = useLiveSession(current?.status === 'ACTIVE' ? (current.id ?? null) : null)

  const stationOf = useCallback(
    (chargerId?: string) => stations.find((s) => s.chargers?.some((c) => c.id === chargerId)),
    [stations],
  )

  const maxKw = stationOf(current?.chargerId)?.chargers?.find((c) => c.id === current?.chargerId)?.maxPowerKw
  const live = useMemo<LiveView>(() => {
    if (!maxKw) return rawLive
    const cap = (kw: number) => Math.min(kw, maxKw)
    return {
      ...rawLive,
      latest: rawLive.latest ? { ...rawLive.latest, powerKw: cap(rawLive.latest.powerKw ?? 0) } : null,
      points: rawLive.points.map(cap),
    }
  }, [rawLive, maxKw])

  const value = useMemo<ChargeState>(
    () => ({
      current,
      sessions: data.sessions,
      reservations: data.reservations,
      invoices: data.invoices,
      stations,
      loaded,
      stationsError,
      live,
      refresh,
      stationOf,
    }),
    [current, data.sessions, data.reservations, data.invoices, stations, loaded, stationsError, live, refresh, stationOf],
  )

  return <ChargeContext.Provider value={value}>{children}</ChargeContext.Provider>
}

export function useCharge(): ChargeState {
  const state = useContext(ChargeContext)
  if (!state) throw new Error('useCharge must be used inside ChargeProvider')
  return state
}
