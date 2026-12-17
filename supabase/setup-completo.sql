-- =====================================================================
-- AGRODEMANDA – instalação completa num projeto Supabase novo
-- Cole TUDO no "SQL Editor" do Supabase e clique em "Run". Rodar só 1 vez.
--   1) esquema + regras de segurança + dados de demonstração (gerado pelo Lovable)
--   2) bucket "demandas" para fotos
--   3) contas de demonstração (agricultor e gestor)
-- =====================================================================

-- Esquema + dados de demonstração criados pelo Lovable (versão aplicada no banco).
-- migração Lovable: agrodemanda_schema_e_dados
-- ===== Tipos =====
create type public.app_role as enum ('agricultor','gestor','admin');
create type public.demanda_status as enum ('Recebida','Em análise','Programada','Em execução','Concluída','Indeferida');
create type public.demanda_prioridade as enum ('Baixa','Média','Alta','Urgente');
create type public.demanda_tipo as enum ('individual','coletiva');

-- ===== Tabelas =====
create table public.comunidades (
  id uuid primary key default gen_random_uuid(),
  slug text unique,
  nome text not null unique,
  descricao text,
  latitude double precision,
  longitude double precision,
  created_at timestamptz not null default now()
);
grant select on public.comunidades to anon;
grant select, insert, update, delete on public.comunidades to authenticated;
grant all on public.comunidades to service_role;
alter table public.comunidades enable row level security;

create table public.associacoes (
  id uuid primary key default gen_random_uuid(),
  nome text not null,
  cnpj text,
  comunidade_id uuid references public.comunidades(id) on delete set null,
  presidente text,
  telefone text,
  created_at timestamptz not null default now()
);
-- O Supabase já dá ao anon leitura da tabela inteira; tiramos para valer só as colunas abaixo
revoke select on public.associacoes from anon;
grant select (id, nome, comunidade_id) on public.associacoes to anon;
grant select, insert, update, delete on public.associacoes to authenticated;
grant all on public.associacoes to service_role;
alter table public.associacoes enable row level security;

create table public.perfis (
  id uuid primary key default gen_random_uuid(),
  user_id uuid unique references auth.users(id) on delete set null,
  nome text not null,
  cpf text,
  telefone text,
  email text,
  comunidade_id uuid references public.comunidades(id) on delete set null,
  associacao_id uuid references public.associacoes(id) on delete set null,
  caf_ativo boolean not null default false,
  caf_numero text,
  created_at timestamptz not null default now()
);
grant select, insert, update, delete on public.perfis to authenticated;
grant all on public.perfis to service_role;
alter table public.perfis enable row level security;

create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  role public.app_role not null,
  unique (user_id, role)
);
grant select on public.user_roles to authenticated;
grant all on public.user_roles to service_role;
alter table public.user_roles enable row level security;

create table public.tipos_servico (
  id uuid primary key default gen_random_uuid(),
  slug text unique,
  nome text not null unique,
  descricao text,
  ordem int not null default 0,
  ativo boolean not null default true,
  created_at timestamptz not null default now()
);
grant select on public.tipos_servico to anon;
grant select, insert, update, delete on public.tipos_servico to authenticated;
grant all on public.tipos_servico to service_role;
alter table public.tipos_servico enable row level security;

create sequence public.demanda_protocolo_seq start 100;

create table public.demandas (
  id uuid primary key default gen_random_uuid(),
  protocolo text unique,
  tipo public.demanda_tipo not null default 'individual',
  solicitante_id uuid references public.perfis(id) on delete set null,
  criado_por uuid,
  associacao_id uuid references public.associacoes(id),
  comunidade_id uuid not null references public.comunidades(id),
  tipo_servico_id uuid not null references public.tipos_servico(id),
  descricao text not null,
  qtd_beneficiados int not null default 1,
  area_ha numeric(10,2),
  latitude double precision,
  longitude double precision,
  status public.demanda_status not null default 'Recebida',
  prioridade public.demanda_prioridade not null default 'Média',
  responsavel text,
  data_programada date,
  data_conclusao timestamptz,
  observacao_status text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint coletiva_requer_associacao check (tipo = 'individual' or associacao_id is not null),
  constraint qtd_positiva check (qtd_beneficiados >= 1)
);
create index demandas_status_idx on public.demandas(status);
create index demandas_comunidade_idx on public.demandas(comunidade_id);
create index demandas_solicitante_idx on public.demandas(solicitante_id);
grant select, insert, update, delete on public.demandas to authenticated;
grant all on public.demandas to service_role;
alter table public.demandas enable row level security;

create table public.demanda_fotos (
  id uuid primary key default gen_random_uuid(),
  demanda_id uuid not null references public.demandas(id) on delete cascade,
  path text not null,
  nome text,
  mime text,
  enviado_por uuid default auth.uid(),
  created_at timestamptz not null default now()
);
grant select, insert, delete on public.demanda_fotos to authenticated;
grant all on public.demanda_fotos to service_role;
alter table public.demanda_fotos enable row level security;

