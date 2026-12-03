-- O administrador gerencia a rede inteira e fica fora da hierarquia:
-- sem superior, e ninguém o aponta como superior, pastora ou obreira.
-- O mês fechado e a chamada travada continuam valendo para ele.
-- RLS permanece ligado. Nenhuma migration anterior é reescrita.

create or replace function internal.is_network_admin(person uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles
    where id = person
      and active
      and is_admin
      and role = 'discipulador'
      and supervisor_id is null
  );
$$;

revoke all on function internal.is_network_admin(uuid) from public, anon, authenticated;

create or replace function internal.can_see_profile(viewer uuid, subject uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select internal.is_network_admin(viewer)
    or internal.subject_in_downward_tree(viewer, subject)
    or internal.is_ancestor(subject, viewer);
$$;

create or replace function internal.actor_can_manage_person(viewer uuid, subject uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select internal.is_network_admin(viewer)
    or exists (
      select 1
      from public.profiles me
      where me.id = viewer
        and me.active
        and me.role in ('pastor', 'discipulador')
        and internal.is_ancestor(viewer, subject)
    );
$$;

create or replace function internal.can_see_cell(
  viewer uuid,
  leader uuid,
  discipulador uuid,
  pastor uuid
)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select internal.is_network_admin(viewer)
    or internal.subject_in_downward_tree(viewer, leader)
    or internal.subject_in_downward_tree(viewer, discipulador)
    or (pastor is not null and pastor = viewer);
$$;

create or replace function internal.can_write_cell_row(
  viewer uuid,
  leader uuid,
  discipulador uuid,
  pastor uuid
)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select (
      internal.is_network_admin(viewer)
      or exists (
        select 1
        from public.profiles me
        where me.id = viewer
          and me.active
          and me.role in ('pastor', 'discipulador')
          and (
            discipulador = viewer
            or internal.is_ancestor(viewer, discipulador)
            or (pastor is not null and pastor = viewer)
          )
      )
    )
    and exists (
      select 1
      from public.profiles l
      where l.id = leader
        and l.role = 'lider'
        and l.supervisor_id = discipulador
    );
$$;

create or replace function internal.can_take_attendance(viewer uuid, cell uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select internal.is_network_admin(viewer)
    or exists (
      select 1
      from public.cells c
      where c.id = cell
        and (
          c.leader_id = viewer
          or c.discipulador_id = viewer
          or internal.is_ancestor(viewer, c.discipulador_id)
          or (c.pastor_id is not null and c.pastor_id = viewer)
        )
    );
$$;

create or replace function internal.admin_fora_da_hierarquia()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.is_admin and (new.supervisor_id is not null or new.pastor_id is not null) then
    raise exception 'administrador não tem superior';
  end if;
  if new.is_admin and exists (
    select 1
    from public.profiles p
    where p.id <> new.id
      and (
        p.supervisor_id = new.id
        or p.pastor_id = new.id
        or p.obreira_id = new.id
      )
  ) then
    raise exception 'administrador fica fora da hierarquia';
  end if;
  if new.supervisor_id is not null and exists (
    select 1 from public.profiles where id = new.supervisor_id and is_admin
  ) then
    raise exception 'administrador não é superior de ninguém';
  end if;
  if new.pastor_id is not null and exists (
    select 1 from public.profiles where id = new.pastor_id and is_admin
  ) then
    raise exception 'administrador não é pastora de ninguém';
  end if;
  if new.obreira_id is not null and exists (
    select 1 from public.profiles where id = new.obreira_id and is_admin
  ) then
    raise exception 'administrador não é obreira de ninguém';
  end if;
  return new;
end;
$$;

revoke all on function internal.admin_fora_da_hierarquia() from public, anon, authenticated;

drop trigger if exists profiles_admin_fora_da_hierarquia on public.profiles;
create trigger profiles_admin_fora_da_hierarquia
  before insert or update on public.profiles
  for each row execute function internal.admin_fora_da_hierarquia();

create or replace function internal.celula_sem_admin_pastor()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.pastor_id is not null and exists (
    select 1 from public.profiles where id = new.pastor_id and is_admin
  ) then
    raise exception 'administrador não é pastora de ninguém';
  end if;
  return new;
end;
$$;

revoke all on function internal.celula_sem_admin_pastor() from public, anon, authenticated;

drop trigger if exists cells_admin_fora_da_hierarquia on public.cells;
create trigger cells_admin_fora_da_hierarquia
  before insert or update on public.cells
  for each row execute function internal.celula_sem_admin_pastor();

comment on column public.profiles.is_admin is
  'Administrador da rede: acesso total, sem superior e sem ser superior, pastora ou obreira de ninguém.';

alter table public.profiles enable row level security;
alter table public.profiles force row level security;
alter table public.cells enable row level security;
alter table public.cells force row level security;
alter table public.children enable row level security;
alter table public.children force row level security;
alter table public.meetings enable row level security;
alter table public.meetings force row level security;
alter table public.attendance enable row level security;
alter table public.attendance force row level security;
alter table public.monthly_reports enable row level security;
alter table public.monthly_reports force row level security;
