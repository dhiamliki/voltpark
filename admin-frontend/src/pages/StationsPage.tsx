import { useState } from 'react'
import { Activity, Building2, MapPin, Zap } from 'lucide-react'
import { PageHeader } from '../components/PageHeader'
import { ErrorState, LoadingState } from '../components/PageState'
import { ResourceActions, ResourceDialog, type DialogState } from '../components/ResourceDialogs'
import { counted, pluralize } from '../utils/plural'
import { useAdminOverview } from '../hooks/useAdminOverview'
import type { Charger, Station } from '../types'

const STATUS_LABELS: Record<string, string> = {
  AVAILABLE: 'Disponible', OCCUPIED: 'Occupée', CHARGING: 'En charge', FAULTED: 'En panne', UNAVAILABLE: 'Hors service',
}

const editStation = (s: Station): DialogState => ({
  kind: 'edit', resource: 'stations', id: s.id, title: s.name,
  fields: [
    { name: 'name', label: 'Nom', value: s.name, required: true },
    { name: 'address', label: 'Adresse', value: s.address },
    { name: 'city', label: 'Ville', value: s.city },
    { name: 'latitude', label: 'Latitude', value: s.latitude, type: 'number' },
    { name: 'longitude', label: 'Longitude', value: s.longitude, type: 'number' },
    { name: 'pricePerKwh', label: 'Prix de base (DT/kWh)', value: s.pricePerKwh, type: 'number' },
    { name: 'peakPricePerKwh', label: 'Heures pleines (DT/kWh)', value: s.peakPricePerKwh, type: 'number' },
    { name: 'offPeakPricePerKwh', label: 'Heures creuses (DT/kWh)', value: s.offPeakPricePerKwh, type: 'number' },
    { name: 'idleFeePerMinute', label: 'Occupation (DT/min)', value: s.idleFeePerMinute, type: 'number' },
  ],
})

const editCharger = (c: Charger): DialogState => ({
  kind: 'edit', resource: 'chargers', id: c.id, title: c.id,
  fields: [
    { name: 'maxPowerKw', label: 'Puissance (kW)', value: c.maxPowerKw, type: 'number' },
    { name: 'connectorType', label: 'Connecteur', value: c.connectorType },
    {
      name: 'status', label: 'Statut', value: c.status,
      options: [
        // statut actuel gere par la borne : le laisser ne change rien
        ...(c.status === 'AVAILABLE' ? [] : [{ value: c.status, label: `${STATUS_LABELS[c.status] ?? c.status} (actuel)` }]),
        { value: 'AVAILABLE', label: 'Disponible' },
        ...(c.status === 'UNAVAILABLE' ? [] : [{ value: 'OUT_OF_SERVICE', label: 'Hors service' }]),
      ],
    },
  ],
})

export function StationsPage() {
  const { data, error, loading, reload } = useAdminOverview()
  const [dialog, setDialog] = useState<DialogState | null>(null)
  const [done, setDone] = useState<string | null>(null)
  const chargers = data?.stations.flatMap((station) => station.chargers) ?? []
  const availableCount = chargers.filter((charger) => charger.status === 'AVAILABLE').length

  return (
    <section>
      <PageHeader title="Stations & bornes" description="Surveillez la disponibilité de vos points de recharge." />
      {done && <div className="notice notice-success" role="status">{done}<button className="notice-close" onClick={() => setDone(null)} aria-label="Fermer">×</button></div>}
      {loading && <LoadingState />}
      {error && <ErrorState message={error} onRetry={() => void reload()} />}
      {data && !loading && (
        <>
          <div className="stats-grid stats-grid-three">
            <div className="mini-stat"><span className="stat-icon tone-blue"><Building2 size={19} /></span><div><small>{pluralize(data.stations.length, 'Station')}</small><strong>{data.stations.length}</strong></div></div>
            <div className="mini-stat"><span className="stat-icon tone-green"><Zap size={19} /></span><div><small>{pluralize(chargers.length, 'Borne')} au total</small><strong>{chargers.length}</strong></div></div>
            <div className="mini-stat"><span className="stat-icon tone-amber"><Activity size={19} /></span><div><small>{pluralize(availableCount, 'Borne disponible')}</small><strong>{availableCount}</strong></div></div>
          </div>
          <div className="station-grid">
            {data.stations.map((station) => {
              const available = station.chargers.filter((charger) => charger.status === 'AVAILABLE').length
              return (
                <article className="panel station-card" key={station.id}>
                  <div className="station-card-top"><div className="station-symbol"><Building2 size={20} /></div><span className={`pill ${available ? 'pill-success' : 'pill-warning'}`}>{counted(available, 'libre')}</span></div>
                  <h2>{station.name}</h2>
                  <div className="row-actions"><ResourceActions label={`la station ${station.name}`} onEdit={() => setDialog(editStation(station))} onDelete={() => setDialog({ kind: 'delete', resource: 'stations', id: station.id, title: station.name })} /></div>
                  <p className="station-address"><MapPin size={15} />{station.address || 'Adresse non renseignée'}</p>
                  <div className="station-card-footer"><span><Zap size={15} />{counted(station.chargers.length, 'borne')}</span><div className="charger-dots">{station.chargers.slice(0, 10).map((charger) => <span key={charger.id} title={`${charger.id} · ${charger.status}`} className={charger.status === 'AVAILABLE' ? 'charger-available' : 'charger-other'} />)}</div></div>
                  <div className="charger-list">
                    {station.chargers.map((charger) => (
                      <div className="charger-row" key={charger.id}><div><span className={`legend-dot ${charger.status === 'AVAILABLE' ? 'available' : 'occupied'}`} /><strong>{charger.id}</strong></div><div className="row-actions"><span className={`pill ${charger.status === 'AVAILABLE' ? 'pill-success' : 'pill-neutral'}`}>{STATUS_LABELS[charger.status] ?? charger.status}</span><ResourceActions label={charger.id} onEdit={() => setDialog(editCharger(charger))} onDelete={() => setDialog({ kind: 'delete', resource: 'chargers', id: charger.id, title: charger.id })} /></div></div>
                    ))}
                    {station.chargers.length === 0 && <p className="empty-inline">Aucune borne enregistrée.</p>}
                  </div>
                </article>
              )
            })}
          </div>
        </>
      )}
      {dialog && (
        <ResourceDialog
          state={dialog}
          onClose={() => setDialog(null)}
          onDone={(text) => { setDialog(null); setDone(text); void reload() }}
        />
      )}
    </section>
  )
}
