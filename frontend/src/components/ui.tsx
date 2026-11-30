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

export function CardSkeleton({ lines = 3 }: { lines?: number }) {
  return (
    <div className="card card--padded skeleton-card" aria-busy="true" aria-label="Chargement">
      <Skeleton width="45%" height={20} />
      {Array.from({ length: lines }, (_, i) => (
        <Skeleton key={i} width={`${90 - i * 15}%`} />
      ))}
    </div>
  )
}

/** Etat vide : une invitation et une action. */
export function EmptyState({ icon, title, text, action }: { icon: ReactNode; title: string; text?: string; action?: ReactNode }) {
  return (
    <div className="empty">
      <div className="empty__icon">{icon}</div>
      <p className="empty__title">{title}</p>
      {text && <p className="empty__text">{text}</p>}
      {action}
    </div>
  )
}

/**
 * Teintes des pastilles : fond pale + texte fonce de la meme couleur.
 * accent = Live / Actif / Autoroute A1 ; success = Disponible / Terminee ; warning = Occupee / En attente ;
 * danger = Hors service / erreur ; info = A venir ; neutral = Annulee.
 */
export type PillTone = 'accent' | 'success' | 'warning' | 'danger' | 'info' | 'neutral'

/** Pastille : toujours une icone (ou un point) en plus de la couleur. */
export function Pill({ tone = 'neutral', children, icon, dot, small }: {
  tone?: PillTone
  children: ReactNode
  icon?: ReactNode
  dot?: boolean
  small?: boolean
}) {
  return (
    <span className={`pill pill--${tone} tone-${tone} ${small ? 'pill--small' : ''}`}>
      {dot && <span className="pill__dot" aria-hidden />}
      {icon}
      {children}
    </span>
  )
}

export function PageHeader({ title, subtitle, actions }: { title: string; subtitle?: string; actions?: ReactNode }) {
  return (
    <header className="page-header">
      <div>
        <h1>{title}</h1>
        {subtitle && <p className="muted page-header__subtitle">{subtitle}</p>}
      </div>
      {actions && <div className="page-header__actions">{actions}</div>}
    </header>
  )
}

/** Carte d'indicateur : icone ronde teintee, grand chiffre (et unite), libelle dessous. */
export function Metric({ icon, tone = 'accent', label, value, unit }: {
  icon: ReactNode
  tone?: PillTone
  label: string
  value: ReactNode
  unit?: string
}) {
  return (
    <div className="metric">
      <span className={`metric__icon tone-${tone}`} aria-hidden>
        {icon}
      </span>
      <span className="metric__text">
        <span className="metric__value">
          {value}
          {unit && <span className="metric__unit">{unit}</span>}
        </span>
        <span className="metric__label">{label}</span>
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
