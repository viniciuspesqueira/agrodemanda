import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom'
import { LogOut, Sprout } from 'lucide-react'
import { useAuth } from '../lib/auth'
import { BarraConexao } from './Conexao'

export function Logo() {
  return (
    <Link to="/" className="flex items-center gap-3">
      <span className="grid size-11 place-items-center rounded-xl bg-sol-400 text-mata-900">
        <Sprout className="size-7" aria-hidden />
      </span>
      <span className="leading-tight">
        <span className="block text-xl font-extrabold tracking-wide text-white">AGRODEMANDA</span>
        <span className="block text-xs text-mata-100">Prefeitura de Santa Cruz do Capibaribe</span>
      </span>
    </Link>
  )
}

export default function Layout() {
  const { session, isStaff, perfil, sair } = useAuth()
  const navigate = useNavigate()
  const link = ({ isActive }: { isActive: boolean }) =>
    `rounded-lg px-3 py-2 text-sm font-semibold ${isActive ? 'bg-white/20 text-white' : 'text-mata-100 hover:bg-white/10'}`

  return (
    <div className="flex min-h-screen flex-col">
      <header className="no-print bg-mata-800 shadow">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <Logo />
          <nav className="flex flex-wrap items-center gap-1" aria-label="Menu principal">
            <NavLink to="/consulta" className={link}>Consultar protocolo</NavLink>
            {session && !isStaff && <NavLink to="/agricultor" className={link}>Minhas demandas</NavLink>}
            {isStaff && <NavLink to="/secretaria" className={link}>Painel da Secretaria</NavLink>}
            {session ? (
              <button
                onClick={async () => { await sair(); navigate('/') }}
                className="ml-1 inline-flex items-center gap-1 rounded-lg px-3 py-2 text-sm font-semibold text-sol-300 hover:bg-white/10"
                title={perfil?.nome ?? ''}
              >
                <LogOut className="size-4" aria-hidden /> Sair
              </button>
            ) : (
              <NavLink
                to="/entrar"
                className={({ isActive }) =>
                  `ml-1 rounded-lg bg-sol-400 px-3 py-2 text-sm font-bold text-stone-900 hover:bg-sol-300 ${isActive ? 'ring-2 ring-white ring-offset-2 ring-offset-mata-800' : ''}`
                }
              >
                Entrar
              </NavLink>
            )}
          </nav>
        </div>
      </header>
      <BarraConexao />
      <main className="flex-1">
        <Outlet />
      </main>
      <footer className="no-print border-t border-stone-200 bg-white py-5 text-center text-sm text-stone-600">
        Secretaria de Desenvolvimento Econômico, Inovação, Turismo e Agricultura · Santa Cruz do Capibaribe – PE
        <br />
        <span className="italic">“A demanda da comunidade na palma da mão.”</span>
      </footer>
    </div>
  )
}
