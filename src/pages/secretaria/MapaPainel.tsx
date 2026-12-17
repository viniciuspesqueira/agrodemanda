import { useState } from 'react'
import { usePainel } from './PainelLayout'
import { useCatalogos } from '../../lib/dados'
import { STATUS } from '../../lib/constantes'
import { LegendaStatus, MapaDemandas } from '../../components/Mapas'

// Status que já saíram da fila de trabalho — escondidos por padrão para o mapa não poluir
const FINALIZADAS = ['Concluída', 'Indeferida']

export default function MapaPainel() {
  const { demandas } = usePainel()
  const { tipos } = useCatalogos()
  const [status, setStatus] = useState('')
  const [servico, setServico] = useState('')
  // '' = só as em aberto (padrão), 'todos' = tudo, ou um status específico
  const passaStatus = (s: string) =>
    status === 'todos' ? true : status === '' ? !FINALIZADAS.includes(s) : s === status
  const filtradas = demandas.filter((d) => passaStatus(d.status) && (!servico || d.tipo_servico_id === servico))

  return (
    <div className="space-y-4">
      <h1 className="text-3xl font-extrabold text-mata-900">Mapa das demandas</h1>
      <div className="flex flex-wrap gap-3">
        <select aria-label="Status" className="input w-auto py-2" value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">Em aberto</option>
          <option value="todos">Todos os status</option>
          {STATUS.map((s) => <option key={s}>{s}</option>)}
        </select>
        <select aria-label="Serviço" className="input w-auto py-2" value={servico} onChange={(e) => setServico(e.target.value)}>
          <option value="">Todos os serviços</option>
          {tipos.map((t) => <option key={t.id} value={t.id}>{t.nome}</option>)}
        </select>
        <span className="self-center text-sm text-stone-600">{filtradas.length} no mapa</span>
      </div>
      <LegendaStatus />
      <div className="card p-2">
        <MapaDemandas demandas={filtradas} linkBase="/secretaria/demandas" />
      </div>
    </div>
  )
}
