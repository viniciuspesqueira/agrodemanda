import type { ReactNode } from 'react'
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { AuthProvider, useAuth } from './lib/auth'
import Layout from './components/Layout'
import Inicio from './pages/Inicio'
import Consulta from './pages/Consulta'
import Entrar from './pages/Entrar'
import MinhasDemandas from './pages/agricultor/MinhasDemandas'
import NovaDemanda from './pages/agricultor/NovaDemanda'
import PainelLayout from './pages/secretaria/PainelLayout'
import Dashboard from './pages/secretaria/Dashboard'
import ListaDemandas from './pages/secretaria/ListaDemandas'
import DetalheDemanda from './pages/secretaria/DetalheDemanda'
import Kanban from './pages/secretaria/Kanban'
import PorComunidade from './pages/secretaria/PorComunidade'
import MapaPainel from './pages/secretaria/MapaPainel'
import Cadastros from './pages/secretaria/Cadastros'

// Protege rotas: sem login vai para /entrar; "staff" exige perfil da Secretaria
function Protegida({ children, staff = false }: { children: ReactNode; staff?: boolean }) {
  const { session, isStaff, carregando } = useAuth()
  const local = useLocation()
  if (carregando) return <p className="p-8 text-center text-stone-500">Carregando…</p>
  if (!session) return <Navigate to={`/entrar?para=${local.pathname}`} replace />
  if (staff && !isStaff) return <Navigate to="/agricultor" replace />
  if (!staff && isStaff) return <Navigate to="/secretaria" replace />
  return children
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route element={<Layout />}>
            <Route index element={<Inicio />} />
            <Route path="consulta" element={<Consulta />} />
            <Route path="entrar" element={<Entrar />} />
            <Route path="agricultor" element={<Protegida><MinhasDemandas /></Protegida>} />
            <Route path="agricultor/nova" element={<Protegida><NovaDemanda /></Protegida>} />
            <Route path="secretaria" element={<Protegida staff><PainelLayout /></Protegida>}>
              <Route index element={<Dashboard />} />
              <Route path="demandas" element={<ListaDemandas />} />
              <Route path="demandas/:id" element={<DetalheDemanda />} />
              <Route path="kanban" element={<Kanban />} />
              <Route path="comunidades" element={<PorComunidade />} />
              <Route path="mapa" element={<MapaPainel />} />
              <Route path="cadastros" element={<Cadastros />} />
            </Route>
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  )
}