create table public.historico_demanda (
  id uuid primary key default gen_random_uuid(),
  demanda_id uuid not null references public.demandas(id) on delete cascade,
  status_anterior public.demanda_status,
  status_novo public.demanda_status not null,
  observacao text,
  autor_id uuid,
  autor_nome text,
  created_at timestamptz not null default now()
);
create index historico_demanda_idx on public.historico_demanda(demanda_id, created_at);
grant select, insert on public.historico_demanda to authenticated;
grant all on public.historico_demanda to service_role;
alter table public.historico_demanda enable row level security;

-- ===== Funções de papel =====
create or replace function public.has_role(_user_id uuid, _role public.app_role)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles where user_id = _user_id and role = _role)
$$;

create or replace function public.is_staff(_user_id uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles where user_id = _user_id and role in ('gestor','admin'))
$$;

create or replace function public.meu_perfil_id()
returns uuid language sql stable security definer set search_path = public as $$
  select id from public.perfis where user_id = auth.uid() limit 1
$$;

create or replace function public.pode_ver_demanda(_demanda_id uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.demandas d
    where d.id = _demanda_id
      and (public.is_staff(auth.uid()) or (d.solicitante_id is not null and d.solicitante_id = public.meu_perfil_id()))
  )
$$;

-- ===== Políticas =====
create policy "Leitura pública de comunidades" on public.comunidades for select to anon, authenticated using (true);
create policy "Secretaria cadastra comunidades" on public.comunidades for insert to authenticated with check (public.is_staff(auth.uid()));
create policy "Secretaria altera comunidades" on public.comunidades for update to authenticated using (public.is_staff(auth.uid())) with check (public.is_staff(auth.uid()));
create policy "Secretaria exclui comunidades" on public.comunidades for delete to authenticated using (public.is_staff(auth.uid()));

create policy "Leitura pública de tipos de serviço" on public.tipos_servico for select to anon, authenticated using (true);
create policy "Secretaria cadastra tipos" on public.tipos_servico for insert to authenticated with check (public.is_staff(auth.uid()));
create policy "Secretaria altera tipos" on public.tipos_servico for update to authenticated using (public.is_staff(auth.uid())) with check (public.is_staff(auth.uid()));
create policy "Secretaria exclui tipos" on public.tipos_servico for delete to authenticated using (public.is_staff(auth.uid()));

create policy "Leitura de associações" on public.associacoes for select to anon, authenticated using (true);
create policy "Secretaria cadastra associações" on public.associacoes for insert to authenticated with check (public.is_staff(auth.uid()));
create policy "Secretaria altera associações" on public.associacoes for update to authenticated using (public.is_staff(auth.uid())) with check (public.is_staff(auth.uid()));
create policy "Secretaria exclui associações" on public.associacoes for delete to authenticated using (public.is_staff(auth.uid()));

create policy "Agricultor vê o próprio perfil e Secretaria vê todos" on public.perfis for select to authenticated using (user_id = auth.uid() or public.is_staff(auth.uid()));
create policy "Secretaria cadastra agricultores" on public.perfis for insert to authenticated with check (public.is_staff(auth.uid()));
create policy "Agricultor edita o próprio perfil e Secretaria edita todos" on public.perfis for update to authenticated using (user_id = auth.uid() or public.is_staff(auth.uid())) with check (user_id = auth.uid() or public.is_staff(auth.uid()));
create policy "Secretaria exclui agricultores" on public.perfis for delete to authenticated using (public.is_staff(auth.uid()));

create policy "Usuário vê os próprios papéis" on public.user_roles for select to authenticated using (user_id = auth.uid() or public.is_staff(auth.uid()));

create policy "Ver demandas próprias ou todas (Secretaria)" on public.demandas for select to authenticated using (public.is_staff(auth.uid()) or solicitante_id = public.meu_perfil_id());
create policy "Registrar demanda própria" on public.demandas for insert to authenticated with check (public.is_staff(auth.uid()) or solicitante_id = public.meu_perfil_id());
create policy "Editar demanda própria ou qualquer (Secretaria)" on public.demandas for update to authenticated using (public.is_staff(auth.uid()) or solicitante_id = public.meu_perfil_id()) with check (public.is_staff(auth.uid()) or solicitante_id = public.meu_perfil_id());
create policy "Secretaria exclui demandas" on public.demandas for delete to authenticated using (public.is_staff(auth.uid()));

create policy "Ver fotos de demandas visíveis" on public.demanda_fotos for select to authenticated using (public.pode_ver_demanda(demanda_id));
create policy "Anexar fotos a demandas visíveis" on public.demanda_fotos for insert to authenticated with check (public.pode_ver_demanda(demanda_id));
create policy "Secretaria remove fotos" on public.demanda_fotos for delete to authenticated using (public.is_staff(auth.uid()));

create policy "Ver histórico de demandas visíveis" on public.historico_demanda for select to authenticated using (public.pode_ver_demanda(demanda_id));
create policy "Secretaria registra observações" on public.historico_demanda for insert to authenticated with check (public.is_staff(auth.uid()) and autor_id = auth.uid());

-- ===== Gatilhos de demandas =====
create or replace function public.nome_do_autor()
returns text language sql stable security definer set search_path = public as $$
  select coalesce((select nome from public.perfis where user_id = auth.uid() limit 1), 'Sistema')
