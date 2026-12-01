-- A chamada de célula não muda depois que o mês daquela criança foi avaliado.
-- Culto continua editável: ele não entra no status nem no M/V.
-- RLS permanece ligado.

create or replace function internal.chamada_mes_aberto()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  dia date;
  tipo text;
  ate date;
  alvo uuid;
  reuniao uuid;
begin
  if tg_op = 'DELETE' then
    alvo := old.child_id;
    reuniao := old.meeting_id;
  else
    alvo := new.child_id;
    reuniao := new.meeting_id;
  end if;

  select m.held_on, m.kind into dia, tipo
  from public.meetings m
  where m.id = reuniao;

  if tipo is distinct from 'celula' then
    if tg_op = 'DELETE' then
      return old;
    end if;
    return new;
  end if;

  select c.status_avaliado_ate into ate
  from public.children c
  where c.id = alvo;

  if ate is not null and dia <= ate then
    raise exception 'o mês já foi fechado e a chamada da célula não muda';
  end if;

  if tg_op = 'DELETE' then
    return old;
  end if;
  return new;
end;
$$;

drop trigger if exists attendance_month_open on public.attendance;
create trigger attendance_month_open
  before insert or update or delete on public.attendance
  for each row execute function internal.chamada_mes_aberto();

revoke all on function internal.chamada_mes_aberto() from public, anon, authenticated;

alter table public.attendance enable row level security;
alter table public.attendance force row level security;
alter table public.children enable row level security;
alter table public.children force row level security;
alter table public.meetings enable row level security;
alter table public.meetings force row level security;
