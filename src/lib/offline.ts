import { useEffect, useState } from 'react'
import { get, set } from 'idb-keyval'
import { supabase } from './supabase'

// Dados de uma demanda nova, prontos para gravar na tabela "demandas"
export interface DemandaNova {
  tipo: 'individual' | 'coletiva'
  solicitante_id: string
  associacao_id: string | null
  comunidade_id: string
  tipo_servico_id: string
  descricao: string
  qtd_beneficiados: number
  area_ha: number | null
  latitude: number | null
  longitude: number | null
}

// Demanda que ficou guardada no celular esperando internet
export interface Pendente {
  id: string
  criadaEm: string
  dados: DemandaNova
  fotos: File[]
  resumo: string // ex.: "Preparo de solo · Magana", para mostrar na lista
}

// A fila fica no IndexedDB do navegador (aceita arquivos, ao contrário do localStorage)
const CHAVE = 'agrodemanda-fila'
const avisarMudanca = () => window.dispatchEvent(new Event('fila-mudou'))

export const listarPendentes = async () => ((await get<Pendente[]>(CHAVE)) ?? [])

export async function guardarPendente(p: Omit<Pendente, 'id' | 'criadaEm'>) {
  const fila = await listarPendentes()
  fila.push({ ...p, id: crypto.randomUUID(), criadaEm: new Date().toISOString() })
  await set(CHAVE, fila)
  avisarMudanca()
}

async function removerPendente(id: string) {
  await set(CHAVE, (await listarPendentes()).filter((p) => p.id !== id))
  avisarMudanca()
}

// Diferencia "sem internet" de outros erros (ex.: regra de segurança do banco)
export const ehErroDeRede = (erro: { message?: string } | null | undefined) =>
  !navigator.onLine || /fetch|network|load failed/i.test(erro?.message ?? '')

// Grava a demanda e as fotos no Supabase. Lança erro se algo falhar.
export async function enviarDemanda(dados: DemandaNova, fotos: File[], userId: string) {
  const { data, error } = await supabase.from('demandas').insert(dados).select('id, protocolo').single()
  if (error || !data) throw error ?? new Error('Falha ao enviar')
  // As fotos vão numa pasta com o id do usuário (exigência da regra de segurança do storage)
  for (const foto of fotos) {
    const path = `${userId}/${data.id}/${Date.now()}-${foto.name.replace(/[^\w.-]/g, '_')}`
    const up = await supabase.storage.from('demandas').upload(path, foto)
    if (!up.error) await supabase.from('demanda_fotos').insert({ demanda_id: data.id, path, nome: foto.name, mime: foto.type })
  }
  return data as { id: string; protocolo: string }
}

// Envia tudo o que estava na fila. Devolve os protocolos gerados.
let sincronizando = false
export async function sincronizarFila(userId: string) {
  if (sincronizando || !navigator.onLine) return []
  sincronizando = true
  const protocolos: string[] = []
  try {
    for (const p of await listarPendentes()) {
      try {
        const r = await enviarDemanda(p.dados, p.fotos, userId)
        protocolos.push(r.protocolo)
        await removerPendente(p.id)
      } catch (e) {
        if (ehErroDeRede(e as Error)) break // o sinal caiu de novo: tenta mais tarde
      }
    }
  } finally {
    sincronizando = false
  }
  return protocolos
}

// Hook: lista de pendentes sempre atualizada
export function usePendentes() {
  const [pendentes, setPendentes] = useState<Pendente[]>([])
  useEffect(() => {
    const atualizar = () => { listarPendentes().then(setPendentes) }
    atualizar()
    window.addEventListener('fila-mudou', atualizar)
    return () => window.removeEventListener('fila-mudou', atualizar)
  }, [])
  return pendentes
}

// Hook: está com internet?
export function useOnline() {
  const [online, setOnline] = useState(navigator.onLine)
  useEffect(() => {
    const on = () => setOnline(true)
    const off = () => setOnline(false)
    window.addEventListener('online', on)
    window.addEventListener('offline', off)
    return () => { window.removeEventListener('online', on); window.removeEventListener('offline', off) }
  }, [])
  return online
}
