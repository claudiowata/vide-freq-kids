-- Primeira conta: o INSERT do GoTrue chega sem papel. Rollback, sem dados reais.
\set ON_ERROR_STOP on

-- (a) rede vazia + metadata só com provider: nasce a raiz, sem exceção.
-- (b) o UPDATE seguinte completa a mesma conta e não duplica o admin raiz.
begin;

truncate table public.profiles cascade;

insert into auth.users (
  instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
  confirmation_token, recovery_token, email_change_token_new, email_change
) values (
  '00000000-0000-0000-0000-000000000000',
  'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa10',
  'authenticated',
  'authenticated',
  'bootstrap.raiz@videfreqkids.test',
  extensions.crypt('Senha-Teste-123', extensions.gen_salt('bf')),
  now(),
  '{"provider":"email","providers":["email"]}'::jsonb,
  '{}'::jsonb,
  now(), now(), '', '', '', ''
);

do $$
declare
  perfil public.profiles;
  raizes int;
begin
  select * into perfil
  from public.profiles
  where id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa10';
  if perfil.role is distinct from 'admin'
     or perfil.is_admin is not true
     or perfil.supervisor_id is not null then
    raise exception 'a rede vazia não criou o administrador: % % %',
      perfil.role, perfil.is_admin, perfil.supervisor_id;
  end if;
  select count(*) into raizes
  from public.profiles
  where role = 'admin';
  if raizes <> 1 then
    raise exception 'admin raiz duplicado no bootstrap: %', raizes;
  end if;
end $$;

update auth.users
set raw_app_meta_data = '{"provider":"email","providers":["email"],"profile_role":"admin","role":"admin","is_admin":true,"must_change_password":false}'::jsonb,
    raw_user_meta_data = '{"full_name":"Raiz Exemplo"}'::jsonb
where id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa10';

do $$
declare
  perfil public.profiles;
  raizes int;
begin
  select * into perfil
  from public.profiles
  where id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa10';
  if perfil.role is distinct from 'admin'
     or perfil.is_admin is not true
     or perfil.supervisor_id is not null
     or perfil.must_change_password
     or perfil.full_name is distinct from 'Raiz Exemplo' then
    raise exception 'o UPDATE não completou o administrador: % % % % %',
      perfil.role, perfil.is_admin, perfil.supervisor_id,
      perfil.must_change_password, perfil.full_name;
  end if;
  select count(*) into raizes
  from public.profiles
  where role = 'admin';
  if raizes <> 1 then
    raise exception 'o UPDATE da raiz esbarrou no índice de admin: %', raizes;
  end if;
end $$;

rollback;

-- (c) com gente na rede, INSERT sem papel espera. UPDATE de líder com superior grava.
begin;

insert into auth.users (
  instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
  confirmation_token, recovery_token, email_change_token_new, email_change
) values (
  '00000000-0000-0000-0000-000000000000',
  'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa11',
  'authenticated',
  'authenticated',
  'lider.depois@videfreqkids.test',
  extensions.crypt('Senha-Teste-123', extensions.gen_salt('bf')),
  now(),
  '{"provider":"email","providers":["email"]}'::jsonb,
  '{"full_name":"Líder Depois"}'::jsonb,
  now(), now(), '', '', '', ''
);

do $$
declare
  n int;
begin
  select count(*) into n
  from public.profiles
  where id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa11';
  if n <> 0 then
    raise exception 'perfil nasceu antes do papel chegar';
  end if;
end $$;

update auth.users
set raw_app_meta_data = '{"provider":"email","providers":["email"],"role":"lider","supervisor_id":"11111111-1111-4111-8111-111111111111","is_admin":false,"must_change_password":true}'::jsonb
where id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa11';

do $$
declare
  perfil public.profiles;
begin
  select * into perfil
  from public.profiles
  where id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa11';
  if perfil.role is distinct from 'lider'
     or perfil.supervisor_id is distinct from '11111111-1111-4111-8111-111111111111' then
    raise exception 'líder com superior não foi gravado: % %', perfil.role, perfil.supervisor_id;
  end if;
end $$;

