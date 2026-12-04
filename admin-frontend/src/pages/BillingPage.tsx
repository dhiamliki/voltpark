import { Metric } from '../components/Metric'
import { PageHeader } from '../components/PageHeader'
import { ErrorState, LoadingState } from '../components/PageState'
import { Qty } from '../components/Qty'
import { Status } from '../components/Status'
import { pluralize } from '../utils/plural'
import { useAdminOverview } from '../hooks/useAdminOverview'
import { formatDate, formatMoney, stationLabel } from '../utils/format'

export function BillingPage() {
  const { data, error, loading, reload } = useAdminOverview()
  const driversById = new Map((data?.drivers ?? []).map((driver) => [driver.id, driver]))
  const stationByCharger = new Map(
    (data?.stations ?? []).flatMap((station) => station.chargers.map((charger) => [charger.id, station.id] as const)),
  )
  const chargerBySession = new Map((data?.sessions ?? []).map((session) => [session.id, session.chargerId]))
  const invoiceCountsByStation = new Map<number, number>()

  for (const invoice of data?.invoices ?? []) {
    const chargerId = chargerBySession.get(invoice.sessionId)
    const station = chargerId ? stationByCharger.get(chargerId) : undefined
    if (station != null) invoiceCountsByStation.set(station, (invoiceCountsByStation.get(station) ?? 0) + 1)
  }

  return (
    <section>
      <PageHeader title="Facturation" />
      {loading && <LoadingState />}
      {error && <ErrorState message={error} onRetry={() => void reload()} />}
      {data && !loading && (
        <>
          <div className="metrics">
            <Metric label="Revenu total" value={formatMoney(data.metrics.revenue)} />
            <Metric label={pluralize(data.invoices.length, 'Facture')} value={data.invoices.length} />
          </div>
          <section className="block">
            <div className="block-head"><h2>Revenus cumulés par station</h2></div>
            <div className="table-scroll"><table className="data-table wrap-table"><thead><tr><th>Station</th><th className="num">Factures</th><th className="num">Montant total</th></tr></thead><tbody>
              {data.stationInvoices.map((row) => {
                return <tr key={row.stationId}><td><strong>{stationLabel(row.station, row.city)}</strong></td><td className="num">{invoiceCountsByStation.get(row.stationId) ?? 0}</td><td className="num strong"><Qty>{formatMoney(row.totalAmount)}</Qty></td></tr>
              })}
              {data.stationInvoices.length === 0 && <tr><td className="empty-cell" colSpan={3}>Aucune facture par station.</td></tr>}
            </tbody></table></div>
          </section>
          <section className="block">
            <div className="block-head"><h2>Dernières factures</h2></div>
            <div className="table-scroll"><table className="data-table stack-table"><thead><tr><th>Facture</th><th>Conducteur</th><th>Session</th><th>Date</th><th>Statut</th><th className="num">Montant</th></tr></thead><tbody>
              {data.invoices.slice().sort((a, b) => b.id - a.id).map((invoice) => {
                const driver = driversById.get(invoice.driverId)
                return <tr key={invoice.id}><td><strong>#{invoice.id}</strong></td><td data-label="Conducteur">{driver?.name ?? `Conducteur ${invoice.driverId}`}</td><td data-label="Session"><code>{invoice.sessionId.slice(0, 8)}</code></td><td data-label="Date" className="muted">{formatDate(invoice.issuedAt)}</td><td data-label="Statut"><Status tone={invoice.status === 'ISSUED' ? 'success' : 'warning'}>{invoice.status === 'ISSUED' ? 'Émise' : invoice.status}</Status></td><td data-label="Montant" className="num strong"><Qty>{formatMoney(invoice.totalAmount)}</Qty></td></tr>
              })}
              {data.invoices.length === 0 && <tr><td className="empty-cell" colSpan={6}>Aucune facture enregistrée.</td></tr>}
            </tbody></table></div>
          </section>
        </>
      )}
    </section>
  )
}
