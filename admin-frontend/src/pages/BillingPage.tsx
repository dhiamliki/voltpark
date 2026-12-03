import { ArrowDownToLine, CircleDollarSign, FileText } from 'lucide-react'
import { PageHeader } from '../components/PageHeader'
import { ErrorState, LoadingState } from '../components/PageState'
import { useAdminOverview } from '../hooks/useAdminOverview'
import { formatDate, formatMoney } from '../utils/format'

export function BillingPage() {
  const { data, error, loading, reload } = useAdminOverview()
  const driversById = new Map((data?.drivers ?? []).map((driver) => [driver.id, driver]))

  return (
    <section>
      <PageHeader title="Facturation" description="Consultez les factures émises et les revenus par station." />
      {loading && <LoadingState />}
      {error && <ErrorState message={error} onRetry={() => void reload()} />}
      {data && !loading && (
        <>
          <div className="billing-highlight">
            <div className="billing-highlight-icon"><CircleDollarSign size={23} /></div>
            <div><span>Revenu total</span><strong>{formatMoney(data.metrics.revenue)}</strong><small>Sur {data.invoices.length} facture{data.invoices.length !== 1 ? 's' : ''}</small></div>
            <div className="billing-highlight-side"><FileText size={17} />Montants en dinars tunisiens</div>
          </div>
          <article className="panel table-panel">
            <div className="panel-heading"><div><p className="panel-kicker">PAR STATION</p><h2>Revenus cumulés</h2></div></div>
            <div className="table-scroll"><table className="data-table"><thead><tr><th>Station</th><th>Factures</th><th>Montant total</th></tr></thead><tbody>
              {data.stationInvoices.map((row) => {
                const count = data.invoices.filter((invoice) => data.sessions.find((session) => session.id === invoice.sessionId)?.chargerId && data.stations.find((station) => station.name === row.station)?.chargers.some((charger) => charger.id === data.sessions.find((session) => session.id === invoice.sessionId)?.chargerId)).length
                return <tr key={row.station}><td><strong>{row.station}</strong></td><td>{count}</td><td className="amount-cell">{formatMoney(row.totalAmount)}</td></tr>
              })}
              {data.stationInvoices.length === 0 && <tr><td className="empty-cell" colSpan={3}>Aucune facture par station.</td></tr>}
            </tbody></table></div>
          </article>
          <article className="panel table-panel invoice-panel">
            <div className="panel-heading"><div><p className="panel-kicker">DÉTAIL</p><h2>Dernières factures</h2></div><button className="button button-secondary button-small" disabled><ArrowDownToLine size={15} />Exporter</button></div>
            <div className="table-scroll"><table className="data-table"><thead><tr><th>Facture</th><th>Conducteur</th><th>Session</th><th>Date</th><th>Statut</th><th>Montant</th></tr></thead><tbody>
              {data.invoices.slice().sort((a, b) => b.id - a.id).map((invoice) => {
                const driver = driversById.get(invoice.driverId)
                return <tr key={invoice.id}><td><strong>#{invoice.id}</strong></td><td>{driver?.name ?? `Conducteur ${invoice.driverId}`}</td><td><code className="session-code">{invoice.sessionId.slice(0, 8)}</code></td><td className="muted-cell">{formatDate(invoice.issuedAt)}</td><td><span className={`pill ${invoice.status === 'ISSUED' ? 'pill-success' : 'pill-warning'}`}>{invoice.status === 'ISSUED' ? 'Émise' : invoice.status}</span></td><td className="amount-cell">{formatMoney(invoice.totalAmount)}</td></tr>
              })}
              {data.invoices.length === 0 && <tr><td className="empty-cell" colSpan={6}>Aucune facture enregistrée.</td></tr>}
            </tbody></table></div>
          </article>
        </>
      )}
    </section>
  )
}
