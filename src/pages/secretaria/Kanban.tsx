import { useState, type DragEvent } from 'react'
import { Link } from 'react-router-dom'
import { usePainel } from './PainelLayout'
import { supabase, type Status } from '../../lib/supabase'
import { STATUS, STATUS_COR, dataBR } from '../../lib/constantes'
import { PrioridadeBadge } from '../../components/Badges'

// Quadro Kanban: arrastar um cartão para outra coluna muda o status da demanda
export default function Kanban() {
  const { demandas, recarregar } = usePainel()
  const [sobre, setSobre] = useState<Status | null>(null)
  const [erro, setErro] = useState('')

  async function soltar(e: DragEvent, status: Status) {
    e.preventDefault()
    setSobre(null)
    const id = e.dataTransfer.getData('text/plain')
    const d = demandas.find((x) => x.id === id)
    if (!d || d.status === status) return
    const { error } = await supabase.from('demandas').update({ status, observacao_status: 'Status alterado pelo quadro Kanban.' }).eq('id', id)
    if (error) setErro(error.message)
    recarregar()
  }

  return (
    <div>
      <h1 className="text-3xl font-extrabold text-mata-900">Quadro de atendimento</h1>
      <p className="text-stone-600">Arraste os cartões entre as colunas para atualizar o status.</p>
      {erro && <p role="alert" className="mt-2 text-red-700">{erro}</p>}
      <div className="mt-4 flex gap-3 overflow-x-auto pb-4">
        {STATUS.map((s) => {
          const lista = demandas.filter((d) => d.status === s)
          return (
            <div
              key={s}
              onDragOver={(e) => { e.preventDefault(); setSobre(s) }}
              onDragLeave={() => setSobre(null)}
              onDrop={(e) => soltar(e, s)}
              className={`w-64 shrink-0 rounded-2xl p-2 transition ${sobre === s ? 'bg-sol-300/40' : 'bg-stone-100'}`}
            >
              <div className="mb-2 flex items-center justify-between px-2 py-1">
                <span className="flex items-center gap-2 font-bold">
                  <span className="size-3 rounded-full" style={{ background: STATUS_COR[s].hex }} /> {s}
                </span>
                <span className="rounded-full bg-white px-2 text-sm font-semibold">{lista.length}</span>
              </div>
              <div className="max-h-[65vh] space-y-2 overflow-y-auto">
                {lista.map((d) => (
                  <div
                    key={d.id}
                    draggable
                    onDragStart={(e) => e.dataTransfer.setData('text/plain', d.id)}
                    className="cursor-grab rounded-xl bg-white p-3 text-sm shadow-sm ring-1 ring-stone-200 active:cursor-grabbing"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <Link to={`/secretaria/demandas/${d.id}`} className="font-bold text-mata-800 hover:underline">{d.protocolo}</Link>
                      <PrioridadeBadge prioridade={d.prioridade} />
                    </div>
                    <p className="mt-1 font-semibold">{d.tipos_servico?.nome}</p>
                    <p className="text-stone-500">{d.comunidades?.nome} · {dataBR(d.created_at)}</p>
                  </div>
                ))}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
