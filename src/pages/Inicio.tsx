import { Link } from 'react-router-dom'
import { BarChart3, ClipboardList, MapPin, Search, Smartphone, Users } from 'lucide-react'
import { useAuth } from '../lib/auth'
import { BotaoInstalar } from '../components/Conexao'

export default function Inicio() {
  const { session, isStaff } = useAuth()
  const destinoRegistrar = session ? (isStaff ? '/secretaria' : '/agricultor/nova') : '/entrar?para=/agricultor/nova'

  return (
    <>
      {/* Faixa principal */}
      <section className="relative overflow-hidden bg-gradient-to-br from-mata-900 via-mata-800 to-terra-800 text-white">
        <div className="pointer-events-none absolute -right-24 -top-24 size-96 rounded-full bg-sol-400/20 blur-3xl" />
        <div className="relative mx-auto grid max-w-7xl gap-10 px-4 py-14 md:grid-cols-2 md:py-20">
          <div>
            <p className="mb-3 inline-block rounded-full bg-white/15 px-3 py-1 text-sm font-semibold">
              Desafio de Inovação Digital 2026 · Usina Pernambucana de Inovação
            </p>
            <h1 className="text-4xl font-extrabold leading-tight md:text-5xl">
              A demanda da comunidade <span className="text-sol-400">na palma da mão.</span>
            </h1>
            <p className="mt-4 text-lg text-mata-100">
              Agricultores e associações de Santa Cruz do Capibaribe registram suas necessidades pelo celular e
              acompanham cada pedido junto à Secretaria de Agricultura, com número de protocolo.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link to={destinoRegistrar} className="btn-sol text-lg">
                <ClipboardList aria-hidden /> Registrar demanda
              </Link>
              <Link to="/consulta" className="btn border-2 border-white text-lg text-white hover:bg-white/10">
                <Search aria-hidden /> Consultar protocolo
              </Link>
            </div>
            <BotaoInstalar className="mt-4" />
            <Link to="/entrar?para=/secretaria" className="mt-4 block font-semibold text-sol-300 underline underline-offset-4">
              Acesso da Secretaria →
            </Link>
          </div>
          <div className="hidden items-center justify-center md:flex">
            <div className="w-72 rotate-2 rounded-[2.5rem] border-8 border-stone-900 bg-white p-4 text-stone-900 shadow-2xl">
              <p className="text-xs font-bold text-mata-700">PROTOCOLO</p>
              <p className="text-2xl font-extrabold">AGD-2026-000101</p>
              <p className="mt-2 text-sm">Preparo e correção de solo · Magana</p>
              <div className="mt-4 space-y-3 text-sm">
                {['Recebida', 'Em análise', 'Programada', 'Em execução'].map((s, i) => (
                  <div key={s} className="flex items-center gap-2">
                    <span className={`size-3 rounded-full ${i < 3 ? 'bg-mata-600' : 'bg-stone-300'}`} />
                    <span className={i < 3 ? 'font-semibold' : 'text-stone-400'}>{s}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Como funciona */}
      <section className="mx-auto max-w-7xl px-4 py-14">
        <h2 className="text-center text-3xl font-extrabold text-mata-900">Como funciona</h2>
        <div className="mt-8 grid gap-5 md:grid-cols-3">
          {[
            { icone: Smartphone, titulo: '1. Registre pelo celular', texto: 'Escolha o serviço, marque o local no mapa, descreva e mande fotos. Individual ou pela associação.' },
            { icone: ClipboardList, titulo: '2. Receba o protocolo', texto: 'Cada pedido ganha um número para acompanhar a situação sem precisar ir até a Secretaria.' },
            { icone: BarChart3, titulo: '3. A Secretaria planeja', texto: 'As demandas viram dados: por comunidade, por serviço e por prioridade, para programar máquinas e equipes.' },
          ].map(({ icone: Icone, titulo, texto }) => (
            <div key={titulo} className="card">
              <Icone className="size-10 text-mata-700" aria-hidden />
              <h3 className="mt-3 text-xl font-bold">{titulo}</h3>
              <p className="mt-2 text-stone-600">{texto}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Números do município */}
      <section className="bg-mata-50 py-12">
        <div className="mx-auto grid max-w-7xl grid-cols-2 gap-5 px-4 md:grid-cols-4">
          {[
            { n: '845', t: 'CAFs ativas', i: Users },
            { n: '435', t: 'estabelecimentos agropecuários (Censo Agro 2017)', i: MapPin },
            { n: '17.546 ha', t: 'de área agropecuária', i: MapPin },
            { n: '6+', t: 'comunidades rurais organizadas', i: Users },
          ].map(({ n, t }) => (
            <div key={t} className="text-center">
              <p className="text-3xl font-extrabold text-mata-800">{n}</p>
              <p className="text-sm text-stone-600">{t}</p>
            </div>
          ))}
        </div>
      </section>
    </>
  )
}
