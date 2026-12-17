# AGRODEMANDA – Sistema Municipal de Gestão das Demandas Rurais

Protótipo para o desafio da Prefeitura de Santa Cruz do Capibaribe – PE.
*"A demanda da comunidade na palma da mão."*

- **Frontend:** este projeto (React + Vite + Tailwind), rodando no seu computador.
- **Backend:** projeto próprio no Supabase (banco, login e fotos). O esquema foi gerado
  originalmente pelo Lovable e está em `supabase/schema-lovable.sql`.

## Como rodar

```bash
npm install
npm run dev
```

Abra http://localhost:5173

> Este computador não tem a instrução AVX no processador, por isso usamos **Vite 6**.
> O Vite 8 trava com "Instrução ilegal".

## Montar o banco num projeto Supabase novo

1. Crie um projeto em https://supabase.com.
2. Abra o **SQL Editor**, cole todo o conteúdo de `supabase/setup-completo.sql` e clique em **Run**.
   Isso cria as tabelas, as regras de segurança, os dados de exemplo, o bucket de fotos e as contas demo.
3. Coloque a Project URL e a publishable key no arquivo `.env`.

As contas demo funcionam pelos botões "Entrar como agricultor/gestor" da tela de login.

## Telas

| Rota | Quem acessa | O que faz |
|---|---|---|
| `/` | todos | Apresentação |
| `/consulta` | todos | Consulta pública por protocolo (sem dados pessoais) |
| `/entrar` | todos | Login, cadastro e acesso demo |
| `/agricultor` | agricultor | Minhas demandas + linha do tempo |
| `/agricultor/nova` | agricultor | Formulário passo a passo com GPS, mapa e fotos |
| `/secretaria` | gestor | Indicadores e gráficos |
| `/secretaria/demandas` | gestor | Lista com filtros, CSV e impressão/PDF |
| `/secretaria/demandas/:id` | gestor | Detalhe: status, prioridade, responsável, histórico |
| `/secretaria/kanban` | gestor | Quadro de arrastar e soltar |
| `/secretaria/comunidades` | gestor | Visão agregada por comunidade (para o CMDRS) |
| `/secretaria/mapa` | gestor | Mapa das demandas |
| `/secretaria/cadastros` | gestor | Cadastro de agricultores, associações, comunidades e serviços |

## Publicar a demonstração (Cloudflare Pages, gratuito)

Escolhemos o Cloudflare Pages por três motivos: tráfego ilimitado para sites estáticos, publicações que não
gastam créditos (o site não é pausado) e servidores no Brasil.

1. `npm run build` gera a pasta `dist/`, que já leva o `.env` e o `_redirects` (o arquivo de rotas).
2. Em https://dash.cloudflare.com, vá em **Workers & Pages → Create → Pages → Upload assets**
   (ou "Use direct upload"). Dê o nome `agrodemanda` ao projeto e arraste a pasta `dist/`.
3. O site fica em `https://agrodemanda.pages.dev` (ou no nome que estiver livre).
4. No Supabase, em **Authentication → URL Configuration**, coloque esse endereço em **Site URL**.

Para atualizar: rode o build de novo e, no projeto, use **Create deployment** para enviar a nova `dist/`.

## App instalável (PWA) e modo sem internet

- **Instalar:** no Android, botão "Instalar o app no celular" (página inicial e "Minhas demandas").
  No iPhone: Compartilhar → "Adicionar à Tela de Início".
- **Sem internet:** a demanda fica guardada no celular (IndexedDB) e é enviada sozinha quando o sinal volta
  (`src/lib/offline.ts`). Comunidades, serviços e pedaços do mapa já vistos ficam em cache (`vite.config.ts`).
- O service worker só funciona na versão de produção. Para testar no computador:
  `npm run build && npm run preview` e abra http://localhost:4173
