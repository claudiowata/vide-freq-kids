-- Perdidos e faixa da mista: soma e mês fechado. Obreira só na própria faixa.
\set ON_ERROR_STOP on

begin;

insert into public.monthly_reports (
  cell_id, year, month, members_count, children_members, youth_members, perdidos
) values (
  'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1',
  2026, 2, 4, 1, 3, 0
);

do $$
begin
  update public.monthly_reports
  set children_members = 2, youth_members = 3
  where cell_id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1'
    and year = 2026 and month = 2;
  raise exception 'aceitou faixa que não soma Qtd.Mem';
exception
  when check_violation then
    null;
  when others then
    if sqlerrm ilike '%aceitou faixa%' then
      raise;
    end if;
    if sqlerrm not ilike '%faixa_soma%' and sqlerrm not ilike '%check%' then
      raise exception 'erro inesperado na faixa: %', sqlerrm;
    end if;
end $$;

-- Bruno, líder da célula, grava Perdidos enquanto o mês está aberto.
select set_config('request.jwt.claim.sub', '22222222-2222-4222-8222-222222222222', true);
select set_config(
  'request.jwt.claims',
  '{"sub":"22222222-2222-4222-8222-222222222222","role":"authenticated"}',
  true
);
set local role authenticated;

update public.monthly_reports
set perdidos = 1
where cell_id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1'
  and year = 2026 and month = 2;

do $$
declare
  perdidos integer;
begin
  select monthly_reports.perdidos into perdidos
  from public.monthly_reports
  where cell_id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1'
    and year = 2026 and month = 2;
  if perdidos is distinct from 1 then
    raise exception 'Bruno não gravou Perdidos no mês aberto';
  end if;
end $$;

reset role;

update public.monthly_reports
set fechado_em = now()
where cell_id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1'
  and year = 2026 and month = 2;

do $$
begin
  update public.monthly_reports
  set perdidos = 2
  where cell_id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1'
    and year = 2026 and month = 2;
  raise exception 'mês fechado aceitou perdidos';
exception
  when others then
    if sqlerrm ilike '%mês fechado aceitou%' then
      raise;
    end if;
    if sqlerrm not ilike '%mês já foi fechado%' then
      raise exception 'erro inesperado no mês fechado: %', sqlerrm;
    end if;
end $$;

-- Ana, discipuladora, grava a própria obreira. Bruno, líder, não apaga.
select set_config('request.jwt.claim.sub', '11111111-1111-4111-8111-111111111111', true);
select set_config(
  'request.jwt.claims',
  '{"sub":"11111111-1111-4111-8111-111111111111","role":"authenticated"}',
  true
);
set local role authenticated;

update public.profiles
set obreira_id = '22222222-2222-4222-8222-222222222222'
where id = '11111111-1111-4111-8111-111111111111'
  and role = 'discipulador';

do $$
declare
  obreira uuid;
begin
  select obreira_id into obreira
  from public.profiles
  where id = '11111111-1111-4111-8111-111111111111';
  if obreira is distinct from '22222222-2222-4222-8222-222222222222' then
    raise exception 'Ana não gravou a própria obreira';
  end if;
end $$;

reset role;
select set_config('request.jwt.claim.sub', '22222222-2222-4222-8222-222222222222', true);
select set_config(
  'request.jwt.claims',
  '{"sub":"22222222-2222-4222-8222-222222222222","role":"authenticated"}',
  true
);
set local role authenticated;

update public.profiles
set obreira_id = null
where id = '11111111-1111-4111-8111-111111111111';

do $$
declare
  obreira uuid;
begin
  select obreira_id into obreira
  from public.profiles
  where id = '11111111-1111-4111-8111-111111111111';
  if obreira is null then
    raise exception 'Bruno, líder, apagou a obreira da Ana';
  end if;
end $$;

reset role;

rollback;
