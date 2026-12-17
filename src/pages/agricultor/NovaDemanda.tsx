import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, ArrowRight, Camera, CheckCircle2, CloudOff, LocateFixed, User, Users, X } from 'lucide-react'
import { useAuth } from '../../lib/auth'
import { ehErroDeRede, enviarDemanda, guardarPendente, type DemandaNova } from '../../lib/offline'
import { useCatalogos } from '../../lib/dados'
import { iconeServico } from '../../lib/constantes'
import { MapaSeletor } from '../../components/Mapas'

const PASSOS = ['Quem pede', 'Serviço', 'Local', 'Detalhes', 'Fotos', 'Revisão']

export default function NovaDemanda() {
  const { perfil, session } = useAuth()
  const { comunidades, tipos, associacoes } = useCatalogos()
  const [passo, setPasso] = useState(0)
  const [erro, setErro] = useState('')
  const [enviando, setEnviando] = useState(false)
  const [protocolo, setProtocolo] = useState<string | null>(null)
  const [guardada, setGuardada] = useState(false)

  // Todos os dados do formulário ficam num único objeto
  const [d, setD] = useState({
    tipo: 'individual' as 'individual' | 'coletiva',
    associacao_id: perfil?.associacao_id ?? '',
    tipo_servico_id: '',
    comunidade_id: perfil?.comunidade_id ?? '',
    ponto: null as [number, number] | null,
    descricao: '',
    qtd_beneficiados: 1,
    area_ha: '',
  })
  const [fotos, setFotos] = useState<File[]>([])

  const tipoEscolhido = tipos.find((t) => t.id === d.tipo_servico_id)
  const comunidade = comunidades.find((c) => c.id === d.comunidade_id)
  const associacao = associacoes.find((a) => a.id === d.associacao_id)

  // Regras para poder avançar em cada passo
  const podeAvancar = [
    d.tipo === 'individual' || !!d.associacao_id,
    !!d.tipo_servico_id,
    !!d.comunidade_id,
    d.descricao.trim().length >= 5 && d.qtd_beneficiados >= 1,
    true,
    true,
  ][passo]

  function usarGPS() {
    setErro('')
    if (!navigator.geolocation) return setErro('Seu aparelho não tem GPS disponível.')
    navigator.geolocation.getCurrentPosition(
      (pos) => setD({ ...d, ponto: [pos.coords.latitude, pos.coords.longitude] }),
      () => setErro('Não foi possível pegar a localização. Toque no mapa para marcar o local.'),
      { enableHighAccuracy: true, timeout: 10000 },
    )
  }

  async function enviar() {
    if (!perfil || !session) return setErro('Entre na sua conta para enviar a demanda.')
    setEnviando(true)
    setErro('')
    // Se não marcou no mapa, usa o ponto da comunidade
    const ponto = d.ponto ?? (comunidade?.latitude ? [comunidade.latitude, comunidade.longitude!] : null)
    const dados: DemandaNova = {
      tipo: d.tipo,
      solicitante_id: perfil.id,
      associacao_id: d.tipo === 'coletiva' ? d.associacao_id : null,
      comunidade_id: d.comunidade_id,
      tipo_servico_id: d.tipo_servico_id,
      descricao: d.descricao.trim(),
      qtd_beneficiados: d.qtd_beneficiados,
      area_ha: d.area_ha ? Number(d.area_ha.replace(',', '.')) : null,
      latitude: ponto?.[0] ?? null,
      longitude: ponto?.[1] ?? null,
    }
    try {
      // Se o aparelho já sabe que está sem sinal, nem tenta enviar (evita esperar à toa)
      if (!navigator.onLine) throw new Error('sem internet')
      const r = await enviarDemanda(dados, fotos, session.user.id)
      setProtocolo(r.protocolo)
    } catch (e) {
      if (ehErroDeRede(e as Error)) {
        // Sem internet: guarda no celular e envia depois, sozinho
        await guardarPendente({ dados, fotos, resumo: `${tipoEscolhido?.nome} · ${comunidade?.nome}` })
        setGuardada(true)
      } else {
        setErro('Não foi possível enviar. Tente de novo em instantes.')
      }
    }
    setEnviando(false)
  }

  function recomecar() {
    setProtocolo(null)
    setGuardada(false)
    setPasso(0)
    setFotos([])
    setD({ ...d, tipo_servico_id: '', descricao: '', ponto: null, area_ha: '', qtd_beneficiados: 1 })
  }

  // Sem internet: a demanda ficou guardada no aparelho
  if (guardada) {
    return (
      <div className="mx-auto max-w-lg px-4 py-12 text-center">
        <CloudOff className="mx-auto size-20 text-terra-600" aria-hidden />
        <h1 className="mt-4 text-3xl font-extrabold">Demanda guardada no celular</h1>
        <p className="mt-3 text-lg text-stone-700">
          Você está sem internet agora. <strong>Não precisa fazer nada:</strong> quando o sinal voltar, o app envia
          sozinho e você recebe o número do protocolo em "Minhas demandas".
        </p>
        <div className="mt-6 flex flex-col gap-3">
          <Link to="/agricultor" className="btn-primary text-lg">Ver minhas demandas</Link>
          <button className="btn-ghost" onClick={recomecar}>Registrar outra demanda</button>
        </div>
      </div>
    )
  }

  // Tela de sucesso com o protocolo em destaque
  if (protocolo) {
    return (
      <div className="mx-auto max-w-lg px-4 py-12 text-center">
        <CheckCircle2 className="mx-auto size-20 text-mata-600" aria-hidden />
        <h1 className="mt-4 text-3xl font-extrabold">Demanda enviada!</h1>
        <p className="mt-2 text-stone-600">Guarde o número do seu protocolo:</p>
        <p className="my-5 rounded-2xl border-4 border-dashed border-sol-400 bg-white py-5 text-3xl font-extrabold tracking-wider">{protocolo}</p>
        <p className="text-stone-600">A Secretaria vai analisar seu pedido. Você pode acompanhar aqui no app ou pela consulta de protocolo.</p>
        <div className="mt-6 flex flex-col gap-3">
          <Link to="/agricultor" className="btn-primary text-lg">Ver minhas demandas</Link>
          <button className="btn-ghost" onClick={recomecar}>Registrar outra demanda</button>
        </div>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-6">
      <Link to="/agricultor" className="inline-flex items-center gap-1 font-semibold text-mata-800"><ArrowLeft className="size-4" aria-hidden /> Voltar</Link>
      <h1 className="mt-2 text-2xl font-extrabold text-mata-900">Nova demanda</h1>

      {/* Barra de progresso */}
      <div className="mt-4" aria-label={`Passo ${passo + 1} de ${PASSOS.length}: ${PASSOS[passo]}`}>
        <div className="flex gap-1">
          {PASSOS.map((p, i) => <div key={p} className={`h-2 flex-1 rounded-full ${i <= passo ? 'bg-mata-700' : 'bg-stone-200'}`} />)}
        </div>
        <p className="mt-2 text-sm font-semibold text-stone-600">Passo {passo + 1} de {PASSOS.length} · {PASSOS[passo]}</p>
      </div>

      <div className="card mt-4">
        {passo === 0 && (
          <fieldset>
            <legend className="mb-4 text-xl font-bold">Quem está pedindo?</legend>
            <div className="grid gap-3 sm:grid-cols-2">
              {([['individual', User, 'Só para mim', 'Pedido do agricultor'], ['coletiva', Users, 'Para a associação', 'Pedido coletivo da comunidade']] as const).map(
                ([valor, Icone, titulo, sub]) => (
                  <button
                    key={valor}
                    type="button"
                    onClick={() => setD({ ...d, tipo: valor })}
                    aria-pressed={d.tipo === valor}
                    className={`rounded-2xl border-4 p-5 text-left ${d.tipo === valor ? 'border-mata-700 bg-mata-50' : 'border-stone-200'}`}
                  >
                    <Icone className="size-10 text-mata-800" aria-hidden />
                    <p className="mt-2 text-lg font-bold">{titulo}</p>
                    <p className="text-sm text-stone-600">{sub}</p>
                  </button>
                ),
              )}
            </div>
            {d.tipo === 'coletiva' && (
              <div className="mt-4">
                <label className="label" htmlFor="assoc">Qual associação?</label>
                <select id="assoc" className="input" value={d.associacao_id} onChange={(e) => setD({ ...d, associacao_id: e.target.value })}>
                  <option value="">Selecione…</option>
                  {associacoes.map((a) => <option key={a.id} value={a.id}>{a.nome}</option>)}
                </select>
              </div>
            )}
          </fieldset>
        )}

        {passo === 1 && (
          <fieldset>
            <legend className="mb-4 text-xl font-bold">Do que você precisa?</legend>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {tipos.filter((t) => t.ativo).map((t) => {
                const Icone = iconeServico(t.slug)
                const sel = d.tipo_servico_id === t.id
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setD({ ...d, tipo_servico_id: t.id })}
                    aria-pressed={sel}
                    className={`flex min-h-28 flex-col items-center justify-center gap-2 rounded-2xl border-4 p-3 text-center text-sm font-bold ${sel ? 'border-mata-700 bg-mata-50' : 'border-stone-200 hover:border-mata-600'}`}
                  >
                    <Icone className="size-8 text-mata-800" aria-hidden />
                    {t.nome}
                  </button>
                )
              })}
            </div>
          </fieldset>
        )}

        {passo === 2 && (
          <div className="space-y-4">
            <h2 className="text-xl font-bold">Onde é?</h2>
            <div>
              <label className="label" htmlFor="com">Comunidade</label>
              <select id="com" className="input" value={d.comunidade_id} onChange={(e) => setD({ ...d, comunidade_id: e.target.value })}>
                <option value="">Selecione…</option>
                {comunidades.map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}
              </select>
            </div>
            <button type="button" className="btn-sol w-full text-lg" onClick={usarGPS}>
              <LocateFixed aria-hidden /> Usar minha localização
            </button>
            <p className="text-sm text-stone-600">Ou toque no mapa para marcar o local exato:</p>
            <MapaSeletor ponto={d.ponto} aoEscolher={(p) => setD({ ...d, ponto: p })} />
            {d.ponto && <p className="text-sm font-semibold text-mata-800">📍 Local marcado ({d.ponto[0].toFixed(5)}, {d.ponto[1].toFixed(5)})</p>}
          </div>
        )}

        {passo === 3 && (
          <div className="space-y-4">
            <h2 className="text-xl font-bold">Conte mais</h2>
            <div>
              <label className="label" htmlFor="desc">Descreva a necessidade</label>
              <textarea id="desc" rows={4} className="input" placeholder="Ex.: preciso de preparo de solo para plantar milho antes das chuvas" value={d.descricao} onChange={(e) => setD({ ...d, descricao: e.target.value })} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="label" htmlFor="qtd">Nº de agricultores</label>
                <input id="qtd" type="number" min={1} inputMode="numeric" className="input" value={d.qtd_beneficiados} onChange={(e) => setD({ ...d, qtd_beneficiados: Number(e.target.value) })} />
              </div>
              <div>
                <label className="label" htmlFor="area">Área (hectares)</label>
                <input id="area" inputMode="decimal" className="input" placeholder="Ex.: 2,5" value={d.area_ha} onChange={(e) => setD({ ...d, area_ha: e.target.value })} />
              </div>
            </div>
          </div>
        )}

        {passo === 4 && (
          <div className="space-y-4">
            <h2 className="text-xl font-bold">Fotos ou documentos (opcional)</h2>
            <label className="btn-ghost w-full cursor-pointer text-lg">
              <Camera aria-hidden /> Tirar foto ou escolher arquivo
              <input
                type="file"
                accept="image/*,application/pdf"
                capture="environment"
                multiple
                className="sr-only"
                onChange={(e) => setFotos([...fotos, ...Array.from(e.target.files ?? [])].slice(0, 5))}
              />
            </label>
            <div className="flex flex-wrap gap-3">
              {fotos.map((f, i) => (
                <div key={i} className="relative">
                  {f.type.startsWith('image/')
                    ? <img src={URL.createObjectURL(f)} alt={f.name} className="size-24 rounded-xl object-cover" />
                    : <div className="grid size-24 place-items-center rounded-xl bg-stone-100 p-2 text-xs">{f.name}</div>}
                  <button type="button" aria-label="Remover" onClick={() => setFotos(fotos.filter((_, j) => j !== i))} className="absolute -right-2 -top-2 rounded-full bg-red-600 p-1 text-white">
                    <X className="size-4" />
                  </button>
                </div>
              ))}
            </div>
            <p className="text-sm text-stone-500">Até 5 arquivos.</p>
          </div>
        )}

        {passo === 5 && (
          <div>
            <h2 className="mb-4 text-xl font-bold">Confira antes de enviar</h2>
            <dl className="space-y-2">
              {[
                ['Tipo', d.tipo === 'coletiva' ? `Coletiva — ${associacao?.nome}` : 'Individual'],
                ['Serviço', tipoEscolhido?.nome],
                ['Comunidade', comunidade?.nome],
                ['Local no mapa', d.ponto ? 'Marcado' : 'Usar o centro da comunidade'],
                ['Descrição', d.descricao],
                ['Agricultores', d.qtd_beneficiados],
                ['Área', d.area_ha ? `${d.area_ha} ha` : '—'],
                ['Fotos', fotos.length],
              ].map(([k, v]) => (
                <div key={k as string} className="flex justify-between gap-4 border-b border-stone-100 pb-2">
                  <dt className="text-stone-500">{k}</dt>
                  <dd className="text-right font-semibold">{v}</dd>
                </div>
              ))}
            </dl>
          </div>
        )}

        {erro && <p role="alert" className="mt-4 rounded-xl bg-red-50 p-3 font-semibold text-red-800">{erro}</p>}
      </div>

      <div className="mt-4 flex gap-3">
        {passo > 0 && (
          <button className="btn-ghost flex-1 text-lg" onClick={() => setPasso(passo - 1)}>
            <ArrowLeft aria-hidden /> Voltar
          </button>
        )}
        {passo < PASSOS.length - 1 ? (
          <button className="btn-primary flex-1 text-lg" disabled={!podeAvancar} onClick={() => setPasso(passo + 1)}>
            Continuar <ArrowRight aria-hidden />
          </button>
        ) : (
          <button className="btn-sol flex-1 text-lg" disabled={enviando} onClick={enviar}>
            {enviando ? 'Enviando…' : 'Enviar demanda'} <CheckCircle2 aria-hidden />
          </button>
        )}
      </div>
    </div>
  )
}
