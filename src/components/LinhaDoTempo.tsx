import { STATUS_COR, dataHoraBR } from '../lib/constantes'
import type { Historico } from '../lib/supabase'

// Mostra o histórico de uma demanda como uma linha do tempo vertical
export default function LinhaDoTempo({ itens }: { itens: Historico[] }) {
  if (!itens.length) return <p className="text-stone-500">Sem histórico ainda.</p>
  return (
    <ol className="relative ml-3 border-l-2 border-stone-200">
      {itens.map((h, i) => (
        <li key={h.id ?? i} className="mb-5 ml-6">
          <span
            className="absolute -left-[9px] mt-1 size-4 rounded-full ring-4 ring-white"
            style={{ background: STATUS_COR[h.status_novo].hex }}
            aria-hidden
          />
          <p className="font-bold">{h.status_novo}</p>
          <p className="text-sm text-stone-500">
            {dataHoraBR(h.created_at)}
            {h.autor_nome ? ` · ${h.autor_nome}` : ''}
          </p>
          {h.observacao && <p className="mt-1 text-stone-700">{h.observacao}</p>}
        </li>
      ))}
    </ol>
  )
}
