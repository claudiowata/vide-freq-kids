-- Lacunas da planilha de acompanhamento.
-- Perdidos e a faixa da mista ficam no relatório do mês e herdam o
-- gatilho que trava a linha depois de fechado_em.
-- A obreira é opcional na discipuladora, entre a pastora e ela.
-- RLS permanece ligado. Nenhuma migration anterior é reescrita.

alter table public.monthly_reports
  add column perdidos integer,
  add column children_members integer,
  add column youth_members integer,
  add constraint monthly_reports_perdidos_check
    check (perdidos is null or perdidos >= 0),
  add constraint monthly_reports_children_members_check
    check (children_members is null or children_members >= 0),
  add constraint monthly_reports_youth_members_check
    check (youth_members is null or youth_members >= 0),
  add constraint monthly_reports_faixa_soma_check
    check (
      children_members is null
      or youth_members is null
      or children_members + youth_members = members_count
    );

comment on column public.monthly_reports.perdidos is
  'Pessoas perdidas no mês. Vazio quando não informado.';
comment on column public.monthly_reports.children_members is
  'Membros crianças na célula mista. Com youth_members, a soma é Qtd.Mem.';
comment on column public.monthly_reports.youth_members is
  'Membros juvenis na célula mista. Com children_members, a soma é Qtd.Mem.';

alter table public.profiles
  add column obreira_id uuid references public.profiles (id) on delete set null;

comment on column public.profiles.obreira_id is
  'Obreira opcional da faixa, entre a pastora e esta discipuladora. Não é um papel novo.';

create index profiles_obreira_id_idx on public.profiles (obreira_id);

alter table public.monthly_reports enable row level security;
alter table public.monthly_reports force row level security;
alter table public.profiles enable row level security;
alter table public.profiles force row level security;
