import { createClient } from '@supabase/supabase-js'

// Cliente que conversa com o banco do Lovable Cloud (Supabase).
// As regras de acesso (RLS) ficam no banco, então esta chave pública é segura no navegador.
export const supabase = createClient(
  import.meta.env.VITE_SUPABASE_URL,
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
)

export type Status = 'Recebida' | 'Em análise' | 'Programada' | 'Em execução' | 'Concluída' | 'Indeferida'
export type Prioridade = 'Baixa' | 'Média' | 'Alta' | 'Urgente'

export interface Comunidade { id: string; nome: string; descricao: string | null; latitude: number | null; longitude: number | null }
export interface Associacao { id: string; nome: string; cnpj: string | null; comunidade_id: string | null; presidente: string | null; telefone: string | null }
export interface TipoServico { id: string; slug: string | null; nome: string; descricao: string | null; ordem: number; ativo: boolean }
export interface Perfil {
  id: string; user_id: string | null; nome: string; cpf: string | null; telefone: string | null; email: string | null
  comunidade_id: string | null; associacao_id: string | null; caf_ativo: boolean; caf_numero: string | null
}
export interface Historico {
  id?: string; status_anterior: Status | null; status_novo: Status; observacao: string | null; autor_nome?: string | null; created_at: string
}
export interface Demanda {
  id: string; protocolo: string; tipo: 'individual' | 'coletiva'
  solicitante_id: string | null; associacao_id: string | null; comunidade_id: string; tipo_servico_id: string
  descricao: string; qtd_beneficiados: number; area_ha: number | null
  latitude: number | null; longitude: number | null
  status: Status; prioridade: Prioridade; responsavel: string | null
  data_programada: string | null; data_conclusao: string | null; created_at: string
  // Relações trazidas pelo select com join
  comunidades?: { nome: string } | null
  tipos_servico?: { nome: string; slug: string | null } | null
  associacoes?: { nome: string } | null
  perfis?: { nome: string; telefone: string | null; cpf: string | null } | null
}

// Select padrão de demanda já com os nomes das tabelas relacionadas
export const DEMANDA_SELECT =
  '*, comunidades(nome), tipos_servico(nome, slug), associacoes(nome), perfis!demandas_solicitante_id_fkey(nome, telefone, cpf)'
