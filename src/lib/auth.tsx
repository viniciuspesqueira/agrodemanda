import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import type { Session } from '@supabase/supabase-js'
import { supabase, type Perfil } from './supabase'

interface AuthInfo {
  session: Session | null
  perfil: Perfil | null
  isStaff: boolean
  carregando: boolean
  sair: () => Promise<void>
  recarregarPerfil: () => Promise<void>
}

const AuthContext = createContext<AuthInfo | null>(null)

// O Supabase guarda a sessão no navegador com a chave "sb-<projeto>-auth-token".
// Sem internet e com o token vencido (dura 1 hora), ele responde "sem sessão" mesmo com ela guardada.
// Nesse caso usamos a cópia guardada só para a tela; o envio real acontece quando a internet voltar,
// e aí o Supabase renova o token sozinho.
function sessaoGuardadaSemInternet(): Session | null {
  if (navigator.onLine) return null
  try {
    const chave = Object.keys(localStorage).find((k) => /^sb-.+-auth-token$/.test(k))
    const s = chave ? JSON.parse(localStorage.getItem(chave) ?? 'null') : null
    return s?.user?.id && s?.refresh_token ? (s as Session) : null
  } catch {
    return null
  }
}

// "Context" é uma forma do React compartilhar dados (aqui: quem está logado) com todas as telas
export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [perfil, setPerfil] = useState<Perfil | null>(null)
  const [isStaff, setIsStaff] = useState(false)
  const [carregando, setCarregando] = useState(true)

  async function carregarDados(s: Session | null) {
    if (!s) {
      setPerfil(null)
      setIsStaff(false)
      setCarregando(false)
      return
    }
    const chave = `agrodemanda-perfil-${s.user.id}`
    // Sem internet: usa a última cópia guardada no aparelho, para o agricultor conseguir registrar a demanda.
    // Nem tentamos o servidor, porque a biblioteca insiste por ~30 s antes de desistir.
    const usarCopia = () => {
      try {
        const copia = JSON.parse(localStorage.getItem(chave) ?? 'null')
        setPerfil(copia?.perfil ?? null)
        setIsStaff(!!copia?.isStaff)
      } catch { /* sem cópia: segue sem perfil */ }
      setCarregando(false)
    }
    if (!navigator.onLine) return usarCopia()
    const [{ data: p, error }, { data: roles }] = await Promise.all([
      supabase.from('perfis').select('*').eq('user_id', s.user.id).maybeSingle(),
      supabase.from('user_roles').select('role').eq('user_id', s.user.id),
    ])
    if (error && !navigator.onLine) return usarCopia()
    const staff = !!roles?.some((r) => r.role === 'gestor' || r.role === 'admin')
    setPerfil(p)
    setIsStaff(staff)
    try { localStorage.setItem(chave, JSON.stringify({ perfil: p, isStaff: staff })) } catch { /* armazenamento bloqueado */ }
    setCarregando(false)
  }

  useEffect(() => {
    // Abriu o app sem internet: entra na hora com a sessão guardada, sem esperar o servidor
    const guardada = sessaoGuardadaSemInternet()
    if (guardada) {
      setSession(guardada)
      carregarDados(guardada)
    }
    supabase.auth.getSession().then(({ data }) => {
      const s = data.session ?? sessaoGuardadaSemInternet()
      setSession(s)
      carregarDados(s)
    })
    // Escuta login/logout para atualizar a tela automaticamente
    const { data: sub } = supabase.auth.onAuthStateChange((evento, sessao) => {
      // Sem internet o Supabase não consegue renovar o token e avisa "sem sessão",
      // mas a sessão continua guardada: só um "Sair" de verdade (SIGNED_OUT) desloga.
      const s = sessao ?? (evento === 'SIGNED_OUT' ? null : sessaoGuardadaSemInternet())
      setSession(s)
      setCarregando(true)
      // setTimeout evita chamar o banco de dentro do próprio evento de autenticação
      setTimeout(() => carregarDados(s), 0)
    })
    return () => sub.subscription.unsubscribe()
  }, [])

  const valor: AuthInfo = {
    session, perfil, isStaff, carregando,
    sair: async () => {
      // Ao sair, apaga a cópia do perfil guardada no aparelho (privacidade em celular compartilhado)
      if (session) try { localStorage.removeItem(`agrodemanda-perfil-${session.user.id}`) } catch { /* ignora */ }
      // Sem internet, o "Sair" normal falharia; o modo "local" apaga a sessão só deste aparelho
      await supabase.auth.signOut(navigator.onLine ? undefined : { scope: 'local' })
      setSession(null)
      setPerfil(null)
      setIsStaff(false)
    },
    recarregarPerfil: () => carregarDados(session),
  }
  return <AuthContext.Provider value={valor}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth precisa estar dentro de <AuthProvider>')
  return ctx
}
