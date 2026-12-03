import { CalendarClock, Check, Clock3, Minus, Play, X, Zap } from 'lucide-react'
import type { StatusIcon, StatusStyle } from '../lib/status'
import { Pill } from './ui'

const ICONS: Record<StatusIcon, typeof Check> = {
  check: Check,
  clock: Clock3,
  cross: X,
  bolt: Zap,
  calendar: CalendarClock,
  play: Play,
  minus: Minus,
}

/** Statut : une icone et un mot dans la couleur du statut. */
export function StatusPill({ style, label }: { style: StatusStyle; label?: string }) {
  const Icon = ICONS[style.icon]
  return (
    <Pill tone={style.tone} icon={<Icon size={14} strokeWidth={2.25} aria-hidden />}>
      {label ?? style.label}
    </Pill>
  )
}
