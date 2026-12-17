import {
  Tractor, Shovel, Sprout, Wheat, Cog, Droplet, Droplets, Route, HardHat, Beef, Milk,
  Store, School, IdCard, FileText, Landmark, Building2, HandCoins, CircleHelp, type LucideIcon,
} from 'lucide-react'
import type { Prioridade, Status } from './supabase'

export const STATUS: Status[] = ['Recebida', 'Em análise', 'Programada', 'Em execução', 'Concluída', 'Indeferida']
export const PRIORIDADES: Prioridade[] = ['Baixa', 'Média', 'Alta', 'Urgente']

// Classes Tailwind e cor (hex) de cada status — o hex é usado em gráficos e no mapa
export const STATUS_COR: Record<Status, { classe: string; hex: string }> = {
  'Recebida': { classe: 'bg-sky-100 text-sky-900 ring-sky-300', hex: '#0284c7' },
  'Em análise': { classe: 'bg-amber-100 text-amber-900 ring-amber-300', hex: '#d97706' },
  'Programada': { classe: 'bg-violet-100 text-violet-900 ring-violet-300', hex: '#7c3aed' },
  'Em execução': { classe: 'bg-orange-100 text-orange-900 ring-orange-300', hex: '#ea580c' },
  'Concluída': { classe: 'bg-green-100 text-green-900 ring-green-300', hex: '#16a34a' },
  'Indeferida': { classe: 'bg-stone-200 text-stone-800 ring-stone-400', hex: '#57534e' },
}

export const PRIORIDADE_COR: Record<Prioridade, string> = {
  'Baixa': 'bg-stone-100 text-stone-700',
  'Média': 'bg-sky-100 text-sky-800',
  'Alta': 'bg-orange-100 text-orange-800',
  'Urgente': 'bg-red-100 text-red-800',
}

// Ícone de cada tipo de serviço, pelo "slug" (apelido sem acento) salvo no banco
export const ICONE_SERVICO: Record<string, LucideIcon> = {
  'solo': Shovel, 'terra-pronta': Tractor, 'sementes': Sprout, 'plantio': Wheat, 'maquinas': Cog,
  'barreiros': Droplet, 'agua': Droplets, 'estradas': Route, 'ater': HardHat, 'pecuaria': Beef,
  'leite': Milk, 'comercializacao': Store, 'paa-pnae': School, 'caf': IdCard, 'ccir': FileText,
  'itr': Landmark, 'umc': Building2, 'incentivo': HandCoins, 'outras': CircleHelp,
}
export const iconeServico = (slug?: string | null) => ICONE_SERVICO[slug ?? ''] ?? CircleHelp

// Centro do mapa: Santa Cruz do Capibaribe – PE
export const CENTRO_MUNICIPIO: [number, number] = [-7.947, -36.205]

export const dataBR = (iso?: string | null) => (iso ? new Date(iso.length === 10 ? iso + 'T12:00:00' : iso).toLocaleDateString('pt-BR') : '—')
export const dataHoraBR = (iso?: string | null) =>
  iso ? new Date(iso).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' }) : '—'
