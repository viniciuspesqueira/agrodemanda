import { useEffect, useMemo, useState } from 'react'
import { Bar, BarChart, CartesianGrid, Cell, Legend, Line, LineChart, Pie, PieChart, ResponsiveContainer, Sector, Text, Tooltip, XAxis, YAxis } from 'recharts'
import type { PieSectorDataItem } from 'recharts/types/polar/Pie'
import { usePainel } from './PainelLayout'
import { supabase } from '../../lib/supabase'
import { STATUS, STATUS_COR } from '../../lib/constantes'

function Kpi({ titulo, valor, detalhe, destaque }: { titulo: string; valor: string | number; detalhe?: string; destaque?: boolean }) {
  return (
    <div className={`card ${destaque ? 'bg-mata-800 text-white ring-mata-800' : ''}`}>
      <p className={`text-sm font-semibold ${destaque ? 'text-mata-100' : 'text-stone-500'}`}>{titulo}</p>
      <p className="mt-1 text-3xl font-extrabold">{valor}</p>
      {detalhe && <p className={`text-xs ${destaque ? 'text-mata-100' : 'text-stone-500'}`}>{detalhe}</p>}
    </div>
  )
}

// Rótulo do eixo Y alinhado à esquerda (o padrão do Recharts é alinhar à direita, colado nas barras)
function RotuloEsquerda({ x, y, payload, largura, fontSize }: { x?: number; y?: number; payload?: { value: string }; largura: number; fontSize: number }) {
  return (
    <Text x={(x ?? 0) - largura + 8} y={y} width={largura - 12} textAnchor="start" verticalAnchor="middle" style={{ fontSize }} fill="#57534e">
      {payload?.value}
    </Text>
  )
}

function Grafico({ titulo, children }: { titulo: string; children: React.ReactElement }) {
  return (
    <div className="card">
      <h2 className="mb-3 font-bold">{titulo}</h2>
      <div className="h-72">
        <ResponsiveContainer width="100%" height="100%">{children}</ResponsiveContainer>
      </div>
    </div>
  )
}

