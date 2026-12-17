-- Cria as duas contas de demonstração do protótipo.
-- Rodar UMA vez no banco (Lovable Cloud).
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
