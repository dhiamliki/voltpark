import { useState } from 'react'
import { Link, useParams } from 'react-router'
import { RotateCw } from 'lucide-react'
import { ApiError } from '../api/client'
import { voltpark, type Invoice, type Station } from '../api/voltpark'
import { StatusPill } from '../components/StatusPill'
import { Banner, Breadcrumbs, BlockSkeleton, ErrorBanner, ICON_STROKE, Qty } from '../components/ui'
import { chargerLabel, formatDateTime, formatDuration, formatKwh, formatKwhMetered, formatMoney, shortName } from '../lib/format'
import { chargeSeconds } from '../lib/stats'
import { INVOICE_STYLES } from '../lib/status'
import { useLoad } from '../lib/useLoad'
import { useCharge } from '../state/ChargeContext'

/** Prix unitaire : celui de la station, sinon deduit du cout et de l'energie de la facture. */
function unitPrice(stationPrice?: number, cost?: number, kwh?: number) {
  if (stationPrice != null) return stationPrice
  return cost != null && kwh ? cost / kwh : null
}

function InvoiceDetail({ invoice, station, onUpdated }: { invoice: Invoice; station?: Station; onUpdated: (invoice: Invoice) => void }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<ApiError | null>(null)
  const pending = invoice.status === 'PENDING_ENERGY'
  const money = (value?: number | null) => (pending ? '—' : formatMoney(value, invoice.currency))

  async function recalculate() {
    if (invoice.id == null) return
    setBusy(true)
    setError(null)
    try {
      onUpdated(await voltpark.recalculateInvoice(invoice.id))
    } catch (e) {
      setError(e instanceof ApiError ? e : new ApiError(0, String(e)))
    } finally {
      setBusy(false)
    }
  }

  const peakPrice = unitPrice(station?.peakPricePerKwh, invoice.peakEnergyCost, invoice.peakKwh)
  const offPeakPrice = unitPrice(station?.offPeakPricePerKwh, invoice.offPeakEnergyCost, invoice.offPeakKwh)

  return (
    <article className="card card--padded invoice" aria-labelledby="invoice-title">
      <header className="invoice__header">
        <div>
          <h2 id="invoice-title">Facture n° {invoice.id}</h2>
          <p className="muted">Émise le {formatDateTime(invoice.issuedAt)}</p>
        </div>
        <StatusPill style={INVOICE_STYLES[invoice.status ?? 'ISSUED']} />
      </header>

      {pending && (
        <Banner
          tone="warning"
          title="Mesures d’énergie en attente"
          actions={
            <button type="button" className="btn btn--primary btn--small" onClick={recalculate} disabled={busy}>
              <RotateCw size={14} strokeWidth={ICON_STROKE} aria-hidden /> {busy ? 'Calcul…' : 'Recalculer'}
            </button>
          }
        >
          Le service de mesure était indisponible à la fin de la charge. Les montants seront calculés dès qu’il répondra.
        </Banner>
      )}
      <ErrorBanner error={error} title="Le recalcul a échoué" />

      <div className="table-wrap">
        <table className="table invoice__lines table--stack">
          <thead>
            <tr>
              <th scope="col">Détail</th>
              <th scope="col" className="num">Quantité</th>
              <th scope="col" className="num">Prix</th>
              <th scope="col" className="num">Montant</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <th scope="row">Énergie heures pleines (HP)</th>
              <td data-label="Quantité" className="num"><Qty>{`${formatKwhMetered(invoice.peakKwh)} kWh`}</Qty></td>
              <td data-label="Prix" className="num"><Qty>{peakPrice == null ? '—' : `${formatMoney(peakPrice, invoice.currency)}/kWh`}</Qty></td>
              <td data-label="Montant" className="num"><Qty>{money(invoice.peakEnergyCost)}</Qty></td>
            </tr>
            <tr>
              <th scope="row">Énergie heures creuses (HC)</th>
              <td data-label="Quantité" className="num"><Qty>{`${formatKwhMetered(invoice.offPeakKwh)} kWh`}</Qty></td>
              <td data-label="Prix" className="num"><Qty>{offPeakPrice == null ? '—' : `${formatMoney(offPeakPrice, invoice.currency)}/kWh`}</Qty></td>
              <td data-label="Montant" className="num"><Qty>{money(invoice.offPeakEnergyCost)}</Qty></td>
            </tr>
            <tr>
              <th scope="row">Frais d’occupation</th>
              <td data-label="Quantité" className="num"><Qty>{`${invoice.idleDurationMinutes ?? 0} min`}</Qty></td>
              <td data-label="Prix" className="num muted">après 15 min</td>
              <td data-label="Montant" className="num"><Qty>{money(invoice.idleFee)}</Qty></td>
            </tr>
          </tbody>
        </table>
      </div>

      <dl className="invoice__total">
        <dt>Total ({formatKwhMetered(invoice.totalEnergyKwh)} kWh)</dt>
        <dd><Qty>{money(invoice.totalAmount)}</Qty></dd>
      </dl>
    </article>
  )
}

/** Session facturee : station, borne, horaires, duree et energie. */
function InvoiceSession({ sessionId, station }: { sessionId?: string; station?: Station }) {
  const session = useLoad(sessionId ? () => voltpark.session(sessionId) : null, `session-${sessionId}`)
  if (!session.data) return <BlockSkeleton lines={5} />
  const s = session.data
  return (
    <aside className="invoice-session" aria-labelledby="invoice-session-title">
      <h3 id="invoice-session-title">Session</h3>
      <dl className="facts">
        <div>
          <dt>Station</dt>
          <dd>{station ? shortName(station.name) : '—'}</dd>
        </div>
        <div>
          <dt>Borne</dt>
          <dd title={s.chargerId}>{chargerLabel(s.chargerId)}</dd>
        </div>
        <div>
          <dt>Début</dt>
          <dd>{formatDateTime(s.startedAt)}</dd>
        </div>
        <div>
          <dt>Fin</dt>
          <dd>{formatDateTime(s.stoppedAt)}</dd>
        </div>
        <div>
          <dt>Durée</dt>
          <dd>{formatDuration(chargeSeconds(s))}</dd>
        </div>
        <div>
          <dt>Énergie</dt>
          <dd><Qty>{`${formatKwh(s.totalEnergyKwh)} kWh`}</Qty></dd>
        </div>
      </dl>
      <Link to="/historique" className="link-button">
        Historique des sessions
      </Link>
    </aside>
  )
}

export function InvoiceDetailPage() {
  const { id } = useParams()
  const invoiceId = Number(id)
  const { sessions, stationOf } = useCharge()
  const { data, error } = useLoad(() => voltpark.invoice(invoiceId), `invoice-${invoiceId}`)
  const [updated, setUpdated] = useState<Invoice | null>(null)
  const invoice = updated?.id === invoiceId ? updated : data
  const chargerId = sessions.find((s) => s.id === invoice?.sessionId)?.chargerId
  const station = stationOf(chargerId)

  return (
    <>
      <Breadcrumbs
        items={[
          { label: 'Historique et factures', to: '/historique?onglet=factures' },
          { label: `Facture n° ${invoiceId}` },
        ]}
      />
      {error ? (
        <ErrorBanner error={error} title="Facture introuvable" />
      ) : !invoice ? (
        <BlockSkeleton lines={6} />
      ) : (
        <div className="invoice-layout">
          <InvoiceDetail invoice={invoice} station={station} onUpdated={setUpdated} />
          <InvoiceSession sessionId={invoice.sessionId} station={station} />
        </div>
      )}
    </>
  )
}
