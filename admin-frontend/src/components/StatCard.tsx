import type { LucideIcon } from 'lucide-react'

type Props = {
  label: string
  value: string
  detail: string
  icon: LucideIcon
  tone?: 'green' | 'blue' | 'amber' | 'violet'
}

export function StatCard({ label, value, detail, icon: Icon, tone = 'green' }: Props) {
  return (
    <article className="stat-card">
      <div className={`stat-icon tone-${tone}`}><Icon size={20} /></div>
      <p className="stat-label">{label}</p>
      <strong className="stat-value">{value}</strong>
      <span className="stat-detail">{detail}</span>
    </article>
  )
}
