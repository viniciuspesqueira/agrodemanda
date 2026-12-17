import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, Save } from 'lucide-react'
import { usePainel } from './PainelLayout'
import { supabase, type Historico, type Prioridade, type Status } from '../../lib/supabase'
import { useAuth } from '../../lib/auth'
import { PRIORIDADES, STATUS, dataBR } from '../../lib/constantes'
import { PrioridadeBadge, StatusBadge } from '../../components/Badges'
import LinhaDoTempo from '../../components/LinhaDoTempo'
import { MapaDemandas } from '../../components/Mapas'

export default function DetalheDemanda() {
  const { id } = useParams()
  const { demandas, recarregar } = usePainel()
  const { session, perfil } = useAuth()
  const d = demandas.find((x) => x.id === id)
  const [historico, setHistorico] = useState<Historico[]>([])
  const [fotos, setFotos] = useState<string[]>([])
  const [form, setForm] = useState({ status: '' as Status, prioridade: '' as Prioridade, responsavel: '', data_programada: '', observacao: '' })
  const [msg, setMsg] = useState('')
  const [salvando, setSalvando] = useState(false)

  async function carregarHistorico() {
    const { data } = await supabase.from('historico_demanda').select('*').eq('demanda_id', id!).order('created_at')
    setHistorico(data ?? [])
  }

  useEffect(() => {
    if (!d) return
    setForm({ status: d.status, prioridade: d.prioridade, responsavel: d.responsavel ?? '', data_programada: d.data_programada ?? '', observacao: '' })
    carregarHistorico()
    supabase.from('demanda_fotos').select('path').eq('demanda_id', d.id).then(async ({ data }) => {
      if (!data?.length) return setFotos([])
      const { data: urls } = await supabase.storage.from('demandas').createSignedUrls(data.map((f) => f.path), 3600)
      setFotos((urls ?? []).map((u) => u.signedUrl).filter(Boolean) as string[])
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [d?.id, d?.status])

  if (!d) return <p>Carregando demanda…</p>

  async function salvar() {
    setSalvando(true)
    setMsg('')
    const mudouStatus = form.status !== d!.status
    // Se o status mudou, o trigger do banco grava no histórico usando "observacao_status"
    const { error } = await supabase.from('demandas').update({
      status: form.status,
      prioridade: form.prioridade,
      responsavel: form.responsavel || null,
      data_programada: form.data_programada || null,
      observacao_status: mudouStatus ? form.observacao || null : null,
    }).eq('id', d!.id)
    // Observação sem mudança de status: grava direto no histórico
    if (!error && !mudouStatus && form.observacao.trim()) {
      await supabase.from('historico_demanda').insert({
        demanda_id: d!.id, status_anterior: d!.status, status_novo: d!.status,
        observacao: form.observacao.trim(), autor_id: session!.user.id, autor_nome: perfil?.nome ?? 'Secretaria',
      })
    }
    setSalvando(false)
    if (error) return setMsg('Erro ao salvar: ' + error.message)
    setMsg('Alterações salvas!')
    setForm((f) => ({ ...f, observacao: '' }))
    recarregar()
    carregarHistorico()
  }

  return (
    <div className="space-y-4">
      <Link to="/secretaria/demandas" className="no-print inline-flex items-center gap-1 font-semibold text-mata-800"><ArrowLeft className="size-4" aria-hidden /> Demandas</Link>
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-3xl font-extrabold">{d.protocolo}</h1>
        <StatusBadge status={d.status} />
        <PrioridadeBadge prioridade={d.prioridade} />
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          <div className="card">
            <dl className="grid grid-cols-2 gap-4 text-sm md:grid-cols-3">
              {[
                ['Serviço', d.tipos_servico?.nome], ['Comunidade', d.comunidades?.nome], ['Tipo', d.tipo === 'coletiva' ? `Coletiva — ${d.associacoes?.nome}` : 'Individual'],
                ['Solicitante', d.perfis?.nome], ['Telefone', d.perfis?.telefone ?? '—'], ['CPF', d.perfis?.cpf ?? '—'],
                ['Agricultores', d.qtd_beneficiados], ['Área estimada', d.area_ha ? `${d.area_ha} ha` : '—'], ['Registrada em', dataBR(d.created_at)],
              ].map(([k, v]) => (
                <div key={k as string}><dt className="text-stone-500">{k}</dt><dd className="font-semibold">{v}</dd></div>
              ))}
            </dl>
            <p className="mt-4 rounded-xl bg-stone-50 p-4">{d.descricao}</p>
            {fotos.length > 0 && (
              <div className="mt-4 flex gap-2 overflow-x-auto">
                {fotos.map((u) => <a key={u} href={u} target="_blank" rel="noreferrer"><img src={u} alt="Anexo" className="h-28 rounded-lg object-cover" /></a>)}
              </div>
            )}
          </div>
          <div className="card p-2"><MapaDemandas demandas={[d]} altura="h-64" /></div>
        </div>

        <div className="space-y-4">
          <div className="card no-print space-y-3">
            <h2 className="text-lg font-bold">Atendimento</h2>
            <div>
              <label className="label" htmlFor="st">Status</label>
              <select id="st" className="input" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as Status })}>
                {STATUS.map((s) => <option key={s}>{s}</option>)}
              </select>
            </div>
            <div>
              <label className="label" htmlFor="pr">Prioridade</label>
              <select id="pr" className="input" value={form.prioridade} onChange={(e) => setForm({ ...form, prioridade: e.target.value as Prioridade })}>
                {PRIORIDADES.map((p) => <option key={p}>{p}</option>)}
              </select>
            </div>
            <div>
              <label className="label" htmlFor="resp">Responsável (equipe/setor)</label>
              <input id="resp" className="input" placeholder="Ex.: Equipe de máquinas" value={form.responsavel} onChange={(e) => setForm({ ...form, responsavel: e.target.value })} />
            </div>
            <div>
              <label className="label" htmlFor="dp">Data programada</label>
              <input id="dp" type="date" className="input" value={form.data_programada} onChange={(e) => setForm({ ...form, data_programada: e.target.value })} />
            </div>
            <div>
              <label className="label" htmlFor="obs">Observação (vai para o histórico)</label>
              <textarea id="obs" rows={3} className="input" value={form.observacao} onChange={(e) => setForm({ ...form, observacao: e.target.value })} />
            </div>
            <button className="btn-primary w-full" onClick={salvar} disabled={salvando}><Save className="size-4" aria-hidden /> {salvando ? 'Salvando…' : 'Salvar'}</button>
            {msg && <p role="status" className="text-sm font-semibold text-mata-800">{msg}</p>}
          </div>
          <div className="card">
            <h2 className="mb-3 text-lg font-bold">Histórico</h2>
            <LinhaDoTempo itens={historico} />
          </div>
        </div>
      </div>
    </div>
  )
}
