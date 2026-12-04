import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { AlertCircle, AlertTriangle, ChevronRight, Info } from 'lucide-react'
import type { ApiError } from '../api/client'

export const ICON_STROKE = 1.75

type BannerTone = 'info' | 'warning' | 'danger'

/** Bandeau d'information, d'avertissement ou d'erreur. */
export function Banner({ tone = 'info', title, children, actions, requestId }: {
  tone?: BannerTone
  title?: string
  children?: ReactNode
  actions?: ReactNode
  requestId?: string
}) {
  const Icon = tone === 'danger' ? AlertCircle : tone === 'warning' ? AlertTriangle : Info
  return (
    <div className={`banner banner--${tone}`} role={tone === 'danger' ? 'alert' : 'status'}>
      <Icon size={18} strokeWidth={ICON_STROKE} className="banner__icon" aria-hidden />
      <div className="banner__body">
        {title && <p className="banner__title">{title}</p>}
        {children && <div className="banner__text">{children}</div>}
        {requestId && <p className="banner__ref">Réf. {requestId.slice(0, 8)}</p>}
        {actions && <div className="banner__actions">{actions}</div>}
      </div>
    </div>
  )
}

/** Erreur d'API : message lisible + reference X-Request-Id pour retrouver la requete dans les logs. */
export function ErrorBanner({ error, title, actions }: { error: ApiError | null; title?: string; actions?: ReactNode }) {
  if (!error) return null
  return (
    <Banner tone="danger" title={title ?? error.message} requestId={error.requestId} actions={actions}>
      {title ? error.message : null}
    </Banner>
  )
}

export function Skeleton({ width = '100%', height = 16, radius }: { width?: number | string; height?: number | string; radius?: number }) {
  return <span className="skeleton" style={{ width, height, borderRadius: radius }} aria-hidden />
}

/** Chargement d'un bloc de texte (fiche, facture, recapitulatif). */
export function BlockSkeleton({ lines = 3 }: { lines?: number }) {
  return (
    <div className="skeleton-block" aria-busy="true" aria-label="Chargement">
      <Skeleton width="45%" height={24} />
      {Array.from({ length: lines }, (_, i) => (
        <Skeleton key={i} width={`${90 - i * 10}%`} />
      ))}
    </div>
  )
}

/** Chargement d'une page de donnees : la bande d'indicateurs puis les lignes du tableau, a leur place. */
export function DataSkeleton({ rows = 6 }: { rows?: number }) {
  return (
    <div className="stack" aria-busy="true" aria-label="Chargement">
      <div className="skeleton-metrics">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="skeleton-block">
            <Skeleton width="50%" height={12} />
            <Skeleton width="70%" height={28} />
          </div>
        ))}
      </div>
      <div>
        {Array.from({ length: rows }, (_, i) => (
          <div key={i} className="skeleton-row">
            <Skeleton width="80%" />
            <Skeleton width={`${70 - (i % 3) * 12}%`} />
            <Skeleton />
            <Skeleton />
          </div>
        ))}
      </div>
    </div>
  )
}

/** Etat vide : ce qui manque, pourquoi, et l'action suivante. */
export function EmptyState({ title, text, action }: { title: string; text?: string; action?: ReactNode }) {
  return (
    <div className="empty">
      <p className="empty__title">{title}</p>
      {text && <p className="empty__text">{text}</p>}
      {action}
    </div>
  )
}

/** Grandeur avec son unite en retrait : "8,202 DT", "17,09 kWh", "0,600 DT/kWh". Le reste est rendu tel quel. */
export function Qty({ children }: { children: string }) {
  const match = /^(.*\d)\s(\D+)$/.exec(children)
  if (!match) return <span className="qty">{children}</span>
  return (
    <span className="qty">
      {match[1]}{' '}
      <span className="qty__unit">{match[2]}</span>
    </span>
  )
}

/**
 * Teintes des statuts : texte fonce de la couleur du statut, sans fond.
 * accent = Live / Actif / Autoroute A1 ; success = Disponible / Terminee ; warning = Occupee / En attente ;
 * danger = Hors service / erreur ; info = A venir ; neutral = Annulee.
 */
export type PillTone = 'accent' | 'success' | 'warning' | 'danger' | 'info' | 'neutral'

/** Statut : toujours une icone (ou un point) en plus de la couleur. */
export function Pill({ tone = 'neutral', children, icon, dot }: {
  tone?: PillTone
  children: ReactNode
  icon?: ReactNode
  dot?: boolean
}) {
  return (
    <span className={`pill pill--${tone} tone-${tone}`}>
      {dot && <span className="pill__dot" aria-hidden />}
      {icon}
      {children}
    </span>
  )
}

/** Titre de page sur mobile (la barre du haut le porte sur ordinateur). */
export function PageHeader({ title }: { title: string }) {
  return (
    <header className="page-header">
      <h1>{title}</h1>
    </header>
  )
}

/** Indicateur : libelle, puis grand chiffre et son unite. */
export function Metric({ label, value, unit }: { label: string; value: ReactNode; unit?: string }) {
  return (
    <div className="metric">
      <span className="metric__label">{label}</span>
      <span className="metric__value">
        {value}
        {unit && <span className="metric__unit">{unit}</span>}
      </span>
    </div>
  )
}

export function MetricStrip({ children, label }: { children: ReactNode; label?: string }) {
  return (
    <section className="metric-strip" aria-label={label}>
      {children}
    </section>
  )
}

/** Fil d'Ariane des pages de detail, ex. Historique et factures > Facture n° 12. */
export function Breadcrumbs({ items }: { items: Array<{ label: string; to?: string }> }) {
  return (
    <nav className="breadcrumbs" aria-label="Fil d’Ariane">
      <ol>
        {items.map((item, index) => (
          <li key={item.label}>
            {index > 0 && <ChevronRight size={14} strokeWidth={ICON_STROKE} aria-hidden />}
            {item.to ? <Link to={item.to}>{item.label}</Link> : <span aria-current="page">{item.label}</span>}
          </li>
        ))}
      </ol>
    </nav>
  )
}
