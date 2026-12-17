import { useMemo } from 'react'
import { Download } from 'lucide-react'
import { usePainel } from './PainelLayout'
import { baixarCSV } from '../../lib/dados'
import { STATUS, STATUS_COR } from '../../lib/constantes'
import type { Status } from '../../lib/supabase'

// Visão agregada: Comunidade → Serviço → nº de solicitantes, hectares e situação
export default function PorComunidade() {
  const { demandas } = usePainel()

  const grupos = useMemo(() => {
    const mapa: Record<string, Record<string, { pedidos: number; agricultores: number; hectares: number; status: Partial<Record<Status, number>> }>> = {}
    demandas.forEach((d) => {
      const c = d.comunidades?.nome ?? '—'
      const s = d.tipos_servico?.nome ?? '—'
      mapa[c] ??= {}
      mapa[c][s] ??= { pedidos: 0, agricultores: 0, hectares: 0, status: {} }
      const g = mapa[c][s]
      g.pedidos++
      g.agricultores += d.qtd_beneficiados
      g.hectares += Number(d.area_ha ?? 0)
      g.status[d.status] = (g.status[d.status] ?? 0) + 1
    })
    return Object.entries(mapa).sort(([a], [b]) => a.localeCompare(b))
  }, [demandas])

  function exportar() {
    const linhas: (string | number)[][] = [['Comunidade', 'Serviço', 'Pedidos', 'Agricultores', 'Hectares', ...STATUS]]
    grupos.forEach(([c, servicos]) => Object.entries(servicos).forEach(([s, g]) =>
      linhas.push([c, s, g.pedidos, g.agricultores, g.hectares.toFixed(1), ...STATUS.map((st) => g.status[st] ?? 0)])))
    baixarCSV('demandas-por-comunidade.csv', linhas)
  }

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-extrabold text-mata-900">Demandas por comunidade</h1>
        <button className="btn-ghost no-print py-2" onClick={exportar}><Download className="size-4" aria-hidden /> Exportar CSV</button>
      </div>
      <p className="text-stone-600">Base para planejar máquinas e equipes e para apresentar ao CMDRS.</p>

      <div className="mt-4 grid gap-4 xl:grid-cols-2">
        {grupos.map(([comunidade, servicos]) => {
          const total = Object.values(servicos).reduce((s, g) => s + g.pedidos, 0)
          return (
            <div key={comunidade} className="card">
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-extrabold">{comunidade}</h2>
                <span className="rounded-full bg-mata-100 px-3 py-1 text-sm font-bold text-mata-900">{total} demandas</span>
              </div>
              <table className="mt-3 w-full text-sm">
                <thead className="text-left text-xs uppercase text-stone-500">
                  <tr><th className="py-1">Serviço</th><th>Solicit.</th><th>Área</th><th>Situação</th></tr>
                </thead>
                <tbody>
                  {Object.entries(servicos).sort((a, b) => b[1].pedidos - a[1].pedidos).map(([servico, g]) => (
                    <tr key={servico} className="border-t border-stone-100">
                      <td className="py-2 font-semibold">{servico}</td>
                      <td>{g.agricultores}</td>
                      <td>{g.hectares ? `${g.hectares.toFixed(1)} ha` : '—'}</td>
                      <td>
                        <div className="flex flex-wrap gap-1">
                          {Object.entries(g.status).map(([st, n]) => (
                            <span key={st} title={st} className="rounded px-1.5 text-xs font-bold text-white" style={{ background: STATUS_COR[st as Status].hex }}>
                              {n} {st}
                            </span>
                          ))}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )
        })}
      </div>
    </div>
  )
}
