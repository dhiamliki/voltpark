import { useState } from 'react'
import { Link, useParams } from 'react-router'
import { Check, FileText, RotateCw } from 'lucide-react'
import { ApiError } from '../api/client'
import { voltpark, type Invoice } from '../api/voltpark'
import { Leaf } from '../components/Illustrations'
import { SimulationChip } from '../components/LiveSessionPanel'
import { StatusPill } from '../components/StatusPill'
import { Banner, CardSkeleton, ErrorBanner, ICON_STROKE } from '../components/ui'
import { chargerLabel, formatDateTime, formatDuration, formatKwhMetered, formatMoney, shortName } from '../lib/format'
import { chargeSeconds, isSimulated } from '../lib/stats'
import { INVOICE_STYLES } from '../lib/status'
import { useLoad } from '../lib/useLoad'
import { useCharge } from '../state/ChargeContext'

/**
 * Statut affiche sur le recapitulatif : "Emise" ou "En attente d'energie".
 * Il n'y a pas de paiement dans l'application : jamais "Payee" ici.
 */
function receiptStyle(invoice?: Invoice | null) {
  return invoice?.status === 'PENDING_ENERGY' ? INVOICE_STYLES.PENDING_ENERGY : INVOICE_STYLES.ISSUED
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
  if (!s) return <CardSkeleton lines={6} />

  return (
    <div className="receipt-page">
      <article className="card receipt" aria-labelledby="receipt-title">
        <Leaf className="receipt__leaf receipt__leaf--left" />
        <Leaf className="receipt__leaf receipt__leaf--right" />
        <span className="receipt__check" aria-hidden>
          <Check size={36} strokeWidth={3} />
        </span>
        <h2 id="receipt-title">Charge terminée !</h2>
        <p className="receipt__thanks">Merci d’avoir utilisé VoltPark</p>
        <p className="receipt__where">
          {station ? shortName(station.name) : '—'} · {chargerLabel(s.chargerId)} · {formatDateTime(s.stoppedAt ?? s.startedAt)}
        </p>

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

        <dl className="receipt__lines">
          <div>
            <dt>Énergie</dt>
            <dd>{formatKwhMetered(invoice?.totalEnergyKwh ?? s.totalEnergyKwh)} kWh</dd>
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
            <dd>{amount(invoice?.peakEnergyCost)}</dd>
          </div>
          <div>
            <dt>
              HC ({formatKwhMetered(invoice?.offPeakKwh)} kWh)
              {station?.offPeakPricePerKwh != null && <span className="receipt__price">× {formatMoney(station.offPeakPricePerKwh)}/kWh</span>}
            </dt>
            <dd>{amount(invoice?.offPeakEnergyCost)}</dd>
          </div>
          <div>
            <dt>
              Frais d’occupation
              <span className="receipt__price">{invoice?.idleDurationMinutes ?? 0} min, gratuits les 15 premières</span>
            </dt>
            <dd>{amount(invoice?.idleFee)}</dd>
          </div>
          <div className="receipt__total">
            <dt>Total</dt>
            <dd>{invoice ? amount(invoice.totalAmount) : '—'}</dd>
          </div>
        </dl>

        {invoice && (
          <div className="receipt__status">
            <StatusPill style={receiptStyle(invoice)} />
          </div>
        )}

        <div className="receipt__actions">
          {invoice?.id != null && (
            <Link to={`/factures/${invoice.id}`} className="btn btn--primary btn--block">
              <FileText size={16} strokeWidth={ICON_STROKE} aria-hidden /> Voir la facture
            </Link>
          )}
          <Link to="/" className="btn btn--outline btn--block">
            Retour à la carte
          </Link>
        </div>
      </article>
    </div>
  )
}
