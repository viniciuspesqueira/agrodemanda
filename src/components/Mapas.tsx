import { useEffect } from 'react'
import L from 'leaflet'
import { CircleMarker, MapContainer, Marker, Popup, TileLayer, useMapEvents } from 'react-leaflet'
import type {} from 'leaflet.markercluster' // só traz os tipos (L.MarkerCluster)
import MarkerClusterGroup from 'react-leaflet-cluster'
import 'react-leaflet-cluster/dist/assets/MarkerCluster.css'
import { Link } from 'react-router-dom'
import { CENTRO_MUNICIPIO, STATUS, STATUS_COR, dataBR } from '../lib/constantes'
import type { Demanda, Status } from '../lib/supabase'

const Tiles = () => (
  <TileLayer
    attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
    url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
  />
)

function Cliques({ ponto, aoEscolher }: { ponto: [number, number] | null; aoEscolher: (p: [number, number]) => void }) {
  const mapa = useMapEvents({ click: (e) => aoEscolher([e.latlng.lat, e.latlng.lng]) })
  // Quando o ponto muda (ex.: GPS), centraliza o mapa nele
  useEffect(() => {
    if (ponto) mapa.setView(ponto, Math.max(mapa.getZoom(), 14))
  }, [ponto, mapa])
  return null
}

// Mapa para o agricultor escolher o ponto da demanda clicando
export function MapaSeletor({ ponto, aoEscolher }: { ponto: [number, number] | null; aoEscolher: (p: [number, number]) => void }) {
  return (
    <MapContainer center={ponto ?? CENTRO_MUNICIPIO} zoom={12} className="h-72 w-full rounded-xl">
      <Tiles />
      <Cliques ponto={ponto} aoEscolher={aoEscolher} />
      {ponto && <CircleMarker center={ponto} radius={12} pathOptions={{ color: '#166534', fillColor: '#facc15', fillOpacity: 0.9 }} />}
    </MapContainer>
  )
}

// Bolinha colorida de cada status (um ícone por status, criado uma vez só)
const ICONE_STATUS = Object.fromEntries(
  STATUS.map((s) => [
    s,
    L.divIcon({
      className: '',
      html: `<span style="display:block;width:18px;height:18px;border-radius:9999px;background:${STATUS_COR[s].hex};border:2px solid #fff;box-shadow:0 1px 3px rgb(0 0 0 / .35)"></span>`,
      iconSize: [18, 18],
      iconAnchor: [9, 9],
      popupAnchor: [0, -9],
    }),
  ]),
) as Record<Status, L.DivIcon>

// Bolha que agrupa vários pontos próximos: mostra quantos são e
// usa a cor do status mais "atrasado" lá dentro (Recebida vem antes de Concluída)
function iconeGrupo(grupo: L.MarkerCluster) {
  const indices = grupo.getAllChildMarkers().map((m) => STATUS.findIndex((s) => ICONE_STATUS[s] === m.options.icon))
  const cor = STATUS_COR[STATUS[Math.min(...indices)] ?? 'Recebida'].hex
  const total = grupo.getChildCount()
  const tamanho = total < 10 ? 34 : total < 50 ? 42 : 50
  return L.divIcon({
    className: '',
    html: `<span style="display:flex;align-items:center;justify-content:center;width:${tamanho}px;height:${tamanho}px;border-radius:9999px;background:${cor};color:#fff;font-weight:800;font-size:14px;border:3px solid #fff;box-shadow:0 1px 4px rgb(0 0 0 / .4)">${total}</span>`,
    iconSize: [tamanho, tamanho],
  })
}

// Mapa com várias demandas, coloridas pelo status.
// Pontos próximos viram uma bolha com o total; demandas no mesmo lugar se abrem em leque ao clicar.
export function MapaDemandas({ demandas, altura = 'h-[32rem]', linkBase }: { demandas: Demanda[]; altura?: string; linkBase?: string }) {
  const comPonto = demandas.filter((d) => d.latitude != null && d.longitude != null)
  return (
    <MapContainer center={CENTRO_MUNICIPIO} zoom={11} className={`${altura} w-full rounded-xl`}>
      <Tiles />
      <MarkerClusterGroup iconCreateFunction={iconeGrupo} maxClusterRadius={50} showCoverageOnHover={false}>
        {comPonto.map((d) => (
          <Marker key={d.id} position={[d.latitude!, d.longitude!]} icon={ICONE_STATUS[d.status]}>
            <Popup>
              <strong>{d.protocolo}</strong>
              <br />
              {d.tipos_servico?.nome} — {d.comunidades?.nome}
              <br />
              {/* Quem pediu e quando: ajuda a separar demandas iguais no mesmo ponto */}
              Pedido por: {d.perfis?.nome ?? d.associacoes?.nome ?? '—'} · em {dataBR(d.created_at)}
              <br />
              Status: {d.status}
              {linkBase && (
                <>
                  <br />
                  <Link to={`${linkBase}/${d.id}`}>Abrir demanda →</Link>
                </>
              )}
            </Popup>
          </Marker>
        ))}
      </MarkerClusterGroup>
    </MapContainer>
  )
}

export function LegendaStatus() {
  return (
    <div className="flex flex-wrap gap-3 text-sm">
      {Object.entries(STATUS_COR).map(([s, c]) => (
        <span key={s} className="inline-flex items-center gap-1.5">
          <span className="size-3 rounded-full" style={{ background: c.hex }} /> {s}
        </span>
      ))}
    </div>
  )
}
