import { PRIORIDADE_COR, STATUS_COR } from '../lib/constantes'
import type { Prioridade, Status } from '../lib/supabase'

export function StatusBadge({ status }: { status: Status }) {
  return (
    <span className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-bold ring-1 ${STATUS_COR[status].classe}`}>
      {status}
    </span>
  )
}

export function PrioridadeBadge({ prioridade }: { prioridade: Prioridade }) {
  return <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${PRIORIDADE_COR[prioridade]}`}>{prioridade}</span>
}
