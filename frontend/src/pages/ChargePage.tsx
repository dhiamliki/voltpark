import { Link } from 'react-router'
import { LiveSessionPanel } from '../components/LiveSessionPanel'
import { PendingSessionPanel } from '../components/PendingSessionPanel'
import { RequireDriver } from '../components/sessionParts'
import { BlockSkeleton, EmptyState, PageHeader } from '../components/ui'
import { pageMeta } from '../lib/pages'
import { useCharge } from '../state/ChargeContext'

function ChargeContent() {
  const { current, loaded } = useCharge()
  if (!loaded) return <BlockSkeleton lines={5} />
  if (current?.status === 'ACTIVE') return <LiveSessionPanel session={current} />
  if (current?.status === 'PENDING_START') return <PendingSessionPanel session={current} />
  return (
    <EmptyState
      title="Aucune charge en cours"
      text="Sur la carte, touchez une station puis « Charger maintenant » à côté d’une borne disponible."
      action={
        <div className="empty__actions">
          <Link to="/carte" className="btn btn--primary">
            Trouver une borne
          </Link>
          <Link to="/reservations" className="btn btn--ghost">
            Mes réservations
          </Link>
        </div>
      }
    />
  )
}

/** Ma charge : la charge en cours en direct, un demarrage en attente, ou comment en lancer une. */
export function ChargePage() {
  const meta = pageMeta('/charge')
  return (
    <div className="charge-page">
      <PageHeader title={meta.title} />
      <RequireDriver>{() => <ChargeContent />}</RequireDriver>
    </div>
  )
}
