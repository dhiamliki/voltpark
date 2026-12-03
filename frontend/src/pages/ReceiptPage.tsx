import { useState } from 'react'
import { Link, useParams } from 'react-router'
import { Check, RotateCw } from 'lucide-react'
import { ApiError } from '../api/client'
import { voltpark, type Invoice } from '../api/voltpark'
import { SimulationChip } from '../components/LiveSessionPanel'
import { StatusPill } from '../components/StatusPill'
import { Banner, BlockSkeleton, ErrorBanner, ICON_STROKE, Qty } from '../components/ui'
import { chargerLabel, formatDateTime, formatDuration, formatKwhMetered, formatMoney, shortName } from '../lib/format'
import { chargeSeconds, isSimulated } from '../lib/stats'
import { INVOICE_STYLES } from '../lib/status'
import { useLoad } from '../lib/useLoad'
import { useCharge } from '../state/ChargeContext'

/** Statut de la facture a l'arret : "Emise", ou "En attente d'energie" si les mesures manquaient. */
function receiptStyle(invoice?: Invoice | null) {
  return INVOICE_STYLES[invoice?.status ?? 'ISSUED']
}

/**
 * Charge terminee : ouvert automatiquement apres l'arret. Energie, duree, heures pleines et creuses,
 * frais d'occupation et total, exactement comme la facture calculee par session-service
 * (total = cout HP + cout HC + frais d'occupation), puis "Voir la facture" ou "Retour a la carte".
 */
export function ReceiptPage() {
  const { sessionId = '' } = useParams()
  const { stationOf, refresh } = useCharge()
  const session = useLoad(() => voltpark.session(sessionId), `receipt-session-${sessionId}`)
  const invoiceLoad = useLoad(() => voltpark.sessionInvoice(sessionId), `receipt-invoice-${sessionId}`)
  const [updated, setUpdated] = useState<Invoice | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<ApiError | null>(null)
  const invoice = updated ?? invoiceLoad.data

  async function recalculate() {
    if (invoice?.id == null) return
    setBusy(true)
    setError(null)
    try {
      setUpdated(await voltpark.recalculateInvoice(invoice.id))
      await refresh()
    } catch (e) {
      setError(e instanceof ApiError ? e : new ApiError(0, String(e)))
    } finally {
      setBusy(false)
    }
  }

  const s = session.data
  const station = stationOf(s?.chargerId)
  const pending = invoice?.status === 'PENDING_ENERGY'
  const currency = invoice?.currency
  const amount = (value?: number) => (pending ? '—' : formatMoney(value, currency))

  if (session.error) return <ErrorBanner error={session.error} title="Session introuvable" />
  if (!s) return <BlockSkeleton lines={6} />

  return (
    <div className="receipt-page">
      <article className="card receipt" aria-labelledby="receipt-title">
        <header className="receipt__header">
          <h2 id="receipt-title">
            <Check size={24} strokeWidth={2.5} className="tone-success" aria-hidden /> Charge terminée !
          </h2>
          <p className="muted">
            {station ? shortName(station.name) : '—'} · {chargerLabel(s.chargerId)} · {formatDateTime(s.stoppedAt ?? s.startedAt)}
          </p>
        </header>

        {pending && (
          <Banner
            tone="warning"
            title="Montant en attente d’énergie"
            actions={
              <button type="button" className="btn btn--primary btn--small" onClick={recalculate} disabled={busy}>
                <RotateCw size={14} strokeWidth={ICON_STROKE} aria-hidden /> {busy ? 'Calcul…' : 'Recalculer'}
              </button>
            }
          >
            Le service de mesure d’énergie était indisponible à l’arrêt. La charge est bien terminée et la borne libérée ; le
            montant sera calculé dès que le service répondra.
          </Banner>
        )}
        <ErrorBanner error={error} title="Le recalcul a échoué" />

        <dl className="facts receipt__lines">
          <div>
            <dt>Énergie</dt>
            <dd>
              <Qty>{`${formatKwhMetered(invoice?.totalEnergyKwh ?? s.totalEnergyKwh)} kWh`}</Qty>
            </dd>
          </div>
          <div>
            <dt>
              Durée {isSimulated(s) && <SimulationChip />}
            </dt>
            <dd>{formatDuration(chargeSeconds(s))}</dd>
          </div>
          <div>
            <dt>
              HP ({formatKwhMetered(invoice?.peakKwh)} kWh)
              {station?.peakPricePerKwh != null && <span className="receipt__price">× {formatMoney(station.peakPricePerKwh)}/kWh</span>}
            </dt>
            <dd>
              <Qty>{amount(invoice?.peakEnergyCost)}</Qty>
            </dd>
          </div>
          <div>
            <dt>
              HC ({formatKwhMetered(invoice?.offPeakKwh)} kWh)
              {station?.offPeakPricePerKwh != null && <span className="receipt__price">× {formatMoney(station.offPeakPricePerKwh)}/kWh</span>}
            </dt>
            <dd>
              <Qty>{amount(invoice?.offPeakEnergyCost)}</Qty>
            </dd>
          </div>
          <div>
            <dt>
              Frais d’occupation
              <span className="receipt__price">{invoice?.idleDurationMinutes ?? 0} min, gratuits les 15 premières</span>
            </dt>
            <dd>
              <Qty>{amount(invoice?.idleFee)}</Qty>
            </dd>
          </div>
          {invoice && (
            <div>
              <dt>Facture</dt>
              <dd>
                <StatusPill style={receiptStyle(invoice)} />
              </dd>
            </div>
          )}
          <div className="receipt__total">
            <dt>Total</dt>
            <dd>
              <Qty>{invoice ? amount(invoice.totalAmount) : '—'}</Qty>
            </dd>
          </div>
        </dl>

        <div className="receipt__actions">
          {invoice?.id != null && (
            <Link to={`/factures/${invoice.id}`} className="btn btn--primary">
              Voir la facture
            </Link>
          )}
          <Link to="/carte" className="btn btn--ghost">
            Retour à la carte
          </Link>
        </div>
      </article>
    </div>
  )
}
