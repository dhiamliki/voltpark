import { ArrowUpRight, Building2, CircleDollarSign, UsersRound, Zap } from 'lucide-react'
import { Link } from 'react-router-dom'
import { PageHeader } from '../components/PageHeader'
import { ErrorState, LoadingState } from '../components/PageState'
import { StatCard } from '../components/StatCard'
import { pluralize } from '../utils/plural'
import { useAdminOverview } from '../hooks/useAdminOverview'
import { formatDate, formatMoney, stationLabel } from '../utils/format'

export function DashboardPage() {
  const { data, error, loading, reload } = useAdminOverview()
  const available = (data?.stations ?? []).flatMap((s) => s.chargers).filter((c) => c.status === 'AVAILABLE').length

  return (
    <section>
      <PageHeader
        title="Bonjour, administrateur"
        description="Voici l’activité de votre réseau de recharge en temps réel."
        action={<span className="updated-chip"><span className="status-dot" />Données actualisées</span>}
      />
      {loading && <LoadingState />}
      {error && <ErrorState message={error} onRetry={() => void reload()} />}
      {data && !loading && (
        <>
          <div className="stats-grid">
            <StatCard label={pluralize(data.metrics.driverCount, 'Conducteur')} value={String(data.metrics.driverCount)} detail={pluralize(data.metrics.driverCount, 'Compte enregistré')} icon={UsersRound} tone="green" />
            <StatCard label={pluralize(data.metrics.stationCount, 'Station')} value={String(data.metrics.stationCount)} detail={`${pluralize(data.metrics.stationCount, 'Station')} dans le réseau`} icon={Building2} tone="blue" />
            <StatCard label={pluralize(data.metrics.sessionCount, 'Session')} value={String(data.metrics.sessionCount)} detail={pluralize(data.metrics.sessionCount, 'Session enregistrée')} icon={Zap} tone="amber" />
            <StatCard label="Chiffre d’affaires" value={formatMoney(data.metrics.revenue)} detail="Facturation cumulée" icon={CircleDollarSign} tone="violet" />
          </div>

          <div className="dashboard-grid">
            <article className="panel revenue-panel">
              <div className="panel-heading">
                <div><p className="panel-kicker">PERFORMANCE</p><h2>Revenus par station</h2></div>
                <Link className="text-link" to="/billing">Voir la facturation <ArrowUpRight size={15} /></Link>
              </div>
              {data.stationInvoices.length === 0 ? (
                <p className="empty-inline">Aucune station à afficher.</p>
              ) : (
                <div className="revenue-list">
                  {data.stationInvoices
                    .slice()
                    .sort((a, b) => b.totalAmount - a.totalAmount)
                    .map((row) => {
                      const max = Math.max(...data.stationInvoices.map((item) => item.totalAmount), 1)
                      return (
                        <div className="revenue-row" key={row.stationId}>
                          <div className="revenue-label"><strong>{stationLabel(row.station, row.city)}</strong><span>{formatMoney(row.totalAmount)}</span></div>
                          <div className="progress-track"><div className="progress-fill" style={{ width: `${Math.max((row.totalAmount / max) * 100, 2)}%` }} /></div>
                        </div>
                      )
                    })}
                </div>
              )}
            </article>

            <article className="panel status-panel">
              <div className="panel-heading"><div><p className="panel-kicker">DISPONIBILITÉ</p><h2>État du réseau</h2></div></div>
              <div className="network-summary">
                <div className="network-ring"><Zap size={25} /><strong>{available}</strong><span>{pluralize(available, 'borne libre')}</span></div>
                <div className="network-breakdown">
                  <div><span className="legend-dot available" /><span>{pluralize(available, 'Disponible')}</span><strong>{available}</strong></div>
                  <div><span className="legend-dot occupied" /><span>Occupées / autres</span><strong>{data.stations.reduce((total, station) => total + station.chargers.filter((charger) => charger.status !== 'AVAILABLE').length, 0)}</strong></div>
                  <Link className="text-link" to="/stations">Consulter les stations <ArrowUpRight size={15} /></Link>
                </div>
              </div>
            </article>
          </div>

          <article className="panel table-panel">
            <div className="panel-heading">
              <div><p className="panel-kicker">RÉSEAU</p><h2>Conducteurs récemment inscrits</h2></div>
              <Link className="text-link" to="/drivers">Tous les conducteurs <ArrowUpRight size={15} /></Link>
            </div>
            <div className="table-scroll">
              <table className="data-table">
                <thead><tr><th>Conducteur</th><th>Référence tag</th><th>Compte</th><th>Inscription</th></tr></thead>
                <tbody>
                  {data.drivers.slice().sort((a, b) => b.id - a.id).slice(0, 5).map((driver) => (
                    <tr key={driver.id}>
                      <td><div className="person-cell"><div className="person-avatar">{driver.name.slice(0, 1).toUpperCase()}</div><div><strong>{driver.name}</strong><span>{driver.email}</span></div></div></td>
                      <td><code className="tag-code">{driver.badgeId}</code></td>
                      <td><span className={`pill ${driver.blocked ? 'pill-danger' : 'pill-success'}`}>{driver.blocked ? 'Bloqué' : 'Actif'}</span></td>
                      <td className="muted-cell">{formatDate(driver.createdAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </article>
        </>
      )}
    </section>
  )
}