$$;

create or replace function public.demandas_before_insert()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is not null and not public.is_staff(auth.uid()) then
    new.status := 'Recebida';
    new.prioridade := 'Média';
    new.responsavel := null;
    new.data_programada := null;
    new.data_conclusao := null;
    new.created_at := now();
  end if;
  if new.criado_por is null then new.criado_por := auth.uid(); end if;
  if new.protocolo is null then
    new.protocolo := 'AGD-' || to_char(coalesce(new.created_at, now()) at time zone 'America/Recife', 'YYYY') || '-' || lpad(nextval('public.demanda_protocolo_seq')::text, 6, '0');
  end if;
  return new;
end $$;

create or replace function public.demandas_after_insert()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.historico_demanda (demanda_id, status_anterior, status_novo, observacao, autor_id, autor_nome, created_at)
  values (new.id, null, new.status, coalesce(nullif(trim(new.observacao_status), ''), 'Demanda registrada.'), auth.uid(), public.nome_do_autor(), new.created_at);
  return new;
end $$;

create or replace function public.demandas_before_update()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is not null and not public.is_staff(auth.uid()) then
    new.status := old.status;
    new.prioridade := old.prioridade;
    new.responsavel := old.responsavel;
    new.data_programada := old.data_programada;
    new.data_conclusao := old.data_conclusao;
    new.solicitante_id := old.solicitante_id;
  end if;
  new.protocolo := old.protocolo;
  new.created_at := old.created_at;
  if new.status is distinct from old.status then
    if new.status = 'Concluída' and new.data_conclusao is null then
      new.data_conclusao := now();
    elsif new.status <> 'Concluída' then
      new.data_conclusao := null;
    end if;
    insert into public.historico_demanda (demanda_id, status_anterior, status_novo, observacao, autor_id, autor_nome)
    values (new.id, old.status, new.status, nullif(trim(new.observacao_status), ''), auth.uid(), public.nome_do_autor());
  end if;
  new.observacao_status := null;
  new.updated_at := now();
  return new;
end $$;

create trigger demandas_bi before insert on public.demandas for each row execute function public.demandas_before_insert();
create trigger demandas_ai after insert on public.demandas for each row execute function public.demandas_after_insert();
create trigger demandas_bu before update on public.demandas for each row execute function public.demandas_before_update();

-- ===== Cadastro automático do perfil =====
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  m jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
  v_com uuid;
  v_assoc uuid;
begin
  begin v_com := nullif(m->>'comunidade_id', '')::uuid; exception when others then v_com := null; end;
  begin v_assoc := nullif(m->>'associacao_id', '')::uuid; exception when others then v_assoc := null; end;
  if v_com is not null and not exists (select 1 from public.comunidades where id = v_com) then v_com := null; end if;
  if v_assoc is not null and not exists (select 1 from public.associacoes where id = v_assoc) then v_assoc := null; end if;

  insert into public.perfis (user_id, nome, cpf, telefone, email, comunidade_id, associacao_id, caf_ativo, caf_numero)
  values (
    new.id,
    coalesce(nullif(trim(m->>'nome'), ''), split_part(new.email, '@', 1)),
    nullif(trim(m->>'cpf'), ''),
    nullif(trim(m->>'telefone'), ''),
    new.email,
    v_com,
    v_assoc,
    coalesce(lower(m->>'caf_ativo') in ('true','sim','1'), false),
    nullif(trim(m->>'caf_numero'), '')
  );
  insert into public.user_roles (user_id, role) values (new.id, 'agricultor') on conflict do nothing;
  return new;
end $$;

create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

-- ===== Consulta pública de protocolo (sem dados pessoais) =====
create or replace function public.consultar_protocolo(_protocolo text)
returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'protocolo', d.protocolo,
    'status', d.status,
    'tipo', d.tipo,
    'servico', t.nome,
    'comunidade', c.nome,
    'created_at', d.created_at,
    'data_programada', d.data_programada,
    'data_conclusao', d.data_conclusao,
    'historico', coalesce((
      select jsonb_agg(jsonb_build_object('status_anterior', h.status_anterior, 'status_novo', h.status_novo, 'observacao', h.observacao, 'created_at', h.created_at) order by h.created_at)
      from public.historico_demanda h where h.demanda_id = d.id
    ), '[]'::jsonb)
  )
  from public.demandas d
  join public.tipos_servico t on t.id = d.tipo_servico_id
  join public.comunidades c on c.id = d.comunidade_id
  where upper(trim(d.protocolo)) = upper(trim(_protocolo))
  limit 1
$$;
grant execute on function public.consultar_protocolo(text) to anon, authenticated;