-- Depois da primeira sincronização, o app manda no perfil.
update public.profiles
set must_change_password = false,
    full_name = 'Nome Trocado'
where id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa11';

update auth.users
set raw_app_meta_data = '{"provider":"email","providers":["email"],"role":"pastor","supervisor_id":null,"is_admin":true,"must_change_password":true}'::jsonb,
    raw_user_meta_data = '{"full_name":"Nome do Metadata"}'::jsonb
where id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa11';

do $$
declare
  perfil public.profiles;
begin
  select * into perfil
  from public.profiles
  where id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa11';
  if perfil.full_name is distinct from 'Nome Trocado'
     or perfil.must_change_password
     or perfil.role is distinct from 'lider'
     or perfil.is_admin
     or perfil.supervisor_id is distinct from '11111111-1111-4111-8111-111111111111' then
    raise exception 'um UPDATE posterior reescreveu o perfil: % % % % %',
      perfil.full_name, perfil.must_change_password, perfil.role,
      perfil.is_admin, perfil.supervisor_id;
  end if;
end $$;

rollback;

-- Conta que já tinha papel no metadata antigo: o UPDATE não recusa nem altera.
begin;

do $$
declare
  antes public.profiles;
  depois public.profiles;
begin
  select * into antes
  from public.profiles
  where id = '11111111-1111-4111-8111-111111111111';

  update auth.users
  set raw_app_meta_data = '{"provider":"email","providers":["email"]}'::jsonb
  where id = '11111111-1111-4111-8111-111111111111';

  select * into depois
  from public.profiles
  where id = '11111111-1111-4111-8111-111111111111';
  if depois.full_name is distinct from antes.full_name
     or depois.role is distinct from antes.role
     or depois.is_admin is distinct from antes.is_admin
     or depois.supervisor_id is distinct from antes.supervisor_id
     or depois.must_change_password is distinct from antes.must_change_password then
    raise exception 'UPDATE sem papel alterou quem já tinha papel';
  end if;
end $$;

rollback;

-- (d) líder ainda sem discipuladora pode existir, sem pastora apontada.
begin;

insert into auth.users (
  instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
  confirmation_token, recovery_token, email_change_token_new, email_change
) values (
  '00000000-0000-0000-0000-000000000000',
  'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa13',
  'authenticated',
  'authenticated',
  'lider.sem@videfreqkids.test',
  extensions.crypt('Senha-Teste-123', extensions.gen_salt('bf')),
  now(),
  '{"provider":"email","providers":["email"],"role":"lider"}'::jsonb,
  '{"full_name":"Líder Sem"}'::jsonb,
  now(), now(), '', '', '', ''
);

do $$
declare
  perfil public.profiles;
begin
  select * into perfil
  from public.profiles
  where id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa13';
  if perfil.role is distinct from 'lider'
     or perfil.supervisor_id is not null
     or perfil.pastor_id is not null then
    raise exception 'líder sem discipuladora não foi aceito: % % %',
      perfil.role, perfil.supervisor_id, perfil.pastor_id;
  end if;
end $$;

rollback;

-- (e) o caminho do seed, com o papel já no INSERT, continua criando o perfil.
begin;

insert into auth.users (
  instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
  confirmation_token, recovery_token, email_change_token_new, email_change
) values (
  '00000000-0000-0000-0000-000000000000',
  'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa12',
  'authenticated',
  'authenticated',
  'seed.papel@videfreqkids.test',
  extensions.crypt('Senha-Teste-123', extensions.gen_salt('bf')),
  now(),
  '{"provider":"email","providers":["email"],"role":"discipulador","is_admin":false,"must_change_password":false}'::jsonb,
  '{"full_name":"Semente Papel"}'::jsonb,
  now(), now(), '', '', '', ''
);

do $$
declare
  perfil public.profiles;
begin
  select * into perfil
  from public.profiles
  where id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa12';
  if perfil.role is distinct from 'discipulador'
     or perfil.is_admin
     or perfil.full_name is distinct from 'Semente Papel' then
    raise exception 'o INSERT com papel do seed não gravou o perfil: % % %',
      perfil.role, perfil.is_admin, perfil.full_name;
  end if;
end $$;

rollback;
