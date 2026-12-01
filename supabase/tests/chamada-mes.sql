-- Mês fechado trava a chamada da célula e deixa o culto editável.
\set ON_ERROR_STOP on

begin;

insert into public.children (id, cell_id, full_name)
values (
  'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbb9',
  'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1',
  'Novo Visitante'
);

do $$
declare
  reuniao uuid;
  culto uuid;
begin
  insert into public.meetings (cell_id, held_on, kind)
  values ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1', date '2026-10-06', 'celula')
  returning id into reuniao;
  insert into public.attendance (meeting_id, child_id, present)
  values (reuniao, 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbb9', true);

  perform internal.aplicar_status_ate('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbb9', date '2026-10-31');

  begin
    update public.attendance
    set present = false
    where meeting_id = reuniao;
    raise exception 'a chamada fechada foi alterada';
  exception
    when others then
      if sqlerrm ilike '%chamada fechada foi alterada%' then
        raise;
      end if;
      if sqlerrm not ilike '%mês já foi fechado%' then
        raise exception 'erro inesperado ao travar a chamada: %', sqlerrm;
      end if;
  end;

  insert into public.meetings (cell_id, held_on, kind)
  values ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1', date '2026-10-06', 'culto')
  returning id into culto;
  insert into public.attendance (meeting_id, child_id, present)
  values (culto, 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbb9', true);
end $$;

rollback;
