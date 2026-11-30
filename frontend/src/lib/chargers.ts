import type { Charger, Station } from '../api/voltpark'
import { chargerLabel, connectorOf, formatKw } from './format'

/** Bornes dans l'ordre de leur numero (CP-460375-1, CP-460375-2...). */
export const sortedChargers = (station: Station) =>
  [...(station.chargers ?? [])].sort((a, b) => (a.id ?? '').localeCompare(b.id ?? '', 'fr', { numeric: true }))

/** Connecteur de la borne (Open Charge Map), sinon deduit de la puissance. */
export const connectorName = (charger: Charger) => charger.connectorType ?? connectorOf(charger.maxPowerKw)

/** Puissance sans decimale inutile : "50 kW", "7,4 kW". */
export const powerLabel = (kw?: number | null) => `${formatKw(kw).replace(/,0$/, '')} kW`

/** Libelle d'une borne : "Borne 1 · 50 kW CCS". */
export const chargerSummary = (charger: Charger) => `${chargerLabel(charger.id)} · ${powerLabel(charger.maxPowerKw)} ${connectorName(charger)}`