-- ===== Storage: arquivos das demandas =====
create policy "Envio de arquivos de demandas" on storage.objects for insert to authenticated
  with check (bucket_id = 'demandas' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "Leitura de arquivos de demandas" on storage.objects for select to authenticated
  using (bucket_id = 'demandas' and ((storage.foldername(name))[1] = auth.uid()::text or public.is_staff(auth.uid())));
create policy "Secretaria exclui arquivos de demandas" on storage.objects for delete to authenticated
  using (bucket_id = 'demandas' and public.is_staff(auth.uid()));

-- ===== Dados iniciais =====
insert into public.comunidades (slug, nome, descricao, latitude, longitude) values
  ('magana', 'Magana', 'Zona rural – região norte do município', -7.905, -36.245),
  ('lagoa-barbosa', 'Lagoa do Barbosa', 'Zona rural – região leste', -7.985, -36.155),
  ('barra-cruz', 'Barra da Cruz', 'Zona rural – região nordeste', -7.920, -36.140),
  ('cacimba-baixo', 'Cacimba de Baixo', 'Zona rural – região sul', -8.000, -36.230),
  ('carrapicho-velho', 'Carrapicho Velho', 'Zona rural – região norte', -7.880, -36.190),
  ('carrapicho-novo', 'Carrapicho Novo', 'Zona rural – região noroeste', -7.870, -36.215);

insert into public.tipos_servico (slug, nome, ordem) values
  ('solo', 'Preparo e correção de solo', 1),
  ('terra-pronta', 'Terra Pronta', 2),
  ('sementes', 'Distribuição de sementes', 3),
  ('plantio', 'Plantio e apoio à produção agrícola', 4),
  ('maquinas', 'Máquinas e implementos', 5),
  ('barreiros', 'Barreiros e pequenos mananciais', 6),
  ('agua', 'Abastecimento e recursos hídricos', 7),
  ('estradas', 'Manutenção de estradas rurais', 8),
  ('ater', 'Assistência técnica', 9),
  ('pecuaria', 'Apoio à pecuária', 10),
  ('leite', 'Produção de leite', 11),
  ('comercializacao', 'Apoio à comercialização', 12),
  ('paa-pnae', 'PAA e PNAE', 13),
  ('caf', 'CAF', 14),
  ('ccir', 'CCIR', 15),
  ('itr', 'ITR', 16),
  ('umc', 'Serviços relacionados à UMC', 17),
  ('incentivo', 'Programas de incentivo à agricultura familiar', 18),
  ('outras', 'Outras necessidades', 19);

insert into public.associacoes (id, nome, cnpj, comunidade_id, presidente, telefone)
select v.id::uuid, v.nome, v.cnpj, c.id, v.presidente, v.telefone
from (values
  ('b0000000-0000-4000-8000-000000000001', 'Associação dos Agricultores Familiares do Sítio Magana', '12.345.678/0001-01', 'magana', 'Antônio Pereira Lima', '(81) 99811-2201'),
  ('b0000000-0000-4000-8000-000000000002', 'Associação Comunitária Rural de Lagoa do Barbosa', '12.345.678/0001-02', 'lagoa-barbosa', 'João Batista Oliveira', '(81) 99811-2202'),
  ('b0000000-0000-4000-8000-000000000003', 'Associação dos Pequenos Produtores da Barra da Cruz', null, 'barra-cruz', 'Severino Ramos da Costa', '(81) 99811-2203'),
  ('b0000000-0000-4000-8000-000000000004', 'Associação Rural de Cacimba de Baixo', '12.345.678/0001-04', 'cacimba-baixo', 'Raimunda Silva Araújo', '(81) 99811-2204'),
  ('b0000000-0000-4000-8000-000000000005', 'Associação dos Moradores e Agricultores do Carrapicho Velho', null, 'carrapicho-velho', 'Ana Cláudia Nascimento', '(81) 99811-2205'),
  ('b0000000-0000-4000-8000-000000000006', 'Associação Agropecuária do Carrapicho Novo', '12.345.678/0001-06', 'carrapicho-novo', 'Terezinha de Jesus Barros', '(81) 99811-2206'),
  ('b0000000-0000-4000-8000-000000000007', 'Associação de Criadores de Caprinos e Ovinos de Magana', null, 'magana', 'Damião Freitas Silva', '(81) 99811-2207'),
  ('b0000000-0000-4000-8000-000000000008', 'Associação das Mulheres Agricultoras de Lagoa do Barbosa', null, 'lagoa-barbosa', 'Luzia Gomes Ferreira', '(81) 99811-2208')
) v(id, nome, cnpj, com, presidente, telefone)
join public.comunidades c on c.slug = v.com;

insert into public.perfis (id, nome, cpf, telefone, email, comunidade_id, associacao_id, caf_ativo, caf_numero)
select ('a0000000-0000-4000-8000-0000000000' || v.n)::uuid, v.nome, v.cpf, v.tel, v.email, c.id,
  case when v.a is null then null else ('b0000000-0000-4000-8000-0000000000' || v.a)::uuid end,
  v.caf, v.cafnum
from (values
  ('01', 'José Ferreira da Silva', '111.222.333-01', '(81) 99700-1001', 'agricultor.demo@agrodemanda.app', 'magana', '01', true, 'PE-CAF-2025-000101'),
  ('02', 'Maria das Dores Santos', '111.222.333-02', '(81) 99700-1002', null, 'magana', '01', true, 'PE-CAF-2025-000102'),
  ('03', 'Antônio Pereira Lima', '111.222.333-03', '(81) 99700-1003', null, 'magana', '07', true, 'PE-CAF-2024-000103'),
  ('04', 'Francisca Alves de Souza', '111.222.333-04', '(81) 99700-1004', null, 'lagoa-barbosa', '02', true, null),
  ('05', 'João Batista Oliveira', '111.222.333-05', '(81) 99700-1005', null, 'lagoa-barbosa', '02', true, 'PE-CAF-2025-000105'),
  ('06', 'Luzia Gomes Ferreira', '111.222.333-06', '(81) 99700-1006', null, 'lagoa-barbosa', '08', false, null),
  ('07', 'Severino Ramos da Costa', '111.222.333-07', '(81) 99700-1007', null, 'barra-cruz', '03', true, null),
  ('08', 'Josefa Maria Bezerra', '111.222.333-08', '(81) 99700-1008', null, 'barra-cruz', '03', true, 'PE-CAF-2025-000108'),
  ('09', 'Manoel Cândido Neto', '111.222.333-09', '(81) 99700-1009', null, 'barra-cruz', null, false, null),
  ('10', 'Raimunda Silva Araújo', '111.222.333-10', '(81) 99700-1010', null, 'cacimba-baixo', '04', true, null),
  ('11', 'Pedro Henrique Cavalcanti', '111.222.333-11', '(81) 99700-1011', null, 'cacimba-baixo', '04', false, null),
  ('12', 'Cícero Batista Melo', '111.222.333-12', '(81) 99700-1012', null, 'cacimba-baixo', null, true, null),
  ('13', 'Ana Cláudia Nascimento', '111.222.333-13', '(81) 99700-1013', null, 'carrapicho-velho', '05', true, 'PE-CAF-2025-000113'),
  ('14', 'Francisco de Assis Moura', '111.222.333-14', '(81) 99700-1014', null, 'carrapicho-velho', '05', true, null),
  ('15', 'Expedito Rodrigues Lima', '111.222.333-15', '(81) 99700-1015', null, 'carrapicho-velho', null, false, null),
  ('16', 'Terezinha de Jesus Barros', '111.222.333-16', '(81) 99700-1016', null, 'carrapicho-novo', '06', true, null),
  ('17', 'Gilberto Soares Xavier', '111.222.333-17', '(81) 99700-1017', null, 'carrapicho-novo', '06', true, null),
  ('18', 'Rita de Cássia Monteiro', '111.222.333-18', '(81) 99700-1018', null, 'carrapicho-novo', null, false, null),
  ('19', 'Damião Freitas Silva', '111.222.333-19', '(81) 99700-1019', null, 'magana', '07', true, null),
  ('20', 'Edneide Pereira Santos', '111.222.333-20', '(81) 99700-1020', null, 'lagoa-barbosa', '08', true, null),
  ('21', 'Valdemir José Tavares', '111.222.333-21', '(81) 99700-1021', null, 'barra-cruz', '03', false, null),
  ('22', 'Cleide Maria Albuquerque', '111.222.333-22', '(81) 99700-1022', null, 'cacimba-baixo', '04', true, null),
  ('23', 'Joaquim Lúcio Batista', '111.222.333-23', '(81) 99700-1023', null, 'carrapicho-velho', '05', true, null),
  ('24', 'Marlene Aparecida Cruz', '111.222.333-24', '(81) 99700-1024', null, 'carrapicho-novo', '06', true, null)
) v(n, nome, cpf, tel, email, com, a, caf, cafnum)
join public.comunidades c on c.slug = v.com;

insert into public.demandas (tipo, solicitante_id, associacao_id, comunidade_id, tipo_servico_id, descricao, qtd_beneficiados, area_ha, latitude, longitude, status, prioridade, responsavel, data_programada, data_conclusao, created_at)
select v.tipo::public.demanda_tipo,
  ('a0000000-0000-4000-8000-0000000000' || v.p)::uuid,
  case when v.a is null then null else ('b0000000-0000-4000-8000-0000000000' || v.a)::uuid end,
  c.id, t.id, v.descr, v.qtd, v.area, c.latitude + v.dlat, c.longitude + v.dlng,
  v.st::public.demanda_status, v.pr::public.demanda_prioridade, v.resp, v.dprog::date, v.dconc::timestamptz, v.cat::timestamptz
from (values
  ('individual','01',null,'magana','solo','Correção do solo com calcário em área de palma e milho.',1,2.0,0.004,-0.003,'Concluída','Média','Equipe de Mecanização','2026-05-28','2026-06-02 15:00-03','2026-05-12 09:10-03'),
  ('coletiva','02','01','magana','terra-pronta','Aração e gradagem coletiva para o plantio de milho e feijão das famílias da associação.',12,18.0,-0.002,0.005,'Concluída','Alta','Equipe de Mecanização','2026-05-25','2026-06-05 16:00-03','2026-05-14 10:20-03'),
  ('individual','04',null,'lagoa-barbosa','agua','Abastecimento com carro-pipa para consumo humano e dos animais.',1,null,0.003,0.002,'Concluída','Urgente','Equipe de Recursos Hídricos','2026-05-20','2026-05-21 11:00-03','2026-05-18 08:00-03'),
  ('individual','07',null,'barra-cruz','estradas','Recuperação de trecho da estrada vicinal com atoleiro no período de chuva.',8,null,0.001,-0.004,'Concluída','Alta','Equipe de Estradas Rurais','2026-06-03','2026-06-12 17:00-03','2026-05-22 14:30-03'),
  ('coletiva','10','04','cacimba-baixo','barreiros','Limpeza e aprofundamento do barreiro comunitário antes das chuvas.',15,null,-0.003,0.003,'Concluída','Alta','Equipe de Recursos Hídricos','2026-06-10','2026-06-25 16:00-03','2026-05-29 09:45-03'),
  ('individual','13',null,'carrapicho-velho','ater','Orientação técnica para manejo da cochonilha na palma forrageira.',1,1.5,0.002,0.002,'Concluída','Média','Assistência Técnica (ATER)','2026-06-12','2026-06-12 12:00-03','2026-06-02 11:00-03'),
  ('individual','16',null,'carrapicho-novo','caf','Emissão do CAF para acesso ao Pronaf e aos programas municipais.',1,null,0.001,0.001,'Concluída','Média','Setor de Documentação Rural','2026-06-15','2026-06-18 10:00-03','2026-06-05 08:30-03'),
  ('coletiva','05','02','lagoa-barbosa','sementes','Distribuição de sementes de milho e feijão para as famílias da associação.',22,30.0,-0.002,-0.002,'Concluída','Alta','Equipe de Apoio à Produção','2026-06-20','2026-06-22 15:00-03','2026-06-08 10:00-03'),
  ('individual','03',null,'magana','pecuaria','Apoio com vacinação e vermifugação do rebanho de caprinos.',1,null,0.005,0.004,'Concluída','Média','Equipe de Apoio à Pecuária','2026-06-25','2026-06-26 11:00-03','2026-06-11 15:20-03'),
  ('individual','11',null,'cacimba-baixo','ccir','Orientação para emissão do CCIR do imóvel rural.',1,null,0.004,-0.002,'Indeferida','Baixa','Setor de Documentação Rural',null,null,'2026-06-15 09:00-03'),
  ('coletiva','17','06','carrapicho-novo','maquinas','Cessão de trator com ensiladeira para produção de silagem coletiva.',9,6.0,-0.003,0.002,'Concluída','Média','Equipe de Mecanização','2026-07-06','2026-07-10 16:30-03','2026-06-19 10:40-03'),
  ('individual','08',null,'barra-cruz','leite','Apoio técnico para melhorar a qualidade do leite e a higiene da ordenha.',1,null,0.002,0.003,'Concluída','Média','Assistência Técnica (ATER)','2026-07-08','2026-07-08 15:00-03','2026-06-24 08:50-03'),
  ('individual','14',null,'carrapicho-velho','solo','Subsolagem em área compactada para plantio de palma.',1,3.0,-0.002,-0.003,'Concluída','Média','Equipe de Mecanização','2026-07-14','2026-07-20 17:00-03','2026-07-01 13:15-03'),
  ('coletiva','06','08','lagoa-barbosa','comercializacao','Apoio para participação das agricultoras na feira municipal da agricultura familiar.',14,null,0.004,0.004,'Concluída','Baixa','Setor de Comercialização','2026-07-25','2026-08-01 12:00-03','2026-07-06 10:30-03'),
  ('individual','12',null,'cacimba-baixo','itr','Orientação para declaração do ITR.',1,null,-0.004,0.001,'Indeferida','Baixa','Setor de Documentação Rural',null,null,'2026-07-10 14:00-03'),
  ('coletiva','19','07','magana','paa-pnae','Inscrição dos produtores de caprinos e hortaliças no PAA e no PNAE municipal.',11,null,-0.004,-0.004,'Em execução','Alta','Setor de Comercialização','2026-08-10',null,'2026-07-15 09:00-03'),
  ('individual','09',null,'barra-cruz','plantio','Apoio ao plantio de palma forrageira adensada.',1,1.0,-0.003,-0.001,'Concluída','Média','Equipe de Apoio à Produção','2026-08-05','2026-08-12 16:00-03','2026-07-21 11:10-03'),
  ('coletiva','21','03','barra-cruz','barreiros','Construção de pequeno barreiro para dessedentação animal.',10,null,0.005,-0.002,'Em execução','Urgente','Equipe de Recursos Hídricos','2026-09-01',null,'2026-07-28 08:20-03'),
  ('individual','15',null,'carrapicho-velho','umc','Atendimento na UMC para regularização do cadastro do produtor.',1,null,0.003,-0.005,'Indeferida','Baixa','Setor de Documentação Rural',null,null,'2026-08-04 10:00-03'),
  ('individual','18',null,'carrapicho-novo','agua','Instalação de cisterna e calhas para captação de água da chuva.',1,null,0.004,-0.003,'Programada','Alta','Equipe de Recursos Hídricos','2026-11-18',null,'2026-08-11 09:30-03'),
  ('coletiva','01','01','magana','terra-pronta','Programa Terra Pronta: preparo de área coletiva para a safra de inverno.',12,18.5,0.001,0.006,'Em execução','Alta','Equipe de Mecanização','2026-11-03',null,'2026-08-18 08:00-03'),
  ('individual','20',null,'lagoa-barbosa','incentivo','Informações sobre o programa municipal de incentivo à avicultura caipira.',1,null,-0.001,0.003,'Concluída','Baixa','Assistência Técnica (ATER)','2026-09-02','2026-09-02 11:00-03','2026-08-20 15:00-03'),
  ('coletiva','22','04','cacimba-baixo','estradas','Patrolamento da estrada de acesso ao Sítio Cacimba de Baixo.',25,null,0.002,0.004,'Programada','Alta','Equipe de Estradas Rurais','2026-11-20',null,'2026-08-27 09:20-03'),
  ('individual','24',null,'carrapicho-novo','pecuaria','Apoio para inseminação artificial do rebanho bovino leiteiro.',1,null,-0.001,0.004,'Em execução','Média','Equipe de Apoio à Pecuária','2026-10-28',null,'2026-09-03 10:00-03'),
  ('individual','23',null,'carrapicho-velho','maquinas','Uso da forrageira para triturar palma e capim.',1,null,0.001,0.003,'Programada','Média','Equipe de Mecanização','2026-11-12',null,'2026-09-15 14:00-03'),
  ('coletiva','13','05','carrapicho-velho','terra-pronta','Aração coletiva das áreas das famílias associadas para o plantio de milho.',16,24.0,-0.004,0.002,'Em análise','Alta',null,null,null,'2026-09-22 09:00-03'),
  ('individual','01',null,'magana','leite','Apoio para adequação do tanque de resfriamento de leite.',1,null,-0.005,0.002,'Em análise','Média',null,null,null,'2026-09-30 10:10-03'),
  ('individual','10',null,'cacimba-baixo','solo','Análise e correção do solo para horta orgânica.',1,0.5,0.001,-0.004,'Programada','Baixa','Assistência Técnica (ATER)','2026-11-14',null,'2026-10-06 08:30-03'),
  ('coletiva','16','06','carrapicho-novo','agua','Abastecimento de água por carro-pipa para as famílias associadas.',18,null,0.002,-0.001,'Em execução','Urgente','Equipe de Recursos Hídricos','2026-10-20',null,'2026-10-12 07:30-03'),
  ('individual','07',null,'barra-cruz','caf','Renovação do CAF vencido.',1,null,-0.001,0.001,'Em análise','Média','Setor de Documentação Rural',null,null,'2026-10-16 09:40-03'),
  ('individual','04',null,'lagoa-barbosa','ater','Visita técnica para orientação sobre irrigação por gotejamento.',1,0.8,0.003,-0.004,'Programada','Média','Assistência Técnica (ATER)','2026-11-11',null,'2026-10-20 13:00-03'),
  ('coletiva','03','07','magana','pecuaria','Mutirão de vacinação contra raiva no rebanho de caprinos e ovinos.',13,null,-0.003,-0.005,'Programada','Alta','Equipe de Apoio à Pecuária','2026-11-16',null,'2026-10-23 10:00-03'),
  ('individual','17',null,'carrapicho-novo','plantio','Mudas e apoio para plantio de frutíferas (caju e acerola).',1,0.5,0.005,0.001,'Em análise','Baixa',null,null,null,'2026-10-27 15:30-03'),
  ('individual','11',null,'cacimba-baixo','barreiros','Recuperação da parede do barreiro danificada pelas chuvas.',1,null,-0.002,-0.005,'Recebida','Urgente',null,null,null,'2026-10-30 08:15-03'),
  ('coletiva','08','03','barra-cruz','sementes','Distribuição de sementes crioulas para o banco de sementes comunitário.',20,25.0,0.003,0.005,'Em análise','Média',null,null,null,'2026-11-02 09:00-03'),
  ('individual','14',null,'carrapicho-velho','estradas','Bueiro entupido na estrada de acesso à propriedade.',1,null,0.005,0.000,'Recebida','Alta',null,null,null,'2026-11-03 16:20-03'),
  ('individual','20',null,'lagoa-barbosa','outras','Solicitação de apoio para cercamento da área de reserva.',1,2.0,-0.005,0.000,'Recebida','Baixa',null,null,null,'2026-11-04 11:00-03'),
  ('individual','01',null,'magana','sementes','Solicitação de sementes de sorgo e feijão para a próxima safra.',1,1.5,0.003,0.001,'Recebida','Média',null,null,null,'2026-11-05 07:40-03'),
  ('coletiva','23','05','carrapicho-velho','comercializacao','Apoio com transporte da produção até a feira de Santa Cruz do Capibaribe.',10,null,0.000,-0.004,'Recebida','Média',null,null,null,'2026-11-06 10:30-03'),
  ('individual','05',null,'lagoa-barbosa','paa-pnae','Interesse em vender polpa de frutas para o PNAE.',1,null,0.001,-0.001,'Recebida','Média',null,null,null,'2026-11-07 14:45-03')
) v(tipo, p, a, com, srv, descr, qtd, area, dlat, dlng, st, pr, resp, dprog, dconc, cat)
join public.comunidades c on c.slug = v.com
join public.tipos_servico t on t.slug = v.srv
order by v.cat::timestamptz;

-- Histórico coerente dos dados de demonstração
delete from public.historico_demanda where demanda_id is not null;

insert into public.historico_demanda (demanda_id, status_anterior, status_novo, observacao, autor_nome, created_at)
select d.id, null::public.demanda_status, 'Recebida'::public.demanda_status, 'Demanda registrada.', p.nome, d.created_at
from public.demandas d left join public.perfis p on p.id = d.solicitante_id;

with base as (
  select d.id, d.status, d.responsavel, d.data_programada, d.data_conclusao, d.created_at,
    (coalesce(d.data_conclusao, timestamptz '2026-11-08 18:00-03') - d.created_at) as span
  from public.demandas d
), marcos as (
  select b.*,
    b.created_at + least(b.span * 0.12, interval '3 days') as t_analise,
    b.created_at + least(b.span * 0.12, interval '3 days') + least(b.span * 0.2, interval '5 days') as t_prog,
    b.created_at + least(b.span * 0.4, interval '9 days') as t_indef
  from base b
)
insert into public.historico_demanda (demanda_id, status_anterior, status_novo, observacao, autor_nome, created_at)
select id, 'Recebida'::public.demanda_status, 'Em análise'::public.demanda_status, 'Demanda recebida pela Secretaria e encaminhada para análise técnica.', 'Secretaria de Agricultura', t_analise
  from marcos where status <> 'Recebida'
union all
select id, 'Em análise'::public.demanda_status, 'Indeferida'::public.demanda_status, 'Demanda indeferida: não atende aos critérios do programa ou falta documentação. Procure a Secretaria para orientação.', 'Secretaria de Agricultura', t_indef
  from marcos where status = 'Indeferida'
union all
select id, 'Em análise'::public.demanda_status, 'Programada'::public.demanda_status, 'Serviço programado para ' || to_char(data_programada, 'DD/MM/YYYY') || coalesce(' – ' || responsavel, '') || '.', 'Secretaria de Agricultura', t_prog
  from marcos where status in ('Programada','Em execução','Concluída')
union all
select id, 'Programada'::public.demanda_status, 'Em execução'::public.demanda_status, 'Equipe em campo. Serviço em execução.', 'Secretaria de Agricultura',
  greatest((data_programada::text || ' 08:00-03')::timestamptz, t_prog + interval '1 hour')
  from marcos where status in ('Em execução','Concluída')
union all
select id, 'Em execução'::public.demanda_status, 'Concluída'::public.demanda_status, 'Serviço concluído e registrado pela equipe.', 'Secretaria de Agricultura', data_conclusao
  from marcos where status = 'Concluída';

-- ===== Bucket de fotos (no Lovable foi criado fora do SQL) =====
insert into storage.buckets (id, name, public, file_size_limit)
values ('demandas', 'demandas', false, 10485760)
on conflict (id) do nothing;

-- Cria as duas contas de demonstração do protótipo.
--   agricultor@agrodemanda.demo  /  Demo@2026  -> papel "agricultor" (assume o perfil de José Ferreira, Magana)
--   gestor@agrodemanda.demo      /  Demo@2026  -> papel "gestor" (acesso ao painel da Secretaria)
do $$
declare u_ag uuid := gen_random_uuid(); u_ge uuid := gen_random_uuid();
begin
  insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
    confirmation_token, recovery_token, email_change_token_new, email_change)
  values
   ('00000000-0000-0000-0000-000000000000', u_ag, 'authenticated', 'authenticated', 'agricultor@agrodemanda.demo',
    extensions.crypt('Demo@2026', extensions.gen_salt('bf')), now(),
    '{"provider":"email","providers":["email"]}', '{"nome":"Agricultor Demo"}', now(), now(), '', '', '', ''),
   ('00000000-0000-0000-0000-000000000000', u_ge, 'authenticated', 'authenticated', 'gestor@agrodemanda.demo',
    extensions.crypt('Demo@2026', extensions.gen_salt('bf')), now(),
    '{"provider":"email","providers":["email"]}', '{"nome":"Gestor Demo"}', now(), now(), '', '', '', '');

  insert into auth.identities (provider_id, user_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
  values
   (u_ag::text, u_ag, jsonb_build_object('sub', u_ag::text, 'email', 'agricultor@agrodemanda.demo', 'email_verified', true), 'email', now(), now(), now()),
   (u_ge::text, u_ge, jsonb_build_object('sub', u_ge::text, 'email', 'gestor@agrodemanda.demo', 'email_verified', true), 'email', now(), now(), now());

  -- O trigger handle_new_user criou um perfil vazio para o agricultor demo.
  -- Trocamos por um perfil semeado que já tem demandas, para "Minhas demandas" aparecer preenchida.
  delete from public.perfis where user_id = u_ag;
  update public.perfis set user_id = u_ag, email = 'agricultor@agrodemanda.demo'
   where id = 'a0000000-0000-4000-8000-000000000001';

  insert into public.user_roles (user_id, role) values (u_ge, 'gestor');
end $$;

-- Conferência: deve listar as duas contas com seus papéis
select u.email, string_agg(r.role::text, ', ') as papeis
from auth.users u left join public.user_roles r on r.user_id = u.id
group by u.email;
