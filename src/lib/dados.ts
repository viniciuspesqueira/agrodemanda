import { useEffect, useState } from 'react'
import { supabase, type Associacao, type Comunidade, type TipoServico } from './supabase'

const CHAVE_CATALOGOS = 'agrodemanda-catalogos'

// Hook que carrega as listas usadas em formulários e filtros (comunidades, tipos, associações)
export function useCatalogos() {
  const [comunidades, setComunidades] = useState<Comunidade[]>([])
  const [tipos, setTipos] = useState<TipoServico[]>([])
  const [associacoes, setAssociacoes] = useState<Associacao[]>([])
  const [versao, setVersao] = useState(0)

  useEffect(() => {
    const usarCopia = () => {
      try {
        const copia = JSON.parse(localStorage.getItem(CHAVE_CATALOGOS) ?? 'null')
        if (copia) {
          setComunidades(copia.comunidades)
          setTipos(copia.tipos)
          setAssociacoes(copia.associacoes)
        }
      } catch { /* sem cópia */ }
    }
    // Sem internet: usa direto a última cópia guardada no aparelho
    if (!navigator.onLine) return usarCopia()
    Promise.all([
      supabase.from('comunidades').select('*').order('nome'),
      supabase.from('tipos_servico').select('*').order('ordem'),
      // Visitantes sem login só podem ler estas 3 colunas de associações (regra do banco)
      supabase.from('associacoes').select('id, nome, comunidade_id').order('nome'),
    ]).then(([c, t, a]) => {
      if (c.error || t.error || a.error) return usarCopia()
      setComunidades(c.data ?? [])
      setTipos(t.data ?? [])
      setAssociacoes((a.data as Associacao[]) ?? [])
      try {
        localStorage.setItem(CHAVE_CATALOGOS, JSON.stringify({ comunidades: c.data, tipos: t.data, associacoes: a.data }))
      } catch { /* armazenamento bloqueado */ }
    })
  }, [versao])

  return { comunidades, tipos, associacoes, recarregar: () => setVersao((v) => v + 1) }
}

// Gera e baixa um arquivo CSV (abre no Excel/LibreOffice)
export function baixarCSV(nomeArquivo: string, linhas: (string | number | null | undefined)[][]) {
  const escapar = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`
  const conteudo = '﻿' + linhas.map((l) => l.map(escapar).join(';')).join('\n')
  const url = URL.createObjectURL(new Blob([conteudo], { type: 'text/csv;charset=utf-8' }))
  const a = document.createElement('a')
  a.href = url
  a.download = nomeArquivo
  a.click()
  URL.revokeObjectURL(url)
}
