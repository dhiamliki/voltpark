import { useState, type ReactNode } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { CalendarDays, ChevronDown, ChevronLeft, ChevronRight, ChevronUp, ChevronsLeft, FileText, Leaf as LeafIcon, Wallet, Zap } from 'lucide-react'
import { pluralize } from '../lib/plural'
import type { Invoice, Session, Station } from '../api/voltpark'
import { Leaf } from '../components/Illustrations'
import { RequireDriver } from '../components/sessionParts'
import { StatusIconOnly, StatusPill } from '../components/StatusPill'
import { CardSkeleton, EmptyState, ICON_STROKE, Metric, MetricStrip, PageHeader } from '../components/ui'
import { chargerLabel, formatDate, formatDuration, formatKwh, formatMoney, shortName } from '../lib/format'
import { pageMeta } from '../lib/pages'
import { chargeSeconds, isFinished, monthSummary } from '../lib/stats'
import { INVOICE_STYLES, SESSION_STYLES, type StatusStyle } from '../lib/status'
import { useCharge } from '../state/ChargeContext'

const PAGE_SIZE = 8

type Tab = 'sessions' | 'factures'
type Order = 'desc' | 'asc'

const oneDecimal = new Intl.NumberFormat('fr-FR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })

/** Indicateurs du mois, communs aux deux onglets. */
function MonthMetrics({ sessions, invoices }: { sessions: Session[]; invoices: Invoice[] }) {
  const month = monthSummary(sessions, invoices)
  return (
    <MetricStrip label="Ce mois">
      <Metric icon={<Zap size={20} strokeWidth={2} fill="currentColor" />} label="kWh ce mois" value={oneDecimal.format(month.energyKwh)} />
      <Metric icon={<Wallet size={20} strokeWidth={ICON_STROKE} />} label="ce mois" value={formatMoney(month.spent).replace(' DT', '')} unit="DT" />
      <Metric icon={<CalendarDays size={20} strokeWidth={ICON_STROKE} />} label={`${pluralize(month.sessions, 'session')} ce mois`} value={month.sessions} />
      <Metric icon={<LeafIcon size={20} strokeWidth={ICON_STROKE} />} label="CO₂ évité (estimation)" value={oneDecimal.format(month.co2Kg)} unit="kg" />
    </MetricStrip>
  )
}

/** Pagination : premiere page, precedente, numeros, suivante. */
function Pager({ page, pages, onChange, label }: { page: number; pages: number; onChange: (page: number) => void; label: string }) {
  if (pages <= 1) return null
  return (
    <nav className="pager" aria-label={label}>
      <button type="button" onClick={() => onChange(0)} disabled={page === 0} aria-label="Première page">
        <ChevronsLeft size={16} strokeWidth={ICON_STROKE} />
      </button>
      <button type="button" onClick={() => onChange(page - 1)} disabled={page === 0} aria-label="Page précédente">
        <ChevronLeft size={16} strokeWidth={ICON_STROKE} />
      </button>
      {Array.from({ length: pages }, (_, i) => (
        <button key={i} type="button" onClick={() => onChange(i)} aria-current={i === page ? 'page' : undefined} aria-label={`Page ${i + 1}`}>
          {i + 1}
        </button>
      ))}
      <button type="button" onClick={() => onChange(page + 1)} disabled={page >= pages - 1} aria-label="Page suivante">
        <ChevronRight size={16} strokeWidth={ICON_STROKE} />
      </button>
    </nav>
  )
}

function usePaging<T>(items: T[]) {
  const [page, setPage] = useState(0)
  const pages = Math.max(1, Math.ceil(items.length / PAGE_SIZE))
  const current = Math.min(page, pages - 1)
  return { page: current, pages, setPage, visible: items.slice(current * PAGE_SIZE, current * PAGE_SIZE + PAGE_SIZE) }
}

function SortableDate({ order, onToggle }: { order: Order; onToggle: () => void }) {
  return (
    <th scope="col" aria-sort={order === 'desc' ? 'descending' : 'ascending'}>
      <button type="button" className="sort-button" onClick={onToggle}>
        Date {order === 'desc' ? <ChevronDown size={14} strokeWidth={2} aria-hidden /> : <ChevronUp size={14} strokeWidth={2} aria-hidden />}
        <span className="visually-hidden">{order === 'desc' ? '(plus récentes d’abord)' : '(plus anciennes d’abord)'}</span>
      </button>
    </th>
  )
}

function InvoiceLink({ invoice }: { invoice?: Invoice }) {
  if (!invoice) return <span className="muted">—</span>
  return (
    <Link to={`/factures/${invoice.id}`} className="icon-link" aria-label={`Facture n° ${invoice.id}`} onClick={(e) => e.stopPropagation()}>
      <FileText size={20} strokeWidth={ICON_STROKE} />
    </Link>
  )
}

/** Montant d'une session : celui de sa facture (meme valeur que la facture et le recapitulatif). */
const amountOf = (invoice?: Invoice) =>
  !invoice ? '—' : invoice.status === 'PENDING_ENERGY' ? 'en attente' : formatMoney(invoice.totalAmount, invoice.currency)

function SessionsTab({ sessions, invoices, stationOf }: { sessions: Session[]; invoices: Invoice[]; stationOf: (id?: string) => Station | undefined }) {
  const navigate = useNavigate()
  const [order, setOrder] = useState<Order>('desc')
  const past = sessions
    .filter((s) => s.status !== 'ACTIVE' && s.status !== 'PENDING_START')
    .sort((a, b) => (order === 'desc' ? -1 : 1) * (a.startedAt ?? '').localeCompare(b.startedAt ?? ''))
  const { page, pages, setPage, visible } = usePaging(past)
  const invoiceOf = (sessionId?: string) => invoices.find((i) => i.sessionId === sessionId)

  if (past.length === 0) {
    return (
      <div className="card">
        <EmptyState icon={<Zap size={24} strokeWidth={ICON_STROKE} />} title="Aucune session pour l’instant" text="Vos charges terminées apparaîtront ici." />
      </div>
    )
  }
  return (
    <>
      <div className="card table-wrap history-table">
        <table className="table">
          <thead>
            <tr>
              <SortableDate order={order} onToggle={() => setOrder((o) => (o === 'desc' ? 'asc' : 'desc'))} />
              <th scope="col">Station</th>
              <th scope="col" className="num">Énergie</th>
              <th scope="col" className="num">Durée</th>
              <th scope="col">Statut</th>
              <th scope="col" className="num">Montant</th>
              <th scope="col" className="num">Facture</th>
            </tr>
          </thead>
          <tbody>
            {visible.map((s) => {
              const invoice = invoiceOf(s.id)
              return (
                <tr key={s.id} className={invoice ? 'is-clickable' : undefined} onClick={() => invoice && navigate(`/factures/${invoice.id}`)}>
                  <td>{formatDate(s.startedAt)}</td>
                  <td>
                    <span className="strong">{shortName(stationOf(s.chargerId)?.name) || '—'}</span>
                    <span className="table__sub">{chargerLabel(s.chargerId)}</span>
                  </td>
                  <td className="num">{formatKwh(s.totalEnergyKwh)} kWh</td>
                  <td className="num">{isFinished(s) ? formatDuration(chargeSeconds(s)) : '—'}</td>
                  <td>
                    <StatusPill style={SESSION_STYLES[s.status ?? 'COMPLETED']} small />
                  </td>
                  <td className="num strong">{amountOf(invoice)}</td>
                  <td className="num">
                    <InvoiceLink invoice={invoice} />
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
      <ul className="history-cards" aria-label="Sessions">
        {visible.map((s) => {
          const invoice = invoiceOf(s.id)
          const style = SESSION_STYLES[s.status ?? 'COMPLETED']
          return (
            <HistoryCard
              key={s.id}
              to={invoice ? `/factures/${invoice.id}` : undefined}
              status={style}
              title={shortName(stationOf(s.chargerId)?.name) || chargerLabel(s.chargerId)}
              subtitle={`${formatDate(s.startedAt)} · ${style.label}`}
              energy={`${formatKwh(s.totalEnergyKwh)} kWh`}
              amount={amountOf(invoice)}
            />
          )
        })}
      </ul>
      <Pager page={page} pages={pages} onChange={setPage} label="Pages de l’historique" />
    </>
  )
}

function InvoicesTab({ sessions, invoices, stationOf }: { sessions: Session[]; invoices: Invoice[]; stationOf: (id?: string) => Station | undefined }) {
  const navigate = useNavigate()
  const [order, setOrder] = useState<Order>('desc')
  const sorted = [...invoices].sort((a, b) => (order === 'desc' ? -1 : 1) * (a.issuedAt ?? '').localeCompare(b.issuedAt ?? ''))
  const { page, pages, setPage, visible } = usePaging(sorted)
  const sessionOf = (sessionId?: string) => sessions.find((s) => s.id === sessionId)

  if (invoices.length === 0) {
    return (
      <div className="card">
        <EmptyState
          icon={<FileText size={24} strokeWidth={ICON_STROKE} />}
          title="Aucune facture pour l’instant"
          text="Une facture est créée à la fin de chaque charge."
          action={
            <Link to="/carte" className="btn btn--primary">
              Trouver une borne
            </Link>
          }
        />
      </div>
    )
  }
  return (
    <>
      <div className="card table-wrap history-table">
        <table className="table">
          <thead>
            <tr>
              <SortableDate order={order} onToggle={() => setOrder((o) => (o === 'desc' ? 'asc' : 'desc'))} />
              <th scope="col">N°</th>
              <th scope="col">Station</th>
              <th scope="col" className="num">Énergie</th>
              <th scope="col">Statut</th>
              <th scope="col" className="num">Montant</th>
              <th scope="col" className="num">Facture</th>
            </tr>
          </thead>
          <tbody>
            {visible.map((invoice) => {
              const chargerId = sessionOf(invoice.sessionId)?.chargerId
              return (
                <tr key={invoice.id} className="is-clickable" onClick={() => navigate(`/factures/${invoice.id}`)}>
                  <td>{formatDate(invoice.issuedAt)}</td>
                  <td>{invoice.id}</td>
                  <td>
                    <span className="strong">{shortName(stationOf(chargerId)?.name) || '—'}</span>
                    {chargerId && <span className="table__sub">{chargerLabel(chargerId)}</span>}
                  </td>
                  <td className="num">{formatKwh(invoice.totalEnergyKwh)} kWh</td>
                  <td>
                    <StatusPill style={INVOICE_STYLES[invoice.status ?? 'ISSUED']} small />
                  </td>
                  <td className="num strong">{amountOf(invoice)}</td>
                  <td className="num">
                    <InvoiceLink invoice={invoice} />
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
      <ul className="history-cards" aria-label="Factures">
        {visible.map((invoice) => {
          const chargerId = sessionOf(invoice.sessionId)?.chargerId
          const style = INVOICE_STYLES[invoice.status ?? 'ISSUED']
          return (
            <HistoryCard
              key={invoice.id}
              to={`/factures/${invoice.id}`}
              status={style}
              title={`Facture n° ${invoice.id}`}
              subtitle={`${formatDate(invoice.issuedAt)} · ${shortName(stationOf(chargerId)?.name) || style.label}`}
              energy={`${formatKwh(invoice.totalEnergyKwh)} kWh`}
              amount={amountOf(invoice)}
            />
          )
        })}
      </ul>
      <Pager page={page} pages={pages} onChange={setPage} label="Pages des factures" />
    </>
  )
}

/** Ligne de la liste mobile : pastille d'etat, station, date, energie et montant. */
function HistoryCard({ to, status, title, subtitle, energy, amount }: {
  to?: string
  status: StatusStyle
  title: string
  subtitle: string
  energy: string
  amount: ReactNode
}) {
  const body = (
    <>
      <span className={`history-card__icon tone-${status.tone}`} aria-hidden>
        <StatusIconOnly style={status} />
      </span>
      <span className="history-card__text">
        <strong>{title}</strong>
        <span className="muted">{subtitle}</span>
      </span>
      <span className="history-card__figures">
        <span className="muted">{energy}</span>
        <strong>{amount}</strong>
      </span>
    </>
  )
  return <li>{to ? <Link to={to} className="card history-card">{body}</Link> : <div className="card history-card">{body}</div>}</li>
}

const TABS: Array<{ id: Tab; label: string }> = [
  { id: 'sessions', label: 'Sessions' },
  { id: 'factures', label: 'Factures' },
]

function HistoryContent({ tab }: { tab: Tab }) {
  const { sessions, invoices, loaded, stationOf } = useCharge()
  if (!loaded) {
    return (
      <div className="stack">
        <CardSkeleton lines={2} />
        <CardSkeleton lines={4} />
      </div>
    )
  }
  return (
    <div className="stack">
      <MonthMetrics sessions={sessions} invoices={invoices} />
      {tab === 'factures' ? (
        <InvoicesTab sessions={sessions} invoices={invoices} stationOf={stationOf} />
      ) : (
        <SessionsTab sessions={sessions} invoices={invoices} stationOf={stationOf} />
      )}
    </div>
  )
}

/** Historique et factures : les sessions passees et leurs factures, dans deux onglets. */
export function HistoryPage() {
  const [params, setParams] = useSearchParams()
  const tab: Tab = params.get('onglet') === 'factures' ? 'factures' : 'sessions'
  const meta = pageMeta('/historique')
  return (
    <div className="history-page">
      <Leaf className="history-page__leaf" />
      <PageHeader title={meta.title} subtitle={meta.subtitle} />
      <div className="tabs" role="tablist" aria-label="Historique et factures">
        {TABS.map(({ id, label }) => (
          <button
            key={id}
            type="button"
            role="tab"
            id={`tab-${id}`}
            aria-selected={tab === id}
            aria-controls={`panel-${id}`}
            className={`tabs__tab ${tab === id ? 'is-active' : ''}`}
            onClick={() => setParams(id === 'sessions' ? {} : { onglet: id }, { replace: true })}
          >
            {label}
          </button>
        ))}
      </div>
      <div role="tabpanel" id={`panel-${tab}`} aria-labelledby={`tab-${tab}`}>
        <RequireDriver>{() => <HistoryContent tab={tab} />}</RequireDriver>
      </div>
    </div>
  )
}
