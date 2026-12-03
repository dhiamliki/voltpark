import { useEffect, useMemo, useRef, useState } from 'react'
import L from 'leaflet'
import { CircleMarker, MapContainer, Marker, Polyline, Popup, TileLayer, useMap } from 'react-leaflet'
import { ChevronRight, Minus, Navigation, Plus } from 'lucide-react'
import { counted } from '../lib/plural'
import type { Station } from '../api/voltpark'
import { shortName } from '../lib/format'
import { A1_PATH } from '../lib/regions'
import { stationCounts, stationState, type ChargerState } from '../lib/status'
import { useMediaQuery } from '../lib/useMediaQuery'
import { ICON_STROKE } from './ui'

const TUNIS: [number, number] = [36.8065, 10.1815]
/** Nombre d'erreurs de tuiles sans aucune tuile chargee avant de passer a la liste (hors ligne). */
const TILE_ERRORS_BEFORE_FALLBACK = 4

/**
 * Fond de carte clair et sobre, noms de lieux en alphabet latin, sans cle d'API :
 * Esri World Light Gray Canvas. Une autre source peut etre choisie au build avec
 * VITE_MAP_TILES_URL et VITE_MAP_TILES_ATTRIBUTION.
 */
const TILES_URL =
  import.meta.env.VITE_MAP_TILES_URL ||
  'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}'
const TILES_ATTRIBUTION =
  import.meta.env.VITE_MAP_TILES_ATTRIBUTION || 'Tiles &copy; <a href="https://www.esri.com">Esri</a> &mdash; Esri, HERE, Garmin, OpenStreetMap contributors'
/** Licence des donnees des stations (data/README.md). */
const STATIONS_ATTRIBUTION =
  'Bornes : <a href="https://openchargemap.org">Open Charge Map</a> (<a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>)'

/**
 * Taille des epingles et distance minimale (px) entre elles ; plus petites sur telephone,
 * pour garder la forme du corridor.
 */
type PinScale = { minDistance: number; normal: readonly [number, number]; selected: readonly [number, number] }
const COMPACT: PinScale = { minDistance: 25, normal: [24, 32], selected: [32, 42] }
const REGULAR: PinScale = { minDistance: 34, normal: [32, 42], selected: [40, 52] }

type Offsets = Map<number | undefined, [number, number]>

/** Icones des epingles (traces lucide) : eclair = libre, horloge = occupee, croix = hors service. */
const PIN_ICONS: Record<ChargerState, string> = {
  available:
    '<path fill="currentColor" stroke="currentColor" stroke-width="2" stroke-linejoin="round" d="M4 14a1 1 0 0 1-.78-1.63l9.9-10.2a.5.5 0 0 1 .86.46l-1.92 6.02A1 1 0 0 0 13 10h7a1 1 0 0 1 .78 1.63l-9.9 10.2a.5.5 0 0 1-.86-.46l1.92-6.02A1 1 0 0 0 11 14z"/>',
  occupied:
    '<circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2.5"/><path d="M12 7v5l3 2" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/>',
  out: '<path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/>',
}

const PIN_LABELS: Record<ChargerState, string> = {
  available: 'Borne libre',
  occupied: 'Toutes occupées',
  out: 'Hors service',
}

function pinMarkup(state: ChargerState) {
  return (
    `<svg class="pin__shape" viewBox="0 0 32 42" aria-hidden="true"><path d="M16 41C16 41 30 25.6 30 15A14 14 0 0 0 2 15C2 25.6 16 41 16 41Z"/></svg>` +
    `<span class="pin__icon"><svg width="15" height="15" viewBox="0 0 24 24" aria-hidden="true">${PIN_ICONS[state]}</svg></span>`
  )
}

/** Epingle : couleur et icone selon l'etat de la station ; l'epingle choisie est plus grande, sur fond --primary. */
function pinIcon(station: Station, selected: boolean, scale: PinScale, offset: [number, number] = [0, 0]): L.DivIcon {
  const state = stationState(station)
  const [dx, dy] = offset
  const [width, height] = selected ? scale.selected : scale.normal
  return L.divIcon({
    className: `pin pin--${state} ${selected ? 'pin--selected' : ''}`,
    html: pinMarkup(state),
    iconSize: [width, height],
    iconAnchor: [width / 2 - dx, height - 1 - dy],
    popupAnchor: [dx, 4 - height + dy],
  })
}

/** Panneau "A1" pose sur le trace de l'autoroute. */
const A1_SHIELD = L.divIcon({ className: 'a1-shield', html: 'A1', iconSize: [24, 16], iconAnchor: [12, 8] })
const A1_SHIELD_POINT = A1_PATH[Math.round(0.36 * (A1_PATH.length - 1))]

/**
 * Ecarte les epingles qui se chevauchent au niveau de zoom courant : deux epingles trop proches
 * s'eloignent chacune de la moitie de ce qui manque, jusqu'a ce que toutes soient lisibles.
 * L'ordre du corridor est conserve et chaque station garde son epingle. Recalcule a chaque zoom.
 */
