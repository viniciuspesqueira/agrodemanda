import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Download, Printer } from 'lucide-react'
import { usePainel } from './PainelLayout'
import { useCatalogos, baixarCSV } from '../../lib/dados'
import { PRIORIDADES, STATUS, dataBR } from '../../lib/constantes'
import { PrioridadeBadge, StatusBadge } from '../../components/Badges'

const VAZIO = { busca: '', comunidade: '', servico: '', status: '', prioridade: '', tipo: '', de: '', ate: '' }

export default function ListaDemandas() {
  const { demandas, carregando } = usePainel()
  const { comunidades, tipos } = useCatalogos()
  const [f, setF] = useState(VAZIO)
  const set = (k: keyof typeof VAZIO) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value })

  // Aplica todos os filtros escolhidos
  const filtradas = useMemo(() => demandas.filter((d) =>
    (!f.busca || d.protocolo.toLowerCase().includes(f.busca.toLowerCase()) || d.perfis?.nome.toLowerCase().includes(f.busca.toLowerCase())) &&
    (!f.comunidade || d.comunidade_id === f.comunidade) &&
    (!f.servico || d.tipo_servico_id === f.servico) &&
    (!f.status || d.status === f.status) &&
    (!f.prioridade || d.prioridade === f.prioridade) &&
    (!f.tipo || d.tipo === f.tipo) &&
    (!f.de || d.created_at.slice(0, 10) >= f.de) &&
    (!f.ate || d.created_at.slice(0, 10) <= f.ate),
  ), [demandas, f])

  function exportar() {
    baixarCSV(`demandas-agrodemanda-${new Date().toISOString().slice(0, 10)}.csv`, [
      ['Protocolo', 'Data', 'Comunidade', 'Serviço', 'Tipo', 'Associação', 'Solicitante', 'Agricultores', 'Área (ha)', 'Status', 'Prioridade', 'Responsável', 'Programada', 'Conclusão', 'Descrição'],
      ...filtradas.map((d) => [
        d.protocolo, dataBR(d.created_at), d.comunidades?.nome, d.tipos_servico?.nome, d.tipo, d.associacoes?.nome, d.perfis?.nome,
        d.qtd_beneficiados, d.area_ha, d.status, d.prioridade, d.responsavel, dataBR(d.data_programada), dataBR(d.data_conclusao), d.descricao,
      ]),
    ])
  }

  const sel = 'input py-2 text-sm'

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-extrabold text-mata-900">Demandas</h1>
        <div className="no-print flex gap-2">
          <button className="btn-ghost py-2" onClick={exportar}><Download className="size-4" aria-hidden /> Exportar CSV</button>
          <button className="btn-ghost py-2" onClick={() => window.print()}><Printer className="size-4" aria-hidden /> Imprimir / PDF</button>
        </div>
      </div>

      <div className="no-print card mt-4 grid grid-cols-2 gap-3 md:grid-cols-4">
        <input aria-label="Buscar" className={`${sel} col-span-2 md:col-span-1`} placeholder="Buscar por protocolo ou nome…" value={f.busca} onChange={set('busca')} />
        <select aria-label="Comunidade" className={sel} value={f.comunidade} onChange={set('comunidade')}>
          <option value="">Todas as comunidades</option>
          {comunidades.map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}
        </select>
        <select aria-label="Serviço" className={sel} value={f.servico} onChange={set('servico')}>
          <option value="">Todos os serviços</option>
          {tipos.map((t) => <option key={t.id} value={t.id}>{t.nome}</option>)}
        </select>
        <select aria-label="Status" className={sel} value={f.status} onChange={set('status')}>
          <option value="">Todos os status</option>
          {STATUS.map((s) => <option key={s}>{s}</option>)}
        </select>
        <select aria-label="Prioridade" className={sel} value={f.prioridade} onChange={set('prioridade')}>
          <option value="">Todas as prioridades</option>
          {PRIORIDADES.map((p) => <option key={p}>{p}</option>)}
        </select>
        <select aria-label="Tipo" className={`${sel} col-span-2 md:col-span-1`} value={f.tipo} onChange={set('tipo')}>
          <option value="">Individual e coletiva</option>
          <option value="individual">Individual</option>
          <option value="coletiva">Coletiva</option>
        </select>
        <div className="col-span-2 grid grid-cols-2 gap-3">
          <input aria-label="Data inicial" type="date" className={`${sel} min-w-0`} value={f.de} onChange={set('de')} />
          <input aria-label="Data final" type="date" className={`${sel} min-w-0`} value={f.ate} onChange={set('ate')} />
        </div>
      </div>

      <div className="mt-3 flex items-center justify-between text-sm text-stone-600">
        <span>{filtradas.length} de {demandas.length} demandas</span>
        {JSON.stringify(f) !== JSON.stringify(VAZIO) && <button className="no-print font-semibold text-mata-800 underline" onClick={() => setF(VAZIO)}>Limpar filtros</button>}
      </div>

      <h2 className="hidden print:block">Relatório AGRODEMANDA — {new Date().toLocaleDateString('pt-BR')}</h2>
      <div className="card tabela-print mt-2 overflow-x-auto p-0">
        <table className="w-full text-left text-sm">
          <thead className="bg-stone-50 text-xs uppercase text-stone-500">
            <tr>
              <th className="px-4 py-3">Protocolo</th><th className="px-4 py-3">Data</th><th className="px-4 py-3">Comunidade</th>
              <th className="px-4 py-3">Serviço</th><th className="px-4 py-3">Solicitante</th><th className="px-4 py-3">Prioridade</th><th className="px-4 py-3">Status</th>
            </tr>
          </thead>
          <tbody>
            {carregando && <tr><td className="px-4 py-6" colSpan={7}>Carregando…</td></tr>}
            {filtradas.map((d) => (
              <tr key={d.id} className="border-t border-stone-100 hover:bg-mata-50">
                <td className="px-4 py-3 font-bold"><Link className="text-mata-800 underline-offset-2 hover:underline" to={`/secretaria/demandas/${d.id}`}>{d.protocolo}</Link></td>
                <td className="px-4 py-3">{dataBR(d.created_at)}</td>
                <td className="px-4 py-3">{d.comunidades?.nome}</td>
                <td className="px-4 py-3">{d.tipos_servico?.nome}</td>
                <td className="px-4 py-3">{d.tipo === 'coletiva' ? `👥 ${d.associacoes?.nome}` : d.perfis?.nome}</td>
                <td className="px-4 py-3"><PrioridadeBadge prioridade={d.prioridade} /></td>
                <td className="px-4 py-3"><StatusBadge status={d.status} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
