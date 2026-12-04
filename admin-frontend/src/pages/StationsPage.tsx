import { useState } from 'react'
import { X } from 'lucide-react'
import { Metric } from '../components/Metric'
import { PageHeader } from '../components/PageHeader'
import { ErrorState, LoadingState } from '../components/PageState'
import { Qty } from '../components/Qty'
import { ResourceActions, ResourceDialog, type DialogState } from '../components/ResourceDialogs'
import { Status } from '../components/Status'
import { counted, pluralize } from '../utils/plural'
import { useAdminOverview } from '../hooks/useAdminOverview'
import type { Charger, Station } from '../types'

const STATUS_LABELS: Record<string, string> = {
  AVAILABLE: 'Disponible', OCCUPIED: 'Occupée', CHARGING: 'En charge', FAULTED: 'En panne', UNAVAILABLE: 'Hors service',
}

const chargerTone = (status: string) =>
  status === 'AVAILABLE' ? 'success' : status === 'OCCUPIED' || status === 'CHARGING' ? 'warning' : 'danger'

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
      <PageHeader title="Stations & bornes" />
      {done && <div className="notice notice-success" role="status">{done}<button className="notice-close" onClick={() => setDone(null)} aria-label="Fermer"><X size={16} /></button></div>}
      {loading && <LoadingState />}
      {error && <ErrorState message={error} onRetry={() => void reload()} />}
      {data && !loading && (
        <>
          <div className="metrics">
            <Metric label={pluralize(data.stations.length, 'Station')} value={data.stations.length} />
            <Metric label={`${pluralize(chargers.length, 'Borne')} au total`} value={chargers.length} />
            <Metric label={pluralize(availableCount, 'Borne disponible')} value={availableCount} />
          </div>
          <div className="table-scroll">
            <table className="data-table station-table">
              <thead><tr><th>Borne</th><th>Connecteur</th><th className="num">Puissance</th><th>Statut</th><th className="num">Actions</th></tr></thead>
              {data.stations.map((station) => {
                const available = station.chargers.filter((charger) => charger.status === 'AVAILABLE').length
                return (
                  <tbody key={station.id}>
                    <tr className="station-row">
                      <th scope="rowgroup" colSpan={3}>{station.name}<span className="cell-sub">{station.address || 'Adresse non renseignée'}</span></th>
                      <td>{counted(available, 'libre')} <span className="muted">sur {station.chargers.length}</span></td>
                      <td className="num"><div className="row-actions"><ResourceActions label={`la station ${station.name}`} onEdit={() => setDialog(editStation(station))} onDelete={() => setDialog({ kind: 'delete', resource: 'stations', id: station.id, title: station.name })} /></div></td>
                    </tr>
                    {station.chargers.map((charger) => (
                      <tr key={charger.id}>
                        <td>{charger.id}</td>
                        <td>{charger.connectorType ?? '—'}</td>
                        <td className="num"><Qty>{`${charger.maxPowerKw ?? '—'} kW`}</Qty></td>
                        <td><Status tone={chargerTone(charger.status)}>{STATUS_LABELS[charger.status] ?? charger.status}</Status></td>
                        <td className="num"><div className="row-actions"><ResourceActions label={charger.id} onEdit={() => setDialog(editCharger(charger))} onDelete={() => setDialog({ kind: 'delete', resource: 'chargers', id: charger.id, title: charger.id })} /></div></td>
                      </tr>
                    ))}
                    {station.chargers.length === 0 && <tr><td className="muted" colSpan={5}>Aucune borne enregistrée.</td></tr>}
                  </tbody>
                )
              })}
            </table>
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
