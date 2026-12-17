-- Apaga as demandas criadas nos testes (AGD-2026-000140 a 000143).
-- Rodar no SQL Editor do Supabase. Não dá para desfazer.
-- O histórico e o registro das fotos são apagados junto (on delete cascade).

-- 1) Confira antes o que será apagado:
select protocolo, descricao, created_at
from public.demandas
where protocolo between 'AGD-2026-000140' and 'AGD-2026-000143'
order by protocolo;

-- 2) Apaga:
delete from public.demandas
where protocolo between 'AGD-2026-000140' and 'AGD-2026-000143';

-- 3) Faz o próximo protocolo voltar a ser o AGD-2026-000140
select setval('public.demanda_protocolo_seq', 139);
