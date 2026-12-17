import { useEffect, useState } from 'react'
import { CheckCircle2, CloudOff, Download, Share, X } from 'lucide-react'
import { useAuth } from '../lib/auth'
import { sincronizarFila, useOnline, usePendentes } from '../lib/offline'

// Faixa no topo: avisa quando está sem internet e envia a fila sozinha quando o sinal volta
export function BarraConexao() {
  const online = useOnline()
  const pendentes = usePendentes()
  const { session } = useAuth()
  const [enviados, setEnviados] = useState<string[]>([])

  useEffect(() => {
    if (!online || !session || pendentes.length === 0) return
    sincronizarFila(session.user.id).then((p) => { if (p.length) setEnviados(p) })
  }, [online, session, pendentes.length])

  if (!online) {
    return (
      <div role="status" className="no-print flex items-center justify-center gap-2 bg-terra-800 px-4 py-2 text-center text-sm font-semibold text-white">
        <CloudOff className="size-4 shrink-0" aria-hidden />
        Sem internet. Você pode registrar demandas: elas serão enviadas quando o sinal voltar.
      </div>
    )
  }
  if (enviados.length) {
    return (
      <div role="status" className="no-print flex items-center justify-center gap-2 bg-mata-700 px-4 py-2 text-center text-sm font-semibold text-white">
        <CheckCircle2 className="size-4 shrink-0" aria-hidden />
        Internet de volta! Demanda(s) enviada(s): {enviados.join(', ')}
        <button aria-label="Fechar aviso" onClick={() => setEnviados([])}><X className="size-4" /></button>
      </div>
    )
  }
  return null
}

// Evento que o Chrome/Android dispara quando o site pode ser instalado
interface EventoInstalar extends Event { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> }

const jaInstalado = () => window.matchMedia('(display-mode: standalone)').matches
const ehIphone = () => /iphone|ipad|ipod/i.test(navigator.userAgent)

// Botão "Instalar o app": no Android e no computador abre o pedido de instalação; no iPhone mostra como fazer
export function BotaoInstalar({ className = '' }: { className?: string }) {
  const [evento, setEvento] = useState<EventoInstalar | null>(null)
  const [dicaIphone, setDicaIphone] = useState(false)
  const [instalado, setInstalado] = useState(jaInstalado())

  useEffect(() => {
    const aoPoderInstalar = (e: Event) => { e.preventDefault(); setEvento(e as EventoInstalar) }
    const aoInstalar = () => setInstalado(true)
    window.addEventListener('beforeinstallprompt', aoPoderInstalar)
    window.addEventListener('appinstalled', aoInstalar)
    return () => {
      window.removeEventListener('beforeinstallprompt', aoPoderInstalar)
      window.removeEventListener('appinstalled', aoInstalar)
    }
  }, [])

  if (instalado || (!evento && !ehIphone())) return null

  return (
    <div className={className}>
      <button
        className="btn-sol w-full text-lg sm:w-auto"
        onClick={async () => {
          if (evento) {
            await evento.prompt()
            setEvento(null)
          } else setDicaIphone(true)
        }}
      >
        <Download aria-hidden /> Instalar o app
      </button>
      {dicaIphone && (
        <p className="mt-3 rounded-xl bg-white p-3 text-sm text-stone-800 shadow">
          No iPhone: toque em <Share className="inline size-4" aria-label="Compartilhar" /> <strong>Compartilhar</strong> e depois em{' '}
          <strong>“Adicionar à Tela de Início”</strong>.
        </p>
      )}
    </div>
  )
}
