import { useCallback, useEffect, useState } from 'react'
import { NavLink, Outlet, useOutletContext } from 'react-router-dom'
import { BarChart3, Columns3, Database, List, Map, Users } from 'lucide-react'
import { DEMANDA_SELECT, supabase, type Demanda } from '../../lib/supabase'

interface PainelCtx { demandas: Demanda[]; carregando: boolean; recarregar: () => void }

// As telas do painel compartilham a mesma lista de demandas (carregada uma vez aqui)
export const usePainel = () => useOutletContext<PainelCtx>()

const MENU = [
  { to: '/secretaria', end: true, icone: BarChart3, texto: 'Indicadores' },
  { to: '/secretaria/demandas', icone: List, texto: 'Demandas' },
  { to: '/secretaria/kanban', icone: Columns3, texto: 'Quadro (Kanban)' },
  { to: '/secretaria/comunidades', icone: Users, texto: 'Por comunidade' },
  { to: '/secretaria/mapa', icone: Map, texto: 'Mapa' },
  { to: '/secretaria/cadastros', icone: Database, texto: 'Cadastros' },
]

export default function PainelLayout() {
  const [demandas, setDemandas] = useState<Demanda[]>([])
  const [carregando, setCarregando] = useState(true)

  const recarregar = useCallback(async () => {
    const { data } = await supabase.from('demandas').select(DEMANDA_SELECT).order('created_at', { ascending: false })
    setDemandas((data as Demanda[]) ?? [])
    setCarregando(false)
  }, [])

  useEffect(() => { recarregar() }, [recarregar])

  return (
    <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-6 lg:flex-row">
      <aside className="no-print lg:w-56 lg:shrink-0">
        <p className="mb-2 hidden text-xs font-bold uppercase tracking-wider text-stone-500 lg:block">Painel da Secretaria</p>
        <nav className="flex gap-1 overflow-x-auto lg:flex-col" aria-label="Painel">
          {MENU.map(({ to, end, icone: Icone, texto }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                `flex shrink-0 items-center gap-2 rounded-xl px-3 py-2.5 font-semibold ${isActive ? 'bg-mata-800 text-white' : 'text-stone-700 hover:bg-stone-200'}`}
            >
              <Icone className="size-5" aria-hidden /> {texto}
            </NavLink>
          ))}
        </nav>
      </aside>
      <section className="min-w-0 flex-1">
        <Outlet context={{ demandas, carregando, recarregar } satisfies PainelCtx} />
      </section>
    </div>
  )
}
