import { useEffect, useState, type FormEvent } from 'react'
import { Pencil, Plus, Trash2, X } from 'lucide-react'
import { supabase } from '../../lib/supabase'
import { useCatalogos } from '../../lib/dados'

// Descrição de um campo do formulário. "opcoes" transforma o campo num <select>.
interface Campo { nome: string; rotulo: string; tipo?: 'text' | 'number' | 'checkbox'; opcoes?: { valor: string; texto: string }[]; obrigatorio?: boolean }
type Linha = Record<string, unknown> & { id: string }

// Componente genérico de cadastro (CRUD = Criar, Ler, Atualizar e Excluir) para qualquer tabela
function CrudTabela({ tabela, campos, ordem, colunas }: { tabela: string; campos: Campo[]; ordem: string; colunas: string[] }) {
  const [linhas, setLinhas] = useState<Linha[]>([])
  const [editando, setEditando] = useState<Linha | 'novo' | null>(null)
  const [form, setForm] = useState<Record<string, unknown>>({})
  const [erro, setErro] = useState('')

  async function carregar() {
    const { data } = await supabase.from(tabela).select('*').order(ordem)
    setLinhas((data as Linha[]) ?? [])
  }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { carregar() }, [tabela])

  function abrir(l: Linha | 'novo') {
    setErro('')
    setEditando(l)
    setForm(l === 'novo' ? {} : Object.fromEntries(campos.map((c) => [c.nome, l[c.nome] ?? (c.tipo === 'checkbox' ? false : '')])))
  }

  async function salvar(e: FormEvent) {
    e.preventDefault()
    // Campos vazios viram null no banco
    const dados = Object.fromEntries(campos.map((c) => [c.nome, form[c.nome] === '' || form[c.nome] === undefined ? (c.tipo === 'checkbox' ? false : null) : form[c.nome]]))
    const { error } = editando === 'novo'
      ? await supabase.from(tabela).insert(dados)
      : await supabase.from(tabela).update(dados).eq('id', (editando as Linha).id)
    if (error) return setErro(error.message)
    setEditando(null)
    carregar()
  }

  async function excluir(l: Linha) {
    if (!confirm('Excluir este registro? Essa ação não pode ser desfeita.')) return
    const { error } = await supabase.from(tabela).delete().eq('id', l.id)
    if (error) alert('Não foi possível excluir (ele pode estar ligado a demandas): ' + error.message)
    carregar()
  }

  const mostrar = (c: Campo, v: unknown) =>
    c.opcoes ? c.opcoes.find((o) => o.valor === v)?.texto ?? '—' : c.tipo === 'checkbox' ? (v ? 'Sim' : 'Não') : String(v ?? '—')

  return (
    <div>
      <button className="btn-primary mb-3 py-2" onClick={() => abrir('novo')}><Plus className="size-4" aria-hidden /> Novo</button>

      {editando && (
        <form onSubmit={salvar} className="card mb-4 grid gap-3 border-2 border-mata-700 md:grid-cols-2">
          <div className="flex items-center justify-between md:col-span-2">
            <h3 className="font-bold">{editando === 'novo' ? 'Novo registro' : 'Editar registro'}</h3>
            <button type="button" aria-label="Fechar" onClick={() => setEditando(null)}><X /></button>
          </div>
          {campos.map((c) => (
            <div key={c.nome}>
              {c.tipo === 'checkbox' ? (
                <label className="flex items-center gap-2 pt-6 font-semibold">
                  <input type="checkbox" className="size-5 accent-mata-700" checked={!!form[c.nome]} onChange={(e) => setForm({ ...form, [c.nome]: e.target.checked })} />
                  {c.rotulo}
                </label>
              ) : (
                <>
                  <label className="label" htmlFor={`f-${c.nome}`}>{c.rotulo}</label>
                  {c.opcoes ? (
                    <select id={`f-${c.nome}`} className="input py-2" required={c.obrigatorio} value={String(form[c.nome] ?? '')} onChange={(e) => setForm({ ...form, [c.nome]: e.target.value })}>
                      <option value="">—</option>
                      {c.opcoes.map((o) => <option key={o.valor} value={o.valor}>{o.texto}</option>)}
                    </select>
                  ) : (
                    <input
                      id={`f-${c.nome}`}
                      type={c.tipo ?? 'text'}
                      step="any"
                      className="input py-2"
                      required={c.obrigatorio}
                      value={String(form[c.nome] ?? '')}
                      onChange={(e) => setForm({ ...form, [c.nome]: c.tipo === 'number' && e.target.value !== '' ? Number(e.target.value) : e.target.value })}
                    />
                  )}
                </>
              )}
            </div>
          ))}
          {erro && <p role="alert" className="text-red-700 md:col-span-2">{erro}</p>}
          <button className="btn-primary md:col-span-2">Salvar</button>
        </form>
      )}

      <div className="card overflow-x-auto p-0">
        <table className="w-full text-left text-sm">
          <thead className="bg-stone-50 text-xs uppercase text-stone-500">
            <tr>{colunas.map((n) => <th key={n} className="px-4 py-3">{campos.find((c) => c.nome === n)?.rotulo}</th>)}<th className="px-4 py-3 text-right">Ações</th></tr>
          </thead>
          <tbody>
            {linhas.map((l) => (
              <tr key={l.id} className="border-t border-stone-100">
                {colunas.map((n) => <td key={n} className="px-4 py-2">{mostrar(campos.find((c) => c.nome === n)!, l[n])}</td>)}
                <td className="whitespace-nowrap px-4 py-2 text-right">
                  <button className="rounded p-2 hover:bg-stone-100" aria-label="Editar" onClick={() => abrir(l)}><Pencil className="size-4" /></button>
                  <button className="rounded p-2 text-red-700 hover:bg-red-50" aria-label="Excluir" onClick={() => excluir(l)}><Trash2 className="size-4" /></button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

export default function Cadastros() {
  const { comunidades, associacoes } = useCatalogos()
  const [aba, setAba] = useState(0)
  const optCom = comunidades.map((c) => ({ valor: c.id, texto: c.nome }))
  const optAssoc = associacoes.map((a) => ({ valor: a.id, texto: a.nome }))

  const abas = [
    {
      titulo: 'Agricultores', tabela: 'perfis', ordem: 'nome', colunas: ['nome', 'comunidade_id', 'telefone', 'caf_ativo'],
      campos: [
        { nome: 'nome', rotulo: 'Nome', obrigatorio: true }, { nome: 'cpf', rotulo: 'CPF' }, { nome: 'telefone', rotulo: 'Telefone' },
        { nome: 'comunidade_id', rotulo: 'Comunidade', opcoes: optCom }, { nome: 'associacao_id', rotulo: 'Associação', opcoes: optAssoc },
        { nome: 'caf_numero', rotulo: 'Nº do CAF' }, { nome: 'caf_ativo', rotulo: 'CAF ativo', tipo: 'checkbox' as const },
      ],
    },
    {
      titulo: 'Associações', tabela: 'associacoes', ordem: 'nome', colunas: ['nome', 'comunidade_id', 'presidente', 'telefone'],
      campos: [
        { nome: 'nome', rotulo: 'Nome', obrigatorio: true }, { nome: 'cnpj', rotulo: 'CNPJ' }, { nome: 'comunidade_id', rotulo: 'Comunidade', opcoes: optCom },
        { nome: 'presidente', rotulo: 'Presidente' }, { nome: 'telefone', rotulo: 'Telefone' },
      ],
    },
    {
      titulo: 'Comunidades', tabela: 'comunidades', ordem: 'nome', colunas: ['nome', 'descricao', 'latitude', 'longitude'],
      campos: [
        { nome: 'nome', rotulo: 'Nome', obrigatorio: true }, { nome: 'descricao', rotulo: 'Descrição' },
        { nome: 'latitude', rotulo: 'Latitude', tipo: 'number' as const }, { nome: 'longitude', rotulo: 'Longitude', tipo: 'number' as const },
      ],
    },
    {
      titulo: 'Tipos de serviço', tabela: 'tipos_servico', ordem: 'ordem', colunas: ['ordem', 'nome', 'ativo'],
      campos: [
        { nome: 'nome', rotulo: 'Nome', obrigatorio: true }, { nome: 'descricao', rotulo: 'Descrição' },
        { nome: 'ordem', rotulo: 'Ordem', tipo: 'number' as const }, { nome: 'ativo', rotulo: 'Ativo', tipo: 'checkbox' as const },
      ],
    },
  ]
  const atual = abas[aba]

  return (
    <div>
      <h1 className="text-3xl font-extrabold text-mata-900">Cadastros</h1>
      <div className="my-4 flex flex-wrap gap-2" role="tablist">
        {abas.map((a, i) => (
          <button key={a.tabela} role="tab" aria-selected={aba === i} onClick={() => setAba(i)}
            className={`rounded-xl px-4 py-2 font-semibold ${aba === i ? 'bg-mata-800 text-white' : 'bg-white ring-1 ring-stone-200'}`}>
            {a.titulo}
          </button>
        ))}
      </div>
      <CrudTabela key={atual.tabela} tabela={atual.tabela} campos={atual.campos} ordem={atual.ordem} colunas={atual.colunas} />
    </div>
  )
}
