import { useEffect, useState, type FormEvent } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { Building2, Tractor } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../lib/auth'
import { useCatalogos } from '../lib/dados'
import { ehErroDeRede } from '../lib/offline'

const AVISO_SEM_INTERNET =
  'Você está sem internet. Para entrar pela primeira vez neste celular é preciso estar conectado. ' +
  'Depois de entrar uma vez, você pode registrar demandas mesmo sem sinal.'

// Contas de demonstração (veja supabase/contas-demo.sql)
const DEMO = {
  agricultor: { email: 'agricultor@agrodemanda.demo', senha: 'Demo@2026' },
  gestor: { email: 'gestor@agrodemanda.demo', senha: 'Demo@2026' },
}

export default function Entrar() {
  const [modo, setModo] = useState<'entrar' | 'cadastrar'>('entrar')
  const [erro, setErro] = useState('')
  const [aviso, setAviso] = useState('')
  const [enviando, setEnviando] = useState(false)
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const { session, isStaff, carregando } = useAuth()
  const { comunidades, associacoes } = useCatalogos()

  const [f, setF] = useState({
    nome: '', cpf: '', telefone: '', email: '', senha: '', comunidade_id: '', associacao_id: '', caf_ativo: false, caf_numero: '',
  })
  const campo = (k: keyof typeof f) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value })

  // Depois de logar, manda cada perfil para sua área
  useEffect(() => {
    if (!session || carregando) return
    const para = params.get('para')
    if (isStaff) navigate(para?.startsWith('/secretaria') ? para : '/secretaria', { replace: true })
    else navigate(para?.startsWith('/agricultor') ? para : '/agricultor', { replace: true })
  }, [session, isStaff, carregando, navigate, params])

  async function entrar(email: string, senha: string) {
    setEnviando(true)
    setErro('')
    if (!navigator.onLine) {
      setEnviando(false)
      return setErro(AVISO_SEM_INTERNET)
    }
    const { error } = await supabase.auth.signInWithPassword({ email, password: senha })
    setEnviando(false)
    if (!error) return
    if (ehErroDeRede(error)) setErro(AVISO_SEM_INTERNET)
    else setErro(error.message === 'Invalid login credentials' ? 'E-mail ou senha incorretos.' : error.message)
  }

  async function cadastrar(e: FormEvent) {
    e.preventDefault()
    setEnviando(true)
    setErro('')
    // Os dados extras vão em "options.data"; o banco cria o perfil automaticamente (trigger handle_new_user)
    const { data, error } = await supabase.auth.signUp({
      email: f.email,
      password: f.senha,
      options: {
        // O link do e-mail de confirmação volta para o mesmo endereço onde a pessoa se cadastrou
        // (localhost ou site publicado). O endereço precisa estar em "Redirect URLs" no Supabase.
        emailRedirectTo: `${window.location.origin}/entrar`,
        data: {
          nome: f.nome, cpf: f.cpf, telefone: f.telefone, comunidade_id: f.comunidade_id,
          associacao_id: f.associacao_id, caf_ativo: String(f.caf_ativo), caf_numero: f.caf_numero,
        },
      },
    })
    setEnviando(false)
    if (error) return setErro(ehErroDeRede(error) ? AVISO_SEM_INTERNET : error.message)
    if (!data.session) setAviso('Cadastro feito! Confirme seu e-mail pelo link enviado e depois entre.')
  }

  const assocDaComunidade = associacoes.filter((a) => !f.comunidade_id || a.comunidade_id === f.comunidade_id)

  return (
    <div className="mx-auto max-w-lg px-4 py-10">
      <div className="card mb-6 border-2 border-sol-400 bg-sol-300/20">
        <p className="font-bold">Protótipo — acesso rápido de demonstração</p>
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          <button className="btn-primary" disabled={enviando} onClick={() => entrar(DEMO.agricultor.email, DEMO.agricultor.senha)}>
            <Tractor aria-hidden /> Entrar como agricultor
          </button>
          <button className="btn-ghost bg-white" disabled={enviando} onClick={() => entrar(DEMO.gestor.email, DEMO.gestor.senha)}>
            <Building2 aria-hidden /> Entrar como gestor
          </button>
        </div>
      </div>

      <div className="card">
        <div className="mb-5 grid grid-cols-2 rounded-xl bg-stone-100 p-1" role="tablist">
          {(['entrar', 'cadastrar'] as const).map((m) => (
            <button
              key={m}
              role="tab"
              aria-selected={modo === m}
              onClick={() => { setModo(m); setErro('') }}
              className={`rounded-lg py-2 font-semibold ${modo === m ? 'bg-white shadow' : 'text-stone-500'}`}
            >
              {m === 'entrar' ? 'Entrar' : 'Criar conta'}
            </button>
          ))}
        </div>

        {modo === 'entrar' ? (
          <form onSubmit={(e) => { e.preventDefault(); entrar(f.email, f.senha) }} className="space-y-4">
            <div><label className="label" htmlFor="email">E-mail</label><input id="email" type="email" className="input" value={f.email} onChange={campo('email')} required /></div>
            <div><label className="label" htmlFor="senha">Senha</label><input id="senha" type="password" className="input" value={f.senha} onChange={campo('senha')} required /></div>
            <button className="btn-primary w-full text-lg" disabled={enviando}>{enviando ? 'Entrando…' : 'Entrar'}</button>
          </form>
        ) : (
          <form onSubmit={cadastrar} className="space-y-4">
            <div><label className="label" htmlFor="nome">Nome completo</label><input id="nome" className="input" value={f.nome} onChange={campo('nome')} required /></div>
            <div className="grid grid-cols-2 gap-3">
              <div><label className="label" htmlFor="cpf">CPF</label><input id="cpf" className="input" inputMode="numeric" value={f.cpf} onChange={campo('cpf')} /></div>
              <div><label className="label" htmlFor="tel">Telefone</label><input id="tel" className="input" inputMode="tel" value={f.telefone} onChange={campo('telefone')} /></div>
            </div>
            <div>
              <label className="label" htmlFor="com">Comunidade</label>
              <select id="com" className="input" value={f.comunidade_id} onChange={campo('comunidade_id')} required>
                <option value="">Selecione…</option>
                {comunidades.map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}
              </select>
            </div>
            <div>
              <label className="label" htmlFor="assoc">Associação (se fizer parte)</label>
              <select id="assoc" className="input" value={f.associacao_id} onChange={campo('associacao_id')}>
                <option value="">Nenhuma</option>
                {assocDaComunidade.map((a) => <option key={a.id} value={a.id}>{a.nome}</option>)}
              </select>
            </div>
            <label className="flex items-center gap-3 text-base font-semibold">
              <input type="checkbox" className="size-6 accent-mata-700" checked={f.caf_ativo} onChange={(e) => setF({ ...f, caf_ativo: e.target.checked })} />
              Tenho CAF ativo
            </label>
            {f.caf_ativo && (
              <div><label className="label" htmlFor="caf">Número do CAF</label><input id="caf" className="input" value={f.caf_numero} onChange={campo('caf_numero')} /></div>
            )}
            <div><label className="label" htmlFor="email2">E-mail</label><input id="email2" type="email" className="input" value={f.email} onChange={campo('email')} required /></div>
            <div><label className="label" htmlFor="senha2">Senha (mín. 6 caracteres)</label><input id="senha2" type="password" minLength={6} className="input" value={f.senha} onChange={campo('senha')} required /></div>
            <p className="text-xs text-stone-500">
              Seus dados pessoais (CPF e telefone) só são vistos pela equipe da Secretaria, conforme a LGPD.
            </p>
            <button className="btn-primary w-full text-lg" disabled={enviando}>{enviando ? 'Enviando…' : 'Criar conta'}</button>
          </form>
        )}

        {erro && <p role="alert" className="mt-4 rounded-xl bg-red-50 p-3 font-semibold text-red-800">{erro}</p>}
        {aviso && <p role="status" className="mt-4 rounded-xl bg-mata-50 p-3 font-semibold text-mata-900">{aviso}</p>}
      </div>
    </div>
  )
}
