/**
 * Illustrations plates dessinees en SVG (aucune photo) : collines, arbres, voiture et borne.
 * Les couleurs viennent du theme (classes .ill-* -> variables --ill-*).
 */

function Tree({ x, y, r, dark = false }: { x: number; y: number; r: number; dark?: boolean }) {
  return (
    <g>
      <rect className="ill-trunk" x={x - r * 0.12} y={y} width={r * 0.24} height={r * 1.1} rx={r * 0.08} />
      <ellipse className={dark ? 'ill-tree-dark' : 'ill-tree'} cx={x} cy={y - r * 0.35} rx={r * 0.85} ry={r} />
    </g>
  )
}

function Charger({ x, y, scale = 1 }: { x: number; y: number; scale?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <rect className="ill-charger-shade" x="-4" y="104" width="52" height="8" rx="3" />
      <rect className="ill-charger" x="0" y="0" width="44" height="108" rx="8" />
      <rect className="ill-charger-shade" x="34" y="0" width="10" height="108" rx="4" />
      <rect className="ill-screen" x="8" y="12" width="24" height="30" rx="4" />
      <path className="ill-accent" d="M21 18 l-6 11 h5 l-2 9 7-12 h-5 z" />
      <rect className="ill-accent" x="8" y="52" width="24" height="5" rx="2.5" />
      <path className="ill-cable" d="M44 62 c18 4 18 30 6 40" fill="none" strokeWidth="4" strokeLinecap="round" />
    </g>
  )
}

/** Ecran d'accueil : collines, arbres, route, voiture blanche et borne. */
export function WelcomeScene() {
  return (
    <svg className="illustration" viewBox="0 0 1600 300" preserveAspectRatio="xMidYMax slice" aria-hidden focusable="false">
      <rect className="ill-sky" width="1600" height="300" />
      <path className="ill-hill-far" d="M0 140 C120 90 240 86 360 120 C480 154 560 70 700 82 C840 94 900 150 1040 118 C1180 86 1300 76 1420 104 C1500 122 1560 112 1600 100 V300 H0 Z" />
      <path className="ill-hill-mid" d="M0 186 C150 146 280 156 420 176 C560 196 640 132 800 142 C960 152 1040 192 1200 166 C1340 144 1480 150 1600 160 V300 H0 Z" />
      <path className="ill-hill-near" d="M0 226 C200 200 380 214 560 220 C760 226 940 196 1140 206 C1320 214 1460 200 1600 206 V300 H0 Z" />
      <Tree x={120} y={204} r={30} dark />
      <Tree x={170} y={212} r={20} />
      <Tree x={420} y={208} r={22} />
      <Tree x={520} y={196} r={26} dark />
      <Tree x={1110} y={196} r={24} dark />
      <Tree x={1152} y={206} r={15} />
      <Tree x={1380} y={198} r={30} dark />
      <Tree x={1430} y={210} r={18} />
      <rect className="ill-road" x="0" y="252" width="1600" height="48" />
      <path className="ill-road-line" d="M0 278 H1600" strokeWidth="3" strokeDasharray="26 22" fill="none" />
      <rect className="ill-grass" x="0" y="246" width="1600" height="8" />
      {/* voiture */}
      <g transform="translate(520 166) scale(1.3)">
        <path className="ill-car" d="M6 52 C4 38 14 32 30 30 L62 26 C74 12 92 6 118 6 C146 6 162 14 176 28 L204 32 C218 34 226 42 226 54 L226 62 H6 Z" />
        <path className="ill-car-shade" d="M6 54 H226 V62 C226 64 224 66 222 66 H10 C8 66 6 64 6 62 Z" />
        <path className="ill-glass" d="M72 28 C82 16 96 12 116 12 L116 30 Z" />
        <path className="ill-glass" d="M124 12 C144 12 156 18 166 30 L124 30 Z" />
        <rect className="ill-accent" x="18" y="40" width="20" height="6" rx="3" />
        <circle className="ill-wheel" cx="58" cy="64" r="15" />
        <circle className="ill-car-shade" cx="58" cy="64" r="6" />
        <circle className="ill-wheel" cx="180" cy="64" r="15" />
        <circle className="ill-car-shade" cx="180" cy="64" r="6" />
      </g>
      {/* petite borne et grande borne */}
      <Charger x={900} y={196} scale={0.55} />
      <Charger x={1000} y={114} scale={1.3} />
    </svg>
  )
}

/** En-tete de la fiche station : collines, arbres, auvent et borne. */
export function StationScene() {
  return (
    <svg className="illustration" viewBox="0 0 400 130" preserveAspectRatio="xMidYMid slice" aria-hidden focusable="false">
      <rect className="ill-sky" width="400" height="130" />
      <path className="ill-hill-far" d="M0 70 C60 40 120 45 180 62 C240 80 300 36 400 50 V130 H0 Z" />
      <path className="ill-hill-mid" d="M0 92 C80 74 150 82 220 90 C290 98 340 76 400 84 V130 H0 Z" />
      <Tree x={60} y={86} r={24} dark />
      <Tree x={100} y={94} r={15} />
      <Tree x={352} y={84} r={26} dark />
      <Tree x={318} y={96} r={14} />
      {/* auvent */}
      <rect className="ill-canopy" x="150" y="22" width="150" height="10" rx="3" />
      <rect className="ill-accent" x="150" y="32" width="150" height="3" />
      <rect className="ill-charger-shade" x="160" y="35" width="5" height="80" />
      <rect className="ill-charger-shade" x="285" y="35" width="5" height="80" />
      <rect className="ill-hill-near" x="0" y="112" width="400" height="18" />
      <Charger x={204} y={50} scale={0.58} />
    </svg>
  )
}

/** Vignette carree de la station (panneau "Charger maintenant"). */
export function StationThumb() {
  return (
    <svg className="illustration" viewBox="0 0 80 80" aria-hidden focusable="false">
      <rect className="ill-sky" width="80" height="80" />
      <path className="ill-hill-far" d="M0 40 C20 28 40 30 80 38 V80 H0 Z" />
      <path className="ill-hill-mid" d="M0 56 C24 48 50 52 80 50 V80 H0 Z" />
      <Tree x={14} y={52} r={10} dark />
      <Tree x={68} y={54} r={9} />
      <rect className="ill-hill-near" x="0" y="70" width="80" height="10" />
      <Charger x={29} y={18} scale={0.48} />
    </svg>
  )
}

/** Feuille decorative (en-tetes de l'historique et du recapitulatif). */
export function Leaf({ className = '' }: { className?: string }) {
  return (
    <svg className={`leaf ${className}`} viewBox="0 0 120 120" aria-hidden focusable="false">
      <path className="ill-leaf" d="M110 10 C50 10 12 42 12 92 C12 100 14 106 18 110 C24 70 52 44 92 30 C60 48 36 74 26 110 C70 112 110 82 110 10 Z" />
    </svg>
  )
}
