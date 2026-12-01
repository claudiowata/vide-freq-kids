-- Depois que o relatório do mês recebe fechado_em, a linha não muda.
-- RLS permanece ligado. A migration da chamada já trava a presença da célula.

alter table public.monthly_reports
  add column fechado_em timestamptz;

comment on column public.monthly_reports.fechado_em is
  'Momento em que o mês foi fechado. A linha deixa de ser editada.';

create or replace function internal.relatorio_mes_aberto()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if old.fechado_em is not null then
    raise exception 'o mês já foi fechado e o relatório não muda';
  end if;
  if tg_op = 'DELETE' then
    return old;
  end if;
  return new;
end;
$$;

drop trigger if exists monthly_reports_closed on public.monthly_reports;
create trigger monthly_reports_closed
  before update or delete on public.monthly_reports
  for each row execute function internal.relatorio_mes_aberto();

revoke all on function internal.relatorio_mes_aberto() from public, anon, authenticated;

alter table public.monthly_reports enable row level security;
alter table public.monthly_reports force row level security;
