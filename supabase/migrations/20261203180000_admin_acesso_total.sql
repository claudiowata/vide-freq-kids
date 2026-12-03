-- O administrador é um papel fora da hierarquia: um só, sem superior,
-- e ninguém o aponta como superior, pastora ou obreira.
-- Ele gerencia contas e opera a rede inteira: chamada, fechamento,
-- células e crianças. O mês já fechado continua travado para ele.
-- RLS permanece ligado. Nenhuma migration anterior é reescrita.

alter table public.profiles drop constraint profiles_role_check;
alter table public.profiles add constraint profiles_role_check
  check (role in ('admin', 'pastor', 'discipulador', 'lider'));

drop index if exists public.profiles_one_admin_root;
create unique index profiles_one_admin_root
  on public.profiles ((true))
  where role = 'admin';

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
      and role = 'admin'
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

create or replace function internal.sync_pastor_link()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  parent_role text;
  parent_pastor uuid;
begin
  if new.role = 'admin' or new.role = 'pastor' then
    new.supervisor_id := null;
    new.pastor_id := null;
  elsif new.role = 'discipulador' then
    if new.supervisor_id is null then
      new.pastor_id := null;
    else
      select role, pastor_id into parent_role, parent_pastor
      from public.profiles
      where id = new.supervisor_id;
      if parent_role = 'pastor' then
        new.pastor_id := new.supervisor_id;
      elsif parent_role = 'discipulador' then
        new.pastor_id := parent_pastor;
      else
        new.pastor_id := null;
      end if;
    end if;
  elsif new.role = 'lider' then
    if new.supervisor_id is null then
      new.pastor_id := null;
    else
      select pastor_id into parent_pastor
      from public.profiles
      where id = new.supervisor_id;
      new.pastor_id := parent_pastor;
    end if;
  end if;
  return new;
end;
$$;

create or replace function internal.validate_profile_hierarchy()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  sup_role text;
  sup_pastor uuid;
begin
  if new.role = 'admin' then
    if new.supervisor_id is not null or new.pastor_id is not null then
      raise exception 'administrador não tem superior';
    end if;
  elsif new.role = 'pastor' then
    if new.supervisor_id is not null or new.pastor_id is not null then
      raise exception 'pastor não tem superior';
    end if;
  elsif new.role = 'discipulador' then
    if new.supervisor_id is null then
      if new.pastor_id is not null then
        raise exception 'discipulador sem superior não pode apontar para uma pastora';
      end if;
    else
      select role, pastor_id into sup_role, sup_pastor
      from public.profiles
      where id = new.supervisor_id;
      if sup_role = 'admin' then
        raise exception 'administrador não é superior de ninguém';
      elsif sup_role = 'pastor' then
        if new.pastor_id is distinct from new.supervisor_id then
          raise exception 'pastor_id do discipulador deve ser o próprio pastor';
        end if;
      elsif sup_role = 'discipulador' then
        if new.pastor_id is distinct from sup_pastor then
          raise exception 'pastor_id do discipulador deve acompanhar quem está acima, e pode ser nulo';
        end if;
      else
        raise exception 'discipulador só pode responder a um pastor ou a outro discipulador';
      end if;
    end if;
  elsif new.role = 'lider' then
    if new.supervisor_id is null then
      if new.pastor_id is not null then
        raise exception 'líder sem discipuladora não aponta para uma pastora';
      end if;
    else
      select role, pastor_id into sup_role, sup_pastor
      from public.profiles
      where id = new.supervisor_id;
      if sup_role = 'admin' then
        raise exception 'administrador não é superior de ninguém';
      end if;
      if sup_role is distinct from 'discipulador' then
        raise exception 'líder responde a um discipulador';
      end if;
      if new.pastor_id is distinct from sup_pastor then
        raise exception 'pastor_id do líder deve acompanhar o discipulador, e pode ser nulo';
      end if;
    end if;
  end if;

  if new.supervisor_id is not null
     and internal.subject_in_downward_tree(new.id, new.supervisor_id) then
    raise exception 'ciclo na hierarquia';
  end if;
  return new;
end;
$$;