function Declutter({ stations, minDistance, onChange }: { stations: Station[]; minDistance: number; onChange: (offsets: Offsets) => void }) {
  const map = useMap()
  useEffect(() => {
    const compute = () => {
      const pins = stations
        .filter((s) => s.latitude != null && s.longitude != null)
        .map((s) => {
          const { x, y } = map.latLngToLayerPoint([s.latitude as number, s.longitude as number])
          return { id: s.id, origin: { x, y }, x, y }
        })
      for (let round = 0; round < 200; round++) {
        let moved = false
        for (let i = 0; i < pins.length; i++) {
          for (let j = i + 1; j < pins.length; j++) {
            const a = pins[i]
            const b = pins[j]
            const distance = Math.hypot(b.x - a.x, b.y - a.y)
            if (distance >= minDistance - 0.5) continue
            // deux stations au meme endroit : direction arbitraire mais stable
            const angle = distance > 0.5 ? Math.atan2(b.y - a.y, b.x - a.x) : i + j
            const push = (minDistance - distance) / 2
            a.x -= Math.cos(angle) * push
            a.y -= Math.sin(angle) * push
            b.x += Math.cos(angle) * push
            b.y += Math.sin(angle) * push
            moved = true
          }
        }
        if (!moved) break
      }
      onChange(new Map(pins.map((pin) => [pin.id, [pin.x - pin.origin.x, pin.y - pin.origin.y]])))
    }
    compute()
    map.on('zoomend', compute)
    return () => {
      map.off('zoomend', compute)
    }
  }, [map, stations, minDistance, onChange])
  return null
}

/**
 * Au chargement (et quand la liste change), la carte montre toutes les stations, ou tout le
 * corridor de l'A1 avec le filtre "Autoroute A1". Une marge en haut laisse la place a la carte
 * "Prochaine etape" et aux filtres poses sur la carte. Si la zone change de taille, on recadre,
 * tant que l'utilisateur n'a pas deplace ou zoome la carte lui-meme.
 */
