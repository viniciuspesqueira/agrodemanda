import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ChevronDown, CloudOff, Plus } from 'lucide-react'
import { ehErroDeRede, useOnline, usePendentes } from '../../lib/offline'
import { BotaoInstalar } from '../../components/Conexao'
import { DEMANDA_SELECT, supabase, type Demanda, type Historico } from '../../lib/supabase'
import { useAuth } from '../../lib/auth'
import { StatusBadge } from '../../components/Badges'
import LinhaDoTempo from '../../components/LinhaDoTempo'
import { dataBR, dataHoraBR, iconeServico } from '../../lib/constantes'

export default function MinhasDemandas() {
  const { perfil } = useAuth()
  const [demandas, setDemandas] = useState<Demanda[] | null>(null)
  const [aberta, setAberta] = useState<string | null>(null)
  const [historico, setHistorico] = useState<Historico[]>([])
  const [fotos, setFotos] = useState<string[]>([])

  const pendentes = usePendentes()
  const online = useOnline()
  const [semInternet, setSemInternet] = useState(false)

  useEffect(() => {
    // A RLS do banco já garante que o agricultor só recebe as demandas dele
    const carregar = () => {
      if (!navigator.onLine) return setSemInternet(true)
      supabase.from('demandas').select(DEMANDA_SELECT).order('created_at', { ascending: false })
        .then(({ data, error }) => {
          if (!error) { setDemandas((data as Demanda[]) ?? []); setSemInternet(false) }
          else if (ehErroDeRede(error)) setSemInternet(true)
        })
    }
    carregar()
    // Quando a fila offline é enviada, recarrega para mostrar os novos protocolos
    window.addEventListener('fila-mudou', carregar)
    return () => window.removeEventListener('fila-mudou', carregar)
  }, [online]) // "online" aqui faz a lista ser buscada de novo quando o sinal volta

  async function abrir(id: string) {
    if (aberta === id) return setAberta(null)
    setAberta(id)
    setHistorico([])
    setFotos([])
    const [{ data: h }, { data: f }] = await Promise.all([
      supabase.from('historico_demanda').select('*').eq('demanda_id', id).order('created_at'),
      supabase.from('demanda_fotos').select('path').eq('demanda_id', id),
    ])
    setHistorico(h ?? [])
    if (f?.length) {
      const { data: urls } = await supabase.storage.from('demandas').createSignedUrls(f.map((x) => x.path), 3600)
      setFotos((urls ?? []).map((u) => u.signedUrl).filter(Boolean) as string[])
    }
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-stone-500">Olá, {perfil?.nome?.split(' ')[0] ?? 'agricultor'}!</p>
          <h1 className="text-3xl font-extrabold text-mata-900">Minhas demandas</h1>
        </div>
        <Link to="/agricultor/nova" className="btn-sol w-full text-lg sm:w-auto">
          <Plus aria-hidden /> Nova demanda
        </Link>
      </div>

      <BotaoInstalar className="mt-4" />

      {pendentes.length > 0 && (
        <section className="mt-6" aria-label="Demandas esperando internet">
          <h2 className="mb-2 flex items-center gap-2 font-bold text-terra-800">
            <CloudOff className="size-5" aria-hidden /> Esperando internet para enviar ({pendentes.length})
          </h2>
          <ul className="space-y-2">
            {pendentes.map((p) => (
              <li key={p.id} className="card flex items-center justify-between gap-3 border-2 border-dashed border-terra-600 p-4">
                <span>
                  <span className="block font-bold">{p.resumo}</span>
                  <span className="text-sm text-stone-500">Guardada em {dataHoraBR(p.criadaEm)} · {p.fotos.length} foto(s)</span>
                </span>
                <span className="rounded-full bg-terra-100 px-3 py-1 text-xs font-bold text-terra-800">No celular</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {demandas === null && semInternet && (
        <p className="card mt-6 text-stone-700">
          Sem internet, não dá para mostrar a situação das demandas já enviadas. Ela aparece aqui quando o sinal voltar.
          Enquanto isso, você pode tocar em <strong>Nova demanda</strong> normalmente.
        </p>
      )}
      {demandas === null && !semInternet && <p className="mt-8 text-stone-500">Carregando…</p>}
      {demandas?.length === 0 && pendentes.length === 0 && (
        <div className="card mt-8 text-center">
          <p className="text-lg">Você ainda não registrou nenhuma demanda.</p>
          <Link to="/agricultor/nova" className="btn-primary mt-4">Registrar a primeira</Link>
        </div>
      )}

      <ul className="mt-6 space-y-3">
        {demandas?.map((d) => {
          const Icone = iconeServico(d.tipos_servico?.slug)
          return (
            <li key={d.id} className="card p-0">
              <button className="flex w-full items-center gap-4 p-4 text-left" onClick={() => abrir(d.id)} aria-expanded={aberta === d.id}>
                <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-mata-50 text-mata-800">
                  <Icone aria-hidden />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block font-bold">{d.tipos_servico?.nome}</span>
                  <span className="block text-sm text-stone-500">{d.protocolo} · {d.comunidades?.nome} · {dataBR(d.created_at)}</span>
                </span>
                <StatusBadge status={d.status} />
                <ChevronDown className={`shrink-0 transition ${aberta === d.id ? 'rotate-180' : ''}`} aria-hidden />
              </button>
              {aberta === d.id && (
                <div className="border-t border-stone-100 p-4">
                  <p className="mb-4 text-stone-700">{d.descricao}</p>
                  {d.data_programada && <p className="mb-4 font-semibold text-violet-800">Atendimento programado para {dataBR(d.data_programada)}</p>}
                  {fotos.length > 0 && (
                    <div className="mb-4 flex gap-2 overflow-x-auto">
                      {fotos.map((u) => <img key={u} src={u} alt="Foto da demanda" className="h-24 rounded-lg object-cover" />)}
                    </div>
                  )}
                  <LinhaDoTempo itens={historico} />
                </div>
              )}
            </li>
          )
        })}
      </ul>
    </div>
  )
}
