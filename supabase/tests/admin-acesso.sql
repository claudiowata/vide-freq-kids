-- Administrador lê e grava a rede inteira. Quem não é admin continua na própria árvore.
-- O mês fechado não abre nem para o administrador. Rollback, sem dados reais.
\set ON_ERROR_STOP on

begin;

insert into auth.users (
  instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
  confirmation_token, recovery_token, email_change_token_new, email_change
) values (
  '00000000-0000-0000-0000-000000000000',
  '88888888-8888-4888-8888-888888888881',
  'authenticated',
  'authenticated',
  'admin.total@videfreqkids.test',
  extensions.crypt('Senha-Admin-123', extensions.gen_salt('bf')),
  now(),
  '{"provider":"email","providers":["email"],"profile_role":"admin","role":"admin","is_admin":true,"must_change_password":false}'::jsonb,
  '{"full_name":"Admin Total"}'::jsonb,
  now(), now(), '', '', '', ''
);

do $$
declare
  total int;
  visto int;
  perfil public.profiles;
begin
  select * into perfil
  from public.profiles
  where id = '88888888-8888-4888-8888-888888888881';
  if perfil.role is distinct from 'admin'
     or perfil.is_admin is not true
     or perfil.supervisor_id is not null then
    raise exception 'administrador nasceu dentro da hierarquia: % % %',
      perfil.role, perfil.is_admin, perfil.supervisor_id;
  end if;

  select count(*) into total from public.cells;
  perform set_config('request.jwt.claim.sub', '88888888-8888-4888-8888-888888888881', true);
  perform set_config(
    'request.jwt.claims',
    '{"sub":"88888888-8888-4888-8888-888888888881","role":"authenticated"}',
    true
  );
  execute 'set local role authenticated';
  select count(*) into visto from public.cells;
  if visto <> total or visto < 2 then
    raise exception 'administrador não leu todas as células: % de %', visto, total;
  end if;
  select count(*) into visto from public.children;
  if visto = 0 then
    raise exception 'administrador não leu as crianças';
  end if;
  update public.cells
  set address = 'Rua do Admin, 1'
  where id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa3';
  if found then
    raise exception 'administrador editou uma célula';
  end if;
  update public.attendance
  set present = true
  where meeting_id in (
    select id from public.meetings
    where cell_id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa3'
  );
  if found then
    raise exception 'administrador lançou frequência';
  end if;
end $$;

reset role;

do $$
declare
  endereco text;
begin
  select address into endereco
  from public.cells
  where id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa3';
  if endereco is distinct from 'Rua das Palmeiras, 7 — Bairro Exemplo' then
    raise exception 'a célula mudou sob o administrador: %', endereco;
  end if;
end $$;

select set_config('request.jwt.claim.sub', '22222222-2222-4222-8222-222222222222', true);
select set_config(
  'request.jwt.claims',
  '{"sub":"22222222-2222-4222-8222-222222222222","role":"authenticated"}',
  true
);
set local role authenticated;

do $$
declare
  n int;
begin
  select count(*) into n from public.cells;
  if n <> 1 then
    raise exception 'Bruno, líder, passou a ver a rede inteira: %', n;
  end if;
  update public.cells
  set address = 'Rua do Bruno'
  where id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa3';
  if found then
    raise exception 'Bruno editou a célula da outra árvore';
  end if;
end $$;

reset role;

insert into public.monthly_reports (cell_id, year, month, members_count)
values ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa3', 2026, 8, 1);
update public.monthly_reports
set fechado_em = now()
where cell_id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa3'
  and year = 2026 and month = 8;

select set_config('request.jwt.claim.sub', '88888888-8888-4888-8888-888888888881', true);
select set_config(
  'request.jwt.claims',
  '{"sub":"88888888-8888-4888-8888-888888888881","role":"authenticated"}',
  true
);
set local role authenticated;

do $$
begin
  update public.monthly_reports
  set perdidos = 1
  where cell_id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa3'
    and year = 2026 and month = 8;
  if found then
    raise exception 'administrador editou o relatório';
  end if;
end $$;

select public.criar_conta_lideranca(
  '99999999-9999-4999-8999-999999999991',
  'Pastora Nova',
  'pastora.nova@videfreqkids.test',
  'pastor',
  null
);
select public.criar_conta_lideranca(
  '99999999-9999-4999-8999-999999999992',
  'Discipuladora Nova',
  'discipuladora.nova@videfreqkids.test',
  'discipulador',
  '99999999-9999-4999-8999-999999999991'
);
select public.criar_conta_lideranca(
  '99999999-9999-4999-8999-999999999993',
  'Líder Solto',
  'lider.solto@videfreqkids.test',
  'lider',
  null
);

reset role;

do $$
begin
  update public.profiles
  set obreira_id = '88888888-8888-4888-8888-888888888881'
  where id = '11111111-1111-4111-8111-111111111111';
  raise exception 'aceitou o administrador como obreira';
exception
  when others then
    if sqlerrm ilike '%aceitou o administrador%' then
      raise;
    end if;
    if sqlerrm not ilike '%não é obreira%' then
      raise exception 'erro inesperado na obreira: %', sqlerrm;
    end if;
end $$;

do $$
begin
  update public.profiles
  set supervisor_id = '88888888-8888-4888-8888-888888888881'
  where id = '44444444-4444-4444-8444-444444444444';
  raise exception 'aceitou o administrador como superior';
exception
  when others then
    if sqlerrm ilike '%aceitou o administrador%' then
      raise;
    end if;
    if sqlerrm not ilike '%não é superior%' then
      raise exception 'erro inesperado no superior: %', sqlerrm;
    end if;
end $$;

reset role;

do $$
declare
  n int;
begin
  select count(*) into n from public.profiles
  where id in (
    '99999999-9999-4999-8999-999999999991',
    '99999999-9999-4999-8999-999999999992',
    '99999999-9999-4999-8999-999999999993'
  );
  if n <> 3 then
    raise exception 'o administrador não criou os três papéis, veio %', n;
  end if;
  if not exists (
    select 1 from public.profiles
    where id = '99999999-9999-4999-8999-999999999993'
      and role = 'lider' and supervisor_id is null
  ) then
    raise exception 'líder sem discipuladora não foi aceito';
  end if;
end $$;

select set_config('request.jwt.claim.sub', '22222222-2222-4222-8222-222222222222', true);
select set_config(
  'request.jwt.claims',
  '{"sub":"22222222-2222-4222-8222-222222222222","role":"authenticated"}',
  true
);
set local role authenticated;

do $$
begin
  perform public.criar_conta_lideranca(
    '99999999-9999-4999-8999-999999999994',
    'Conta Indevida',
    'indevida@videfreqkids.test',
    'lider',
    null
  );
  raise exception 'Bruno criou uma conta';
exception
  when others then
    if sqlerrm ilike '%Bruno criou%' then
      raise;
    end if;
    if sqlerrm not ilike '%só o administrador cria contas%' then
      raise exception 'erro inesperado ao barrar o líder: %', sqlerrm;
    end if;
end $$;

rollback;
