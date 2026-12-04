/**
 * Indicateurs calcules dans le navigateur a partir des sessions et des factures du conducteur
 * (l'API n'a pas d'endpoint de statistiques).
 */
import type { Invoice, Session } from '../api/voltpark'
import { simulatedSeconds } from './simulation'

/** Emissions evitees : estimation de 0,4 kg de CO2 par kWh (voiture thermique equivalente). */
export const CO2_KG_PER_KWH = 0.4

function sameMonth(iso: string | undefined | null, now: Date): boolean {
  if (!iso) return false
  const date = new Date(iso)
  return date.getFullYear() === now.getFullYear() && date.getMonth() === now.getMonth()
}

export function isFinished(session: Session): boolean {
  return session.status === 'COMPLETED' || session.status === 'STOPPED'
}

export interface MonthSummary {
  energyKwh: number
  spent: number
  sessions: number
  co2Kg: number
  pendingInvoices: number
}

export function monthSummary(sessions: Session[], invoices: Invoice[], now = new Date()): MonthSummary {
  const monthSessions = sessions.filter((s) => isFinished(s) && sameMonth(s.stoppedAt ?? s.startedAt, now))
  const energyKwh = monthSessions.reduce((sum, s) => sum + (s.totalEnergyKwh ?? 0), 0)
  const spent = invoices
    .filter((i) => sameMonth(i.issuedAt, now) && i.status !== 'CANCELLED')
    .reduce((sum, i) => sum + (i.totalAmount ?? 0), 0)
  return {
    energyKwh,
    spent,
    sessions: monthSessions.length,
    co2Kg: energyKwh * CO2_KG_PER_KWH,
    pendingInvoices: invoices.filter((i) => i.status === 'PENDING_ENERGY').length,
  }
}

/** Duree reelle d'une session en secondes (0 si elle n'est pas terminee). */
export function durationSeconds(session: Session): number {
  if (!session.startedAt || !session.stoppedAt) return 0
  return Math.max(0, (new Date(session.stoppedAt).getTime() - new Date(session.startedAt).getTime()) / 1000)
}

/**
 * Une session demarree sur une borne simulee a recu un numero de transaction de la passerelle :
 * elle a charge en accelere (x SIMULATION_FACTOR). Les sessions de l'historique de demonstration
 * n'en ont pas : leur duree est deja une duree de charge.
 */
export const isSimulated = (session: Session) => session.transactionId != null

/** Secondes de charge simulee entre la premiere mesure et la mesure donnee. */
export function meteredSeconds(first?: string | null, last?: string | null): number | null {
  if (!first || !last) return null
  return simulatedSeconds((new Date(last).getTime() - new Date(first).getTime()) / 1000)
}

/**
 * Duree de charge affichee (recapitulatif, facture, historique). Session simulee : de la premiere a la
 * derniere mesure, comme l'energie (ni l'attente du demarrage ni l'arret ne comptent) ; null si elle
 * n'a pas de mesures.
 */
export function chargeSeconds(session: Session): number | null {
  return isSimulated(session)
    ? meteredSeconds(session.meteringStartedAt, session.meteringEndedAt)
    : durationSeconds(session)
}

/**
 * Temps restant jusqu'a 100 % (secondes de charge simulee, comme la duree), d'apres le rythme de la
 * batterie dans les mesures recues. Le niveau est arrondi au %, on mesure donc entre deux passages
 * d'un % au suivant ; null tant qu'il n'y en a pas eu deux.
 */
export function remainingSeconds(socs: number[], times: number[]): number | null {
  if (socs.length === 0) return null
  const last = socs.length - 1
  if (socs[last] >= 100) return 0
  const changes = socs.map((_, i) => i).filter((i) => i > 0 && socs[i] > socs[i - 1])
  const from = changes[0]
  const to = changes[changes.length - 1]
  if (from == null || to == null || from === to) return null
  const msPerPercent = (times[to] - times[from]) / (socs[to] - socs[from])
  const realMs = (100 - socs[to]) * msPerPercent - (times[last] - times[to])
  return simulatedSeconds(realMs / 1000)
}
