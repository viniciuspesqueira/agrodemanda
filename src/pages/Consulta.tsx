import { useState, type FormEvent } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Search } from 'lucide-react'
import { supabase, type Historico, type Status } from '../lib/supabase'
import { StatusBadge } from '../components/Badges'
import LinhaDoTempo from '../components/LinhaDoTempo'
import { dataBR } from '../lib/constantes'

interface Resultado {
  protocolo: string; status: Status; tipo: string; servico: string; comunidade: string
  created_at: string; data_programada: string | null; data_conclusao: string | null; historico: Historico[]
}

// Página pública: qualquer pessoa consulta pelo número do protocolo.
// Usa a função "consultar_protocolo" do banco, que devolve só dados NÃO pessoais (LGPD).
export default function Consulta() {
  const [params] = useSearchParams()
  const [protocolo, setProtocolo] = useState(params.get('p') ?? '')
  const [resultado, setResultado] = useState<Resultado | null>(null)
  const [erro, setErro] = useState('')
  const [buscando, setBuscando] = useState(false)

  async function buscar(e: FormEvent) {
    e.preventDefault()
    setBuscando(true)
    setErro('')
    setResultado(null)
    const { data, error } = await supabase.rpc('consultar_protocolo', { _protocolo: protocolo })
    setBuscando(false)
    if (error) return setErro('Não foi possível consultar agora. Tente novamente.')
    if (!data) return setErro('Protocolo não encontrado. Confira o número (ex.: AGD-2026-000101).')
    setResultado(data as Resultado)
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-10">
      <h1 className="text-3xl font-extrabold text-mata-900">Consultar protocolo</h1>
      <p className="mt-2 text-stone-600">Digite o número que você recebeu ao registrar a demanda.</p>

      <form onSubmit={buscar} className="mt-6 flex flex-col gap-3 sm:flex-row">
        <label htmlFor="protocolo" className="sr-only">Número do protocolo</label>
        <input
          id="protocolo"
          className="input text-lg uppercase"
          placeholder="AGD-2026-000101"
          value={protocolo}
          onChange={(e) => setProtocolo(e.target.value)}
          required
        />
        <button className="btn-primary text-lg" disabled={buscando}>
          <Search aria-hidden /> {buscando ? 'Buscando…' : 'Consultar'}
        </button>
      </form>

      {erro && <p role="alert" className="mt-6 rounded-xl bg-red-50 p-4 font-semibold text-red-800">{erro}</p>}

      {resultado && (
        <div className="card mt-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-sm font-semibold text-stone-500">Protocolo</p>
              <p className="text-2xl font-extrabold">{resultado.protocolo}</p>
            </div>
            <StatusBadge status={resultado.status} />
          </div>
          <dl className="mt-4 grid grid-cols-2 gap-3 text-sm">
            <div><dt className="text-stone-500">Serviço</dt><dd className="font-semibold">{resultado.servico}</dd></div>
            <div><dt className="text-stone-500">Comunidade</dt><dd className="font-semibold">{resultado.comunidade}</dd></div>
            <div><dt className="text-stone-500">Tipo</dt><dd className="font-semibold capitalize">{resultado.tipo}</dd></div>
            <div><dt className="text-stone-500">Registrada em</dt><dd className="font-semibold">{dataBR(resultado.created_at)}</dd></div>
            {resultado.data_programada && (
              <div><dt className="text-stone-500">Programada para</dt><dd className="font-semibold">{dataBR(resultado.data_programada)}</dd></div>
            )}
          </dl>
          <h2 className="mb-3 mt-6 text-lg font-bold">Andamento</h2>
          <LinhaDoTempo itens={resultado.historico} />
        </div>
      )}
    </div>
  )
}
