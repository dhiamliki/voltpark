const currencyFormatter = new Intl.NumberFormat('fr-TN', {
  minimumFractionDigits: 3,
  maximumFractionDigits: 3,
})

const dateFormatter = new Intl.DateTimeFormat('fr-TN', {
  dateStyle: 'medium',
})

export const formatMoney = (value: number | null | undefined) =>
  `${currencyFormatter.format(value ?? 0)} DT`

export const formatDate = (value: string | null | undefined) => {
  if (!value) return '—'
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? '—' : dateFormatter.format(date)
}

/** Nom de la station suivi de sa ville (deux stations peuvent porter le même nom). */
export const stationLabel = (station: string, city: string) =>
  city && !station.includes(city) ? `${station} — ${city}` : station
