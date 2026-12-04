import { Link } from 'react-router-dom'
import { Metric } from '../components/Metric'
import { PageHeader } from '../components/PageHeader'
import { ErrorState, LoadingState } from '../components/PageState'
import { Qty } from '../components/Qty'
import { Status } from '../components/Status'
import { pluralize } from '../utils/plural'
import { useAdminOverview } from '../hooks/useAdminOverview'
import { formatDate, formatMoney, stationLabel } from '../utils/format'

export function DashboardPage() {
  const { data, error, loading, reload } = useAdminOverview()
  const chargers = (data?.stations ?? []).flatMap((s) => s.chargers)
  const available = chargers.filter((c) => c.status === 'AVAILABLE').length
  const share = chargers.length ? (available / chargers.length) * 100 : 0
  const maxRevenue = Math.max(...(data?.stationInvoices ?? []).map((item) => item.totalAmount), 1)

  return (
    <section>
      <PageHeader title="Vue générale" />
      {loading && <LoadingState />}
      {error && <ErrorState message={error} onRetry={() => void reload()} />}
      {data && !loading && (
        <>
          <div className="metrics">
            <Metric label="Chiffre d’affaires" value={formatMoney(data.metrics.revenue)} />
            <Metric label={pluralize(data.metrics.sessionCount, 'Session')} value={data.metrics.sessionCount} />
            <Metric label={pluralize(data.metrics.driverCount, 'Conducteur')} value={data.metrics.driverCount} />
            <Metric label={pluralize(data.metrics.stationCount, 'Station')} value={data.metrics.stationCount} />
          </div>

          <div className="dashboard-grid">
            <section className="block">
              <div className="block-head">
                <h2>Revenus par station</h2>
                <Link className="text-link" to="/billing">Voir la facturation</Link>
              </div>
              {data.stationInvoices.length === 0 ? (
                <p className="empty-inline">Aucune station à afficher.</p>
              ) : (
                <ul className="revenue-list">
                  {data.stationInvoices
                    .slice()
                    .sort((a, b) => b.totalAmount - a.totalAmount)
                    .map((row) => (
                      <li className="revenue-row" key={row.stationId}>
                        <span className="revenue-name">{stationLabel(row.station, row.city)}</span>
                        <span className="bar-track" aria-hidden><span className="bar-fill" style={{ width: `${(row.totalAmount / maxRevenue) * 100}%` }} /></span>
                        <span className="revenue-amount"><Qty>{formatMoney(row.totalAmount)}</Qty></span>
                      </li>
                    ))}
                </ul>
              )}
            </section>

            <div className="dashboard-side">
              <section className="block">
                <div className="block-head">
                  <h2>État du réseau</h2>
                  <Link className="text-link" to="/stations">Consulter les stations</Link>
                </div>
                <div className="network">
                  <p className="network-figure"><strong>{available}</strong> {pluralize(available, 'borne libre')} <span className="muted">sur {chargers.length}</span></p>
                  <span className="network-bar" aria-hidden><span className="network-bar-free" style={{ width: `${share}%` }} /></span>
                  <dl className="facts">
                    <div><dt><span className="legend-dot available" />{pluralize(available, 'Disponible')}</dt><dd>{available}</dd></div>
                    <div><dt><span className="legend-dot occupied" />Occupées / autres</dt><dd>{chargers.length - available}</dd></div>
                  </dl>
                </div>
              </section>

              <section className="block">
                <div className="block-head">
                  <h2>Conducteurs récemment inscrits</h2>
                  <Link className="text-link" to="/drivers">Tous les conducteurs</Link>
                </div>
                <div className="table-scroll">
                  <table className="data-table recent-table">
                    <thead><tr><th>Conducteur</th><th>Tag</th><th>Compte</th><th className="num">Inscription</th></tr></thead>
                    <tbody>
                      {data.drivers.slice().sort((a, b) => b.id - a.id).slice(0, 5).map((driver) => (
                        <tr key={driver.id}>
                          <td><strong>{driver.name}</strong></td>
                          <td>{driver.badgeId}</td>
                          <td><Status tone={driver.blocked ? 'danger' : 'success'}>{driver.blocked ? 'Bloqué' : 'Actif'}</Status></td>
                          <td className="num muted">{formatDate(driver.createdAt)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            </div>
          </div>
        </>
      )}
    </section>
  )
}
