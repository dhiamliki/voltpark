import type { PillTone } from '../components/ui'
import type { Charger, Invoice, Reservation, Session, Station } from '../api/voltpark'

/**
 * Libelles et teintes des statuts. Chaque teinte va avec une icone (StatusPill),
 * pour ne jamais distinguer un statut par la couleur seule.
 */
export type StatusIcon = 'check' | 'clock' | 'cross' | 'bolt' | 'calendar' | 'play' | 'minus'

export interface StatusStyle {
  label: string
  tone: PillTone
  icon: StatusIcon
}

export type ChargerState = 'available' | 'occupied' | 'out'

export function chargerState(status?: Charger['status']): ChargerState {
  if (status === 'AVAILABLE') return 'available'
  if (status === 'OCCUPIED' || status === 'CHARGING') return 'occupied'
  return 'out'
}

export const CHARGER_STYLES: Record<ChargerState, StatusStyle> = {
  available: { label: 'Disponible', tone: 'success', icon: 'bolt' },
  occupied: { label: 'Occupée', tone: 'warning', icon: 'clock' },
  out: { label: 'Hors service', tone: 'danger', icon: 'cross' },
}

export const chargerStyle = (status?: Charger['status']) => CHARGER_STYLES[chargerState(status)]

/** Etat d'une station pour son epingle : une borne libre, toutes occupees, ou toutes hors service. */
export function stationState(station?: Station): ChargerState {
  const chargers = station?.chargers ?? []
  if (chargers.some((c) => c.status === 'AVAILABLE')) return 'available'
  if (chargers.length > 0 && chargers.every((c) => chargerState(c.status) === 'out')) return 'out'
  return 'occupied'
}

export function maxPower(station?: Station): number {
  return Math.max(0, ...(station?.chargers ?? []).map((c) => c.maxPowerKw ?? 0))
}

/** Compteurs d'une station : les memes dans la bulle de la carte, la fiche et "Prochaine etape". */
export function stationCounts(station?: Station) {
  const chargers = station?.chargers ?? []
  return {
    total: chargers.length,
    available: chargers.filter((c) => chargerState(c.status) === 'available').length,
    occupied: chargers.filter((c) => chargerState(c.status) === 'occupied').length,
    out: chargers.filter((c) => chargerState(c.status) === 'out').length,
  }
}

export const SESSION_STYLES: Record<NonNullable<Session['status']>, StatusStyle> = {
  PENDING_START: { label: 'Démarrage en attente', tone: 'warning', icon: 'clock' },
  ACTIVE: { label: 'En charge', tone: 'accent', icon: 'bolt' },
  STOPPED: { label: 'Terminée', tone: 'success', icon: 'check' },
  COMPLETED: { label: 'Terminée', tone: 'success', icon: 'check' },
  FAILED: { label: 'Échouée', tone: 'danger', icon: 'cross' },
  CANCELLED: { label: 'Annulée', tone: 'neutral', icon: 'minus' },
}

export const INVOICE_STYLES: Record<NonNullable<Invoice['status']>, StatusStyle> = {
  PENDING_ENERGY: { label: 'En attente d’énergie', tone: 'warning', icon: 'clock' },
  ISSUED: { label: 'Émise', tone: 'success', icon: 'check' },
  PAID: { label: 'Payée', tone: 'success', icon: 'check' },
  CANCELLED: { label: 'Annulée', tone: 'neutral', icon: 'minus' },
}

export const RESERVATION_STYLES: Record<NonNullable<Reservation['status']>, StatusStyle> = {
  PENDING: { label: 'En attente', tone: 'warning', icon: 'clock' },
  CONFIRMED: { label: 'À venir', tone: 'info', icon: 'calendar' },
  ACTIVE: { label: 'En cours', tone: 'accent', icon: 'play' },
  COMPLETED: { label: 'Terminée', tone: 'success', icon: 'check' },
  CANCELLED: { label: 'Annulée', tone: 'neutral', icon: 'minus' },
  EXPIRED: { label: 'Expirée', tone: 'neutral', icon: 'minus' },
}

/** Recherche sans accents ni majuscules. */
export function normalize(text: string): string {
  return text.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
}
