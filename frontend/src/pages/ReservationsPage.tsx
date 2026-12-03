import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { Link, useSearchParams } from 'react-router'
import { ArrowRight, CalendarDays, Check, Minus, Play } from 'lucide-react'
import { pluralize } from '../lib/plural'
import { ApiError } from '../api/client'
import { voltpark, type Reservation, type Station } from '../api/voltpark'
import { StartErrorBanner, RequireDriver } from '../components/sessionParts'
import { StatusPill } from '../components/StatusPill'
import { Banner, CardSkeleton, EmptyState, ErrorBanner, ICON_STROKE, Metric, MetricStrip, PageHeader } from '../components/ui'
import { powerLabel, sortedChargers } from '../lib/chargers'
import { chargerLabel, formatDate, formatDateTime, formatTime, shortName } from '../lib/format'
import { pageMeta } from '../lib/pages'
import { formatCountdown } from '../lib/simulation'
import { chargerState, chargerStyle, RESERVATION_STYLES } from '../lib/status'
import { useStartSession } from '../lib/useStartSession'
import { canStartReservation } from '../lib/reservations'
import { useCharge } from '../state/ChargeContext'

const DURATIONS = [
  { minutes: 30, label: '30 min' },
  { minutes: 60, label: '1 h' },
  { minutes: 90, label: '1 h 30' },
  { minutes: 120, label: '2 h' },
]

