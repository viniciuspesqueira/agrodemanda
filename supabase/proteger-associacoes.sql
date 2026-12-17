-- Esconde os dados pessoais das associações de quem não fez login (visitante = papel "anon").
-- Rodar UMA vez no SQL Editor do Supabase. Pode rodar de novo sem problema.
--
-- Por quê: o Supabase já dá ao "anon" permissão de ler a tabela inteira.
-- Liberar só algumas colunas não adianta enquanto essa permissão geral existir,
-- então primeiro tiramos a permissão geral e depois damos só as colunas públicas.
-- Agricultor e gestor (papel "authenticated") continuam vendo tudo.

-- 1) Tira a permissão de ler a tabela inteira
revoke select on public.associacoes from anon;

-- 2) Devolve só as colunas que o app usa sem login (lista de associações no cadastro)
grant select (id, nome, comunidade_id) on public.associacoes to anon;

-- 3) Conferência: deve mostrar só id, nome e comunidade_id
select column_name
from information_schema.column_privileges
where table_schema = 'public' and table_name = 'associacoes'
  and grantee = 'anon' and privilege_type = 'SELECT'
order by column_name;
