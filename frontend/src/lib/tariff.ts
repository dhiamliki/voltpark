import type { Charger } from '../api/voltpark'
import { connectorName } from './chargers'

export interface TariffPeriod {
  isPeak: boolean
  code: 'HP' | 'HC'
  label: string
  window: string
}

/**
 * Periode tarifaire en cours a Tunis (Africa/Tunis) :
 * Heures pleines (HP) de 08:00 a 20:00, Heures creuses (HC) de 20:00 a 08:00.
 */
export function currentTariffPeriod(now = new Date()): TariffPeriod {
  const hourStr = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Africa/Tunis',
    hour: '2-digit',
    hour12: false,
  }).format(now)
  const hour = Number(hourStr)
  const isPeak = Number.isFinite(hour) && hour >= 8 && hour < 20
  return isPeak
    ? { isPeak: true, code: 'HP', label: 'Heures pleines', window: '08:00 – 20:00' }
    : { isPeak: false, code: 'HC', label: 'Heures creuses', window: '20:00 – 08:00' }
}

/** Type de courant deduit du connecteur ou de la puissance. */
export function currentMode(charger: Charger): 'AC' | 'DC' {
  const connector = connectorName(charger).toUpperCase()
  if (connector.includes('CCS') || connector.includes('CHADEMO')) return 'DC'
  if ((charger.maxPowerKw ?? 0) > 22) return 'DC'
  return 'AC'
}

/** Categorie de puissance de la borne. */
export function powerTier(powerKw?: number | null): { label: string; tone: 'neutral' | 'info' | 'accent' } {
  const kw = powerKw ?? 0
  if (kw >= 100) return { label: 'Ultra-rapide', tone: 'accent' }
  if (kw >= 40) return { label: 'Rapide', tone: 'info' }
  return { label: 'Normale', tone: 'neutral' }
}
