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

/** Icone seule d'un statut (listes mobiles). */
export function StatusIconOnly({ style, size = 16 }: { style: StatusStyle; size?: number }) {
  const Icon = ICONS[style.icon]
  return <Icon size={size} strokeWidth={2.5} aria-hidden />
}

/** Pastille de statut : teinte pale, texte fonce de la meme couleur et une icone. */
export function StatusPill({ style, label, small }: { style: StatusStyle; label?: string; small?: boolean }) {
  const Icon = ICONS[style.icon]
  return (
    <Pill tone={style.tone} small={small} icon={<Icon size={13} strokeWidth={2.25} aria-hidden />}>
      {label ?? style.label}
    </Pill>
  )
}
