import { Qty } from './Qty'

/** Indicateur : libelle, puis grand chiffre (et son unite). */
export function Metric({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="metric">
      <span className="metric-label">{label}</span>
      <strong className="metric-value"><Qty>{String(value)}</Qty></strong>
    </div>
  )
}