function FitStations({ stations, corridor, topInset }: { stations: Station[]; corridor?: [number, number][]; topInset: number }) {
  const map = useMap()
  const key = (corridor ? 'corridor:' : '') + stations.map((s) => s.id).join(',')
  useEffect(() => {
    let userMoved = false
    let fitting = false
    const fit = () => {
      if (userMoved) return
      const coords =
        corridor ??
        stations
          .filter((s) => s.latitude != null && s.longitude != null)
          .map((s) => [s.latitude, s.longitude] as [number, number])
      fitting = true
      map.invalidateSize()
      if (coords.length > 1)
        map.fitBounds(coords, { paddingTopLeft: [32, topInset], paddingBottomRight: [72, 24], maxZoom: 14, animate: false })
      else if (coords.length === 1) map.setView(coords[0], 14, { animate: false })
      fitting = false
    }
    const onUserMove = () => {
      if (!fitting) userMoved = true
    }
    fit()
    map.on('dragstart zoomstart', onUserMove)
    const observer = new ResizeObserver(() => fit())
    observer.observe(map.getContainer())
    return () => {
      observer.disconnect()
      map.off('dragstart zoomstart', onUserMove)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- recadrer seulement si la liste change
  }, [key, map])
  return null
}

/** Boutons flottants en bas a droite : zoom avant, zoom arriere, puis "me localiser". */
function MapControls({ onLocated }: { onLocated: (position: [number, number]) => void }) {
  const map = useMap()
  const [busy, setBusy] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  // les clics sur les boutons ne doivent pas deplacer la carte
  useEffect(() => {
    if (ref.current) L.DomEvent.disableClickPropagation(ref.current)
  }, [])

  return (
    <div className="map-controls" ref={ref}>
      <div className="map-zoom">
        <button type="button" className="map-button" aria-label="Zoom avant" onClick={() => map.zoomIn()}>
          <Plus size={20} strokeWidth={ICON_STROKE} />
        </button>
        <button type="button" className="map-button" aria-label="Zoom arrière" onClick={() => map.zoomOut()}>
          <Minus size={20} strokeWidth={ICON_STROKE} />
        </button>
      </div>
      <button
        type="button"
        className="map-button"
        aria-label="Me localiser"
        disabled={busy}
        onClick={() => {
          if (!navigator.geolocation) return
          setBusy(true)
          navigator.geolocation.getCurrentPosition(
            (pos) => {
              const here: [number, number] = [pos.coords.latitude, pos.coords.longitude]
              onLocated(here)
              map.flyTo(here, 13)
              setBusy(false)
            },
            () => setBusy(false),
            { timeout: 8000 },
          )
        }}
      >
        <Navigation size={18} strokeWidth={ICON_STROKE} />
      </button>
    </div>
  )
}

/** Puce "Legende" en bas a gauche : ouvre l'explication des epingles et du trace. */
function Legend() {
  const [open, setOpen] = useState(false)
  return (
    <div className="map-legend">
      {open && (
        <ul className="map-legend__panel" id="map-legend-panel">
          {(Object.keys(PIN_LABELS) as ChargerState[]).map((state) => (
            <li key={state}>
              <span className={`pin pin--${state} pin--mini`} dangerouslySetInnerHTML={{ __html: pinMarkup(state) }} aria-hidden />
              {PIN_LABELS[state]}
            </li>
          ))}
          <li>
            <span className="map-legend__a1" aria-hidden />
            Autoroute A1
          </li>
        </ul>
      )}
      <button type="button" className="map-chip" aria-expanded={open} aria-controls="map-legend-panel" onClick={() => setOpen((o) => !o)}>
        Légende
      </button>
    </div>
  )
}

export function StationMap({ stations, selectedId, popupId, onSelect, onOpen, onLocated, userPosition, onTilesFailed, fitCorridor = false, topInset = 48 }: {
  stations: Station[]
  /** cadre la carte sur tout le trace de l'A1 (filtre "Autoroute A1") */
  fitCorridor?: boolean
  selectedId?: number
  /** station choisie par l'utilisateur : sa bulle est ouverte (pas au premier affichage) */
  popupId?: number
  onSelect: (station: Station) => void
  onOpen: (station: Station) => void
  onLocated: (position: [number, number]) => void
  userPosition: [number, number] | null
  onTilesFailed: () => void
  /** marge du haut (px) laissee libre pour les elements poses sur la carte */
  topInset?: number
}) {
  const [tiles, setTiles] = useState({ loaded: 0, failed: 0 })
  const [offsets, setOffsets] = useState<Offsets>(new Map())
  const desktop = useMediaQuery('(min-width: 1024px)')
  const scale = desktop ? REGULAR : COMPACT
  const markers = useRef(new Map<number, L.Marker>())
  const icons = useMemo(
    () =>
      new Map(
        stations.map((s) => [
          s.id,
          { normal: pinIcon(s, false, scale, offsets.get(s.id)), selected: pinIcon(s, true, scale, offsets.get(s.id)) },
        ]),
      ),
    [stations, offsets, scale],
  )

  useEffect(() => {
    if (tiles.loaded === 0 && tiles.failed >= TILE_ERRORS_BEFORE_FALLBACK) onTilesFailed()
  }, [tiles, onTilesFailed])

  // la bulle de la station choisie est ouverte
  useEffect(() => {
    if (popupId == null) return
    const timer = setTimeout(() => markers.current.get(popupId)?.openPopup(), 300)
    return () => clearTimeout(timer)
  }, [popupId, stations])

  return (
    <div className="map">
      <MapContainer center={TUNIS} zoom={9} zoomControl={false} scrollWheelZoom className="map__leaflet">
        <TileLayer
          attribution={`${TILES_ATTRIBUTION} | ${STATIONS_ATTRIBUTION}`}
          url={TILES_URL}
          maxZoom={16}
          eventHandlers={{
            tileload: () => setTiles((t) => (t.loaded > 0 ? t : { ...t, loaded: 1 })),
            tileerror: () => setTiles((t) => ({ ...t, failed: t.failed + 1 })),
          }}
        />
        {/* options en props (et non pathOptions) : la classe n'est appliquee qu'a la creation du trace */}
        <Polyline positions={A1_PATH} className="map-a1" weight={2} interactive={false} />
        {desktop && <Marker position={A1_SHIELD_POINT} icon={A1_SHIELD} interactive={false} keyboard={false} />}
        <FitStations stations={stations} corridor={fitCorridor ? A1_PATH : undefined} topInset={topInset} />
        <Declutter stations={stations} minDistance={scale.minDistance} onChange={setOffsets} />
        {stations.map((station) => {
          const counts = stationCounts(station)
          const selected = station.id === selectedId
          const icon = icons.get(station.id)
          return (
            <Marker
              key={station.id}
              position={[station.latitude ?? TUNIS[0], station.longitude ?? TUNIS[1]]}
              icon={selected ? icon?.selected : icon?.normal}
              zIndexOffset={selected ? 1000 : 0}
              eventHandlers={{ click: () => onSelect(station) }}
              title={`${station.name} : ${counted(counts.available, 'disponible')} sur ${counts.total}`}
              ref={(marker) => {
                if (station.id == null) return
                if (marker) markers.current.set(station.id, marker)
                else markers.current.delete(station.id)
              }}
            >
              <Popup className="station-popup" closeButton={false} maxWidth={280} autoPanPaddingTopLeft={[24, 64]} autoPanPaddingBottomRight={[24, 24]}>
                <button type="button" className="station-popup__body" onClick={() => onOpen(station)}>
                  <strong>{shortName(station.name)}</strong>
                  <span className={`station-popup__meta station-popup__meta--${stationState(station)}`}>
                    {counted(counts.available, 'disponible')}
                    <ChevronRight size={16} strokeWidth={2} aria-hidden />
                  </span>
                </button>
              </Popup>
            </Marker>
          )
        })}
        {userPosition && <CircleMarker center={userPosition} radius={8} className="map-me" />}
        <MapControls onLocated={onLocated} />
      </MapContainer>
      <Legend />
    </div>
  )
}