const SLOT_MINUTES = 15
const pad = (n: number) => String(n).padStart(2, '0')
const dayOf = (date: Date) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`

/** Premier creneau possible : dans au moins 10 min, arrondi au quart d'heure, en heure locale. */
function firstSlot(now = Date.now()) {
  const date = new Date(now + 10 * 60_000)
  date.setMinutes(Math.ceil(date.getMinutes() / SLOT_MINUTES) * SLOT_MINUTES, 0, 0)
  return date
}

/** Heures de debut proposees pour un jour : tous les quarts d'heure (a partir du premier creneau aujourd'hui). */
function startTimes(day: string): string[] {
  const first = firstSlot()
  const times: string[] = []
  for (let minutes = 0; minutes < 24 * 60; minutes += SLOT_MINUTES) {
    const time = `${pad(Math.floor(minutes / 60))}:${pad(minutes % 60)}`
    if (new Date(`${day}T${time}`).getTime() >= first.getTime()) times.push(time)
  }
  return times
}

function ReservationForm({ driverId, stations, onCreated }: { driverId: number; stations: Station[]; onCreated: () => void }) {
  const [params] = useSearchParams()
  const initialStation = Number(params.get('station')) || stations.find((s) => s.chargers?.some((c) => c.status === 'AVAILABLE'))?.id || stations[0]?.id
  const [stationId, setStationId] = useState<number | undefined>(initialStation)
  const station = stations.find((s) => s.id === stationId)
  const chargers = station ? sortedChargers(station) : []
  const firstUsable = chargers.find((c) => c.status === 'AVAILABLE') ?? chargers.find((c) => chargerState(c.status) !== 'out')
  const [chargerId, setChargerId] = useState<string>(params.get('charger') ?? firstUsable?.id ?? '')
  const [first] = useState(firstSlot)
  const [day, setDay] = useState(dayOf(first))
  const times = useMemo(() => startTimes(day), [day])
  const [time, setTime] = useState(`${pad(first.getHours())}:${pad(first.getMinutes())}`)
  const [duration, setDuration] = useState(60)
  const [error, setError] = useState<ApiError | null>(null)
  const [saving, setSaving] = useState(false)
  const [created, setCreated] = useState<Reservation | null>(null)
  const chosenTime = times.includes(time) ? time : (times[0] ?? time)

  async function submit(event: FormEvent) {
    event.preventDefault()
    setSaving(true)
    setError(null)
    setCreated(null)
    try {
      const start = new Date(`${day}T${chosenTime}`)
      const end = new Date(start.getTime() + duration * 60_000)
      const reservation = await voltpark.createReservation({
        driverId,
        chargerId,
        startTime: start.toISOString(),
        endTime: end.toISOString(),
      })
      setCreated(reservation)
      onCreated()
    } catch (e) {
      setError(e instanceof ApiError ? e : new ApiError(0, String(e)))
    } finally {
      setSaving(false)
    }
  }

  const fieldError = (...fields: string[]) => {
    const message = fields.map((f) => error?.fieldErrors[f]).find(Boolean)
    return message ? <p className="field__error">{message}</p> : null
  }

  return (
    <form className="reservation-form" onSubmit={submit} noValidate aria-label="Réserver une borne">
      {error && Object.keys(error.fieldErrors).length === 0 && <ErrorBanner error={error} title="Réservation impossible" />}
      {created && (
        <Banner title="Réservation confirmée">
          {chargerLabel(created.chargerId)}, le {formatDateTime(created.startTime)} jusqu’à {formatTime(created.endTime)}. « Démarrer »
          sera possible 15 min avant le créneau, ici et sur la carte.
        </Banner>
      )}

      <div className="reservation-form__grid">
        <label className="field">
          <span className="field__label">Station *</span>
          <select
            className="input"
            value={stationId ?? ''}
            onChange={(e) => {
              const next = stations.find((s) => s.id === Number(e.target.value))
              setStationId(next?.id)
              const list = next ? sortedChargers(next) : []
              setChargerId((list.find((c) => c.status === 'AVAILABLE') ?? list.find((c) => chargerState(c.status) !== 'out'))?.id ?? '')
            }}
          >
            {stations.map((s) => (
              <option key={s.id} value={s.id}>
                {shortName(s.name)}
              </option>
            ))}
          </select>
        </label>

        <label className="field">
          <span className="field__label">Borne *</span>
          <select className="input" value={chargerId} onChange={(e) => setChargerId(e.target.value)}>
            {chargers.map((c) => {
              const state = chargerState(c.status)
              return (
                <option key={c.id} value={c.id} disabled={state === 'out'}>
                  {chargerLabel(c.id)} ({powerLabel(c.maxPowerKw)}){state !== 'available' ? ` · ${chargerStyle(c.status).label.toLowerCase()}` : ''}
                </option>
              )
            })}
          </select>
          {fieldError('chargerId')}
        </label>

        <label className="field">
          <span className="field__label">Date *</span>
          <input className="input" type="date" value={day} min={dayOf(first)} onChange={(e) => setDay(e.target.value)} />
        </label>

        <label className="field">
          <span className="field__label">Heure de début</span>
          <select className="input" value={chosenTime} onChange={(e) => setTime(e.target.value)}>
            {times.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
          {fieldError('startTime')}
        </label>

        <label className="field">
          <span className="field__label">Durée</span>
          <select className="input" value={duration} onChange={(e) => setDuration(Number(e.target.value))}>
            {DURATIONS.map((d) => (
              <option key={d.minutes} value={d.minutes}>
                {d.label}
              </option>
            ))}
          </select>
          {fieldError('endTime')}
        </label>

        <div className="field reservation-form__submit">
          <button type="submit" className="btn btn--primary btn--block" disabled={saving || !chargerId || times.length === 0}>
            {saving ? 'Réservation…' : 'Réserver'}
          </button>
        </div>
      </div>
      {fieldError('driverId')}
    </form>
  )
}

/** Creneau lisible : "14:00 – 15:00", precede de la date si ce n'est pas aujourd'hui. */
function slotLabel(r: Reservation) {
  const today = dayOf(new Date())
  const day = r.startTime ? dayOf(new Date(r.startTime)) : today
  return `${day === today ? '' : `${formatDate(r.startTime)} · `}${formatTime(r.startTime)} – ${formatTime(r.endTime)}`
}

function ReservationTable({ reservations, stations, onChange }: {
  reservations: Reservation[]
  stations: Station[]
  onChange: () => void
}) {
  const { start, busyKey, error: startError } = useStartSession()
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 15_000)
    return () => clearInterval(timer)
  }, [])
  const [cancelError, setCancelError] = useState<ApiError | null>(null)
  const [cancellingId, setCancellingId] = useState<number | null>(null)
  const stationOf = (chargerId?: string) => stations.find((s) => s.chargers?.some((c) => c.id === chargerId))

  const upcoming = reservations
    .filter((r) => r.status === 'CONFIRMED' || r.status === 'ACTIVE')
    .sort((a, b) => (a.startTime ?? '').localeCompare(b.startTime ?? ''))

  async function cancel(reservation: Reservation) {
    if (reservation.id == null) return
    setCancellingId(reservation.id)
    setCancelError(null)
    try {
      await voltpark.cancelReservation(reservation.id) // 204 No Content
      onChange()
    } catch (e) {
      setCancelError(e instanceof ApiError ? e : new ApiError(0, String(e)))
    } finally {
      setCancellingId(null)
    }
  }

  return (
    <section className="reservations__list" aria-labelledby="upcoming-title">
      <h2 className="section-title" id="upcoming-title">
        Prochaines réservations
      </h2>
      <StartErrorBanner error={startError} />
      <ErrorBanner error={cancelError} title="Annulation impossible" />
      {upcoming.length === 0 ? (
        <div className="card">
          <EmptyState
            icon={<CalendarDays size={24} strokeWidth={ICON_STROKE} />}
            title="Aucune réservation à venir"
            text="Choisissez une station, une borne et un créneau pour réserver."
          />
        </div>
      ) : (
        <div className="table-wrap card">
          <table className="table table--reservations">
            <thead>
              <tr>
                <th scope="col">Station</th>
                <th scope="col">Borne</th>
                <th scope="col">Créneau</th>
                <th scope="col">Statut</th>
                <th scope="col">
                  <span className="visually-hidden">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {upcoming.map((r) => {
                const startable = canStartReservation(r, now)
                const startsIn = new Date(r.startTime ?? 0).getTime() - now
                return (
                  <tr key={r.id}>
                    <td className="strong">{shortName(stationOf(r.chargerId)?.name) || '—'}</td>
                    <td title={r.chargerId}>{chargerLabel(r.chargerId)}</td>
                    <td>{slotLabel(r)}</td>
                    <td>
                      <StatusPill style={RESERVATION_STYLES[r.status ?? 'CONFIRMED']} />
                    </td>
                    <td className="num">
                      {r.status === 'CONFIRMED' && (
                        <div className="row-actions">
                          <button
                            type="button"
                            className="btn btn--primary btn--small"
                            onClick={() => start(r.chargerId ?? '', r.id)}
                            disabled={busyKey !== null || !startable}
                            title={startable ? undefined : `Démarrage possible 15 min avant le créneau (${startsIn > 0 ? formatCountdown(startsIn) : 'créneau passé'})`}
                          >
                            <Play size={13} strokeWidth={ICON_STROKE} fill="currentColor" aria-hidden />
                            {busyKey === `reservation-${r.id}` ? 'Démarrage…' : 'Démarrer'}
                          </button>
                          <button
                            type="button"
                            className="btn btn--outline btn--small"
                            onClick={() => cancel(r)}
                            disabled={cancellingId !== null}
                            aria-label={`Annuler la réservation de la ${chargerLabel(r.chargerId).toLowerCase()} du ${formatDateTime(r.startTime)}`}
                          >
                            {cancellingId === r.id ? 'Annulation…' : 'Annuler'}
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
      {upcoming.some((r) => r.status === 'CONFIRMED' && !canStartReservation(r, now)) && (
        <p className="reservations__hint">« Démarrer » devient possible 15 min avant le début du créneau.</p>
      )}
      <Link to="/historique" className="link-button reservations__history">
        Voir l’historique <ArrowRight size={16} strokeWidth={ICON_STROKE} aria-hidden />
      </Link>
    </section>
  )
}

function ReservationSummary({ reservations }: { reservations: Reservation[] }) {
  const count = (...statuses: Array<Reservation['status']>) => reservations.filter((r) => statuses.includes(r.status)).length
  const cancelled = count('CANCELLED', 'EXPIRED')
  return (
    <MetricStrip label="Mes réservations">
      <Metric tone="info" icon={<CalendarDays size={20} strokeWidth={ICON_STROKE} />} label="À venir" value={count('CONFIRMED')} />
      <Metric tone="accent" icon={<Play size={18} strokeWidth={ICON_STROKE} fill="currentColor" />} label="En cours" value={count('ACTIVE')} />
      <Metric tone="success" icon={<Check size={20} strokeWidth={2.25} />} label={pluralize(count('COMPLETED'), 'Terminée')} value={count('COMPLETED')} />
      <Metric tone="neutral" icon={<Minus size={20} strokeWidth={2.25} />} label={pluralize(cancelled, 'Annulée')} value={cancelled} />
    </MetricStrip>
  )
}

export function ReservationsPage() {
  return (
    <>
      <PageHeader title={pageMeta('/reservations').title} subtitle={pageMeta('/reservations').subtitle} />
      <RequireDriver>{(driverId) => <ReservationsContent driverId={driverId} />}</RequireDriver>
    </>
  )
}

function ReservationsContent({ driverId }: { driverId: number }) {
  const { stations, reservations, loaded, refresh } = useCharge()
  if (!loaded) {
    return (
      <div className="stack">
        <CardSkeleton lines={2} />
        <CardSkeleton lines={4} />
      </div>
    )
  }
  if (stations.length === 0) {
    return (
      <Banner tone="danger" title="Impossible de charger les stations">
        Vérifiez que la plateforme est démarrée, puis rechargez la page.
      </Banner>
    )
  }
  const onChange = () => void refresh()
  return (
    <div className="card card--padded reservations">
      <ReservationSummary reservations={reservations} />
      <ReservationForm driverId={driverId} stations={stations} onCreated={onChange} />
      <ReservationTable reservations={reservations} stations={stations} onChange={onChange} />
    </div>
  )
}
