import { Activity, Building2, MapPin, Zap } from 'lucide-react'
import { PageHeader } from '../components/PageHeader'
import { ErrorState, LoadingState } from '../components/PageState'
import { useAdminOverview } from '../hooks/useAdminOverview'

export function StationsPage() {
  const { data, error, loading, reload } = useAdminOverview()
  const chargers = data?.stations.flatMap((station) => station.chargers) ?? []
  const availableCount = chargers.filter((charger) => charger.status === 'AVAILABLE').length

  return (
    <section>
      <PageHeader title="Stations & bornes" description="Surveillez la disponibilité de vos points de recharge." />
      {loading && <LoadingState />}
      {error && <ErrorState message={error} onRetry={() => void reload()} />}
      {data && !loading && (
        <>
          <div className="stats-grid stats-grid-three">
            <div className="mini-stat"><span className="stat-icon tone-blue"><Building2 size={19} /></span><div><small>Stations</small><strong>{data.stations.length}</strong></div></div>
            <div className="mini-stat"><span className="stat-icon tone-green"><Zap size={19} /></span><div><small>Bornes au total</small><strong>{chargers.length}</strong></div></div>
            <div className="mini-stat"><span className="stat-icon tone-amber"><Activity size={19} /></span><div><small>Bornes disponibles</small><strong>{availableCount}</strong></div></div>
          </div>
          <div className="station-grid">
            {data.stations.map((station) => {
              const available = station.chargers.filter((charger) => charger.status === 'AVAILABLE').length
              return (
                <article className="panel station-card" key={station.id}>
                  <div className="station-card-top"><div className="station-symbol"><Building2 size={20} /></div><span className={`pill ${available ? 'pill-success' : 'pill-warning'}`}>{available} libre{available !== 1 ? 's' : ''}</span></div>
                  <h2>{station.name}</h2>
                  <p className="station-address"><MapPin size={15} />{station.address || 'Adresse non renseignée'}</p>
                  <div className="station-card-footer"><span><Zap size={15} />{station.chargers.length} bornes</span><div className="charger-dots">{station.chargers.slice(0, 10).map((charger) => <span key={charger.id} title={`${charger.id} · ${charger.status}`} className={charger.status === 'AVAILABLE' ? 'charger-available' : 'charger-other'} />)}</div></div>
                  <div className="charger-list">
                    {station.chargers.map((charger) => (
                      <div className="charger-row" key={charger.id}><div><span className={`legend-dot ${charger.status === 'AVAILABLE' ? 'available' : 'occupied'}`} /><strong>{charger.id}</strong></div><span className={`pill ${charger.status === 'AVAILABLE' ? 'pill-success' : 'pill-neutral'}`}>{charger.status === 'AVAILABLE' ? 'Disponible' : charger.status}</span></div>
                    ))}
                    {station.chargers.length === 0 && <p className="empty-inline">Aucune borne enregistrée.</p>}
                  </div>
                </article>
              )
            })}
          </div>
        </>
      )}
    </section>
  )
}