create or replace function internal.admin_fora_da_hierarquia()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.role = 'admin' and (new.supervisor_id is not null or new.pastor_id is not null) then
    raise exception 'administrador não tem superior';
  end if;
  if new.role = 'admin' and exists (
    select 1
    from public.profiles p
    where p.id <> new.id
      and (p.supervisor_id = new.id or p.pastor_id = new.id or p.obreira_id = new.id)
  ) then
    raise exception 'administrador fica fora da hierarquia';
  end if;
  if new.supervisor_id is not null and exists (
    select 1 from public.profiles where id = new.supervisor_id and role = 'admin'
  ) then
    raise exception 'administrador não é superior de ninguém';
  end if;
  if new.pastor_id is not null and exists (
    select 1 from public.profiles where id = new.pastor_id and role = 'admin'
  ) then
    raise exception 'administrador não é pastora de ninguém';
  end if;
  if new.obreira_id is not null and exists (
    select 1 from public.profiles where id = new.obreira_id and role = 'admin'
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
    select 1 from public.profiles where id = new.pastor_id and role = 'admin'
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

create or replace function internal.assert_can_manage_cell(actor uuid, cell uuid)
returns void
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if actor is null then
    raise exception 'é preciso estar autenticado';
  end if;
  if not exists (
    select 1
    from public.profiles
    where id = actor
      and active
      and (role in ('pastor', 'discipulador') or internal.is_network_admin(actor))
  ) then
    raise exception 'só a discipuladora ou quem está acima pode multiplicar ou remanejar';
  end if;
  if not internal.can_edit_cell_id(actor, cell) then
    raise exception 'célula fora da sua árvore';
  end if;
end;
$$;

revoke all on function internal.assert_can_manage_cell(uuid, uuid) from public, anon, authenticated;

create or replace function public.fechar_status_do_mes(p_ano integer, p_mes integer)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  actor uuid := auth.uid();
  fim date;
  cid uuid;
begin
  if actor is null then
    raise exception 'é preciso estar autenticado';
  end if;
  if not exists (
    select 1 from public.profiles
    where id = actor
      and active
      and (role in ('pastor', 'discipulador') or internal.is_network_admin(actor))
  ) then
    raise exception 'só a discipuladora ou quem está acima fecha o status do mês';
  end if;
  if p_mes < 1 or p_mes > 12 then
    raise exception 'mês inválido';
  end if;

  fim := internal.fim_do_mes(make_date(p_ano, p_mes, 1));
  for cid in
    select ch.id
    from public.children ch
    where internal.can_edit_cell_id(actor, ch.cell_id)
  loop
    perform internal.aplicar_status_ate(cid, fim);
    perform internal.atualizar_sequencias(cid);
  end loop;
end;
$$;

revoke all on function public.fechar_status_do_mes(integer, integer) from public, anon;
grant execute on function public.fechar_status_do_mes(integer, integer) to authenticated;

create or replace function public.criar_conta_lideranca(
  p_id uuid,
  p_nome text,
  p_email text,
  p_papel text,
  p_supervisor uuid
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not internal.is_network_admin(auth.uid()) then
    raise exception 'só o administrador cria contas';
  end if;
  if p_papel not in ('pastor', 'discipulador', 'lider') then
    raise exception 'papel inválido';
  end if;
  if p_nome is null or length(btrim(p_nome)) < 3 then
    raise exception 'informe o nome';
  end if;
  insert into auth.users (
    instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
    confirmation_token, recovery_token, email_change_token_new, email_change
  ) values (
    '00000000-0000-0000-0000-000000000000',
    p_id,
    'authenticated',
    'authenticated',
    lower(btrim(p_email)),
    extensions.crypt('Senha-Provisoria-123', extensions.gen_salt('bf')),
    now(),
    jsonb_build_object(
      'provider', 'email',
      'providers', jsonb_build_array('email'),
      'profile_role', p_papel,
      'role', p_papel,
      'supervisor_id', p_supervisor,
      'is_admin', false,
      'must_change_password', true
    ),
    jsonb_build_object('full_name', btrim(p_nome)),
    now(), now(), '', '', '', ''
  );
end;
$$;

create or replace function public.atualizar_conta(
  p_id uuid,
  p_nome text,
  p_ativo boolean,
  p_papel text,
  p_supervisor uuid
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not internal.is_network_admin(auth.uid()) then
    raise exception 'só o administrador altera contas';
  end if;
  if p_papel = 'admin' or exists (
    select 1 from public.profiles where id = p_id and role = 'admin'
  ) then
    raise exception 'o administrador não é alterado por aqui';
  end if;
  if p_papel not in ('pastor', 'discipulador', 'lider') then
    raise exception 'papel inválido';
  end if;
  perform set_config('internal.managing_accounts', 'on', true);
  update public.profiles
  set full_name = btrim(p_nome),
      active = p_ativo,
      role = p_papel,
      supervisor_id = p_supervisor
  where id = p_id;
  if not found then
    raise exception 'conta não encontrada';
  end if;
end;
$$;

revoke all on function public.criar_conta_lideranca(uuid, text, text, text, uuid) from public, anon;
revoke all on function public.atualizar_conta(uuid, text, boolean, text, uuid) from public, anon;
grant execute on function public.criar_conta_lideranca(uuid, text, text, text, uuid) to authenticated;
grant execute on function public.atualizar_conta(uuid, text, boolean, text, uuid) to authenticated;

comment on column public.profiles.is_admin is
  'Marca o administrador da rede. O papel admin fica fora da hierarquia, gerencia contas e opera a rede inteira.';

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
