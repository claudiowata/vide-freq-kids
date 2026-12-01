-- Relatório com fechado_em não volta a ser editado.
\set ON_ERROR_STOP on

begin;

insert into public.monthly_reports (cell_id, year, month, members_count)
values ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1', 2026, 1, 1);

update public.monthly_reports
set notes = 'ainda aberto'
where cell_id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1'
  and year = 2026
  and month = 1;

update public.monthly_reports
set fechado_em = now()
where cell_id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1'
  and year = 2026
  and month = 1;

do $$
begin
  update public.monthly_reports
  set notes = 'não pode'
  where cell_id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1'
    and year = 2026
    and month = 1;
  raise exception 'o relatório fechado foi alterado';
exception
  when others then
    if sqlerrm ilike '%relatório fechado foi alterado%' then
      raise;
    end if;
    if sqlerrm not ilike '%mês já foi fechado%' then
      raise exception 'erro inesperado no relatório: %', sqlerrm;
    end if;
end $$;

rollback;