export default function Dashboard() {
  const { demandas, carregando } = usePainel()
  const [contagens, setContagens] = useState({ agricultores: 0, associacoes: 0, comunidades: 0 })

  useEffect(() => {
    // count: 'exact' + head: true pede só o total, sem baixar as linhas
    Promise.all([
      supabase.from('perfis').select('*', { count: 'exact', head: true }),
      supabase.from('associacoes').select('*', { count: 'exact', head: true }),
      supabase.from('comunidades').select('*', { count: 'exact', head: true }),
    ]).then(([p, a, c]) => setContagens({ agricultores: p.count ?? 0, associacoes: a.count ?? 0, comunidades: c.count ?? 0 }))
  }, [])

  // useMemo: só recalcula os indicadores quando a lista de demandas mudar
  const ind = useMemo(() => {
    const total = demandas.length
    const conta = (f: (d: (typeof demandas)[0]) => boolean) => demandas.filter(f).length
    const concluidas = demandas.filter((d) => d.status === 'Concluída')
    const dias = concluidas
      .filter((d) => d.data_conclusao)
      .map((d) => (new Date(d.data_conclusao!).getTime() - new Date(d.created_at).getTime()) / 86400000)
    const agrupar = (chave: (d: (typeof demandas)[0]) => string) => {
      const m: Record<string, number> = {}
      demandas.forEach((d) => { m[chave(d)] = (m[chave(d)] ?? 0) + 1 })
      return Object.entries(m).map(([nome, qtd]) => ({ nome, qtd })).sort((a, b) => b.qtd - a.qtd)
    }
    const meses: Record<string, number> = {}
    demandas.forEach((d) => {
      const k = d.created_at.slice(0, 7)
      meses[k] = (meses[k] ?? 0) + 1
    })
    return {
      total,
      pendentes: conta((d) => ['Recebida', 'Em análise', 'Programada'].includes(d.status)),
      execucao: conta((d) => d.status === 'Em execução'),
      concluidas: concluidas.length,
      pctAtendidas: total ? Math.round((concluidas.length / total) * 100) : 0,
      tempoMedio: dias.length ? Math.round(dias.reduce((a, b) => a + b, 0) / dias.length) : 0,
      individuais: conta((d) => d.tipo === 'individual'),
      coletivas: conta((d) => d.tipo === 'coletiva'),
      beneficiados: demandas.reduce((s, d) => s + (d.qtd_beneficiados ?? 0), 0),
      hectares: Math.round(demandas.reduce((s, d) => s + Number(d.area_ha ?? 0), 0)),
      porComunidade: agrupar((d) => d.comunidades?.nome ?? '—'),
      porServico: agrupar((d) => d.tipos_servico?.nome ?? '—').slice(0, 8),
      porStatus: STATUS.map((s) => ({ nome: s, qtd: conta((d) => d.status === s) })).filter((s) => s.qtd),
      porMes: Object.entries(meses).sort().map(([m, qtd]) => ({ nome: `${m.slice(5)}/${m.slice(2, 4)}`, qtd })),
    }
  }, [demandas])

  if (carregando) return <p>Carregando indicadores…</p>

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-extrabold text-mata-900">Indicadores das demandas rurais</h1>

      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        <Kpi titulo="Demandas registradas" valor={ind.total} destaque />
        <Kpi titulo="Pendentes" valor={ind.pendentes} detalhe="recebidas, em análise ou programadas" />
        <Kpi titulo="Em execução" valor={ind.execucao} />
        <Kpi titulo="Concluídas" valor={ind.concluidas} detalhe={`${ind.pctAtendidas}% atendidas`} />
        <Kpi titulo="Tempo médio de atendimento" valor={`${ind.tempoMedio} dias`} />
        <Kpi titulo="Individuais × coletivas" valor={`${ind.individuais} × ${ind.coletivas}`} />
        <Kpi titulo="Agricultores beneficiados" valor={ind.beneficiados} detalhe={`${ind.hectares} ha estimados`} />
        <Kpi titulo="Cadastros" valor={contagens.agricultores} detalhe={`agricultores · ${contagens.associacoes} associações · ${contagens.comunidades} comunidades`} />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Grafico titulo="Demandas por comunidade">
          <BarChart data={ind.porComunidade} layout="vertical" margin={{ left: 0, right: 16 }}>
            <CartesianGrid strokeDasharray="3 3" horizontal={false} />
            <XAxis type="number" allowDecimals={false} />
            <YAxis type="category" dataKey="nome" width={110} tick={<RotuloEsquerda largura={110} fontSize={12} />} />
            <Tooltip />
            <Bar dataKey="qtd" name="Demandas" fill="#15803d" radius={[0, 6, 6, 0]} />
          </BarChart>
        </Grafico>
        <Grafico titulo="Demandas por situação">
          <PieChart>
            <Pie
              data={ind.porStatus}
              dataKey="qtd"
              nameKey="nome"
              // Raios em % do espaço disponível: a rosca encolhe junto com a tela
              innerRadius="55%"
              outerRadius="85%"
              // Fatia ativa (mouse em cima ou clicada) "salta" um pouco para fora
              activeShape={(props: PieSectorDataItem) => (
                <Sector {...props} outerRadius={(props.outerRadius ?? 100) + 8} />
              )}
            >
              {ind.porStatus.map((s) => <Cell key={s.nome} fill={STATUS_COR[s.nome as keyof typeof STATUS_COR].hex} />)}
            </Pie>
            <Tooltip />
            {/* Legenda embaixo no lugar dos rótulos ao redor da rosca, que eram cortados em telas estreitas */}
            <Legend
              iconType="circle"
              formatter={(nome) => `${nome}: ${ind.porStatus.find((s) => s.nome === nome)?.qtd ?? 0}`}
            />
          </PieChart>
        </Grafico>
        <Grafico titulo="Serviços mais pedidos">
          <BarChart data={ind.porServico} layout="vertical" margin={{ left: 0, right: 16 }}>
            <CartesianGrid strokeDasharray="3 3" horizontal={false} />
            <XAxis type="number" allowDecimals={false} />
            <YAxis type="category" dataKey="nome" width={130} tick={<RotuloEsquerda largura={130} fontSize={11} />} />
            <Tooltip />
            <Bar dataKey="qtd" name="Demandas" fill="#a16207" radius={[0, 6, 6, 0]} />
          </BarChart>
        </Grafico>
        <Grafico titulo="Evolução mensal de registros">
          <LineChart data={ind.porMes}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="nome" />
            <YAxis allowDecimals={false} />
            <Tooltip />
            <Line dataKey="qtd" name="Demandas" stroke="#15803d" strokeWidth={3} />
          </LineChart>
        </Grafico>
      </div>

      <div className="card bg-terra-100">
        <h2 className="font-bold">Referências do município (diagnóstico)</h2>
        <div className="mt-3 grid grid-cols-2 gap-4 md:grid-cols-4">
          {[
            ['845', 'CAFs ativas (levantamento municipal)'],
            ['435', 'estabelecimentos agropecuários — Censo Agro 2017'],
            ['17.546 ha', 'área dos estabelecimentos — Censo Agro 2017'],
            ['98.254', 'habitantes — Censo 2022 (104.854 estimados em 2025)'],
          ].map(([n, t]) => (
            <div key={t}><p className="text-2xl font-extrabold text-terra-800">{n}</p><p className="text-xs text-stone-600">{t}</p></div>
          ))}
        </div>
      </div>
    </div>
  )
}
