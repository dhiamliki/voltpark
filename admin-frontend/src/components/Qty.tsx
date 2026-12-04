/** Grandeur avec son unite en retrait : "181,469 DT", "22 kW". */
export function Qty({ children }: { children: string }) {
  const match = /^(.*\d)\s(\D+)$/.exec(children)
  if (!match) return <span className="qty">{children}</span>
  return (
    <span className="qty">
      {match[1]} <span className="qty-unit">{match[2]}</span>
    </span>
  )
}
