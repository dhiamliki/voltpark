import type { ReactNode } from 'react'
import { Check, Clock3, X } from 'lucide-react'

const ICONS = { success: Check, warning: Clock3, danger: X }

/** Statut : une icone et un mot dans la couleur du statut (jamais la couleur seule). */
export function Status({ tone, children }: { tone: keyof typeof ICONS; children: ReactNode }) {
  const Icon = ICONS[tone]
  return (
    <span className={`status status-${tone}`}>
      <Icon size={14} strokeWidth={2.25} aria-hidden />
      {children}
    </span>
  )
}
