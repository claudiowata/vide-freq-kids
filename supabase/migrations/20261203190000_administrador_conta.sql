-- A primeira conta é um administrador, fora da hierarquia.
-- Ele consulta a rede inteira e gerencia contas. Não lança chamada,
-- não fecha o mês e não altera célula nem criança.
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

-- Leitura da rede inteira. Escrita de célula, chamada e relatório fica de fora.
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
  select exists (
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
  select exists (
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

-- A primeira conta, e o papel admin que chega no metadata, não são discipuladora.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_role text := coalesce(
    nullif(btrim(new.raw_app_meta_data->>'profile_role'), ''),
    nullif(btrim(new.raw_app_meta_data->>'role'), '')
  );
  v_old_role text;
  v_known boolean := coalesce(v_role in ('admin', 'pastor', 'discipulador', 'lider'), false);
  v_old_known boolean := false;
  v_supervisor uuid := nullif(new.raw_app_meta_data->>'supervisor_id', '')::uuid;
  v_admin boolean := lower(coalesce(new.raw_app_meta_data->>'is_admin', '')) in ('true', 't', '1');
  v_must boolean := lower(coalesce(new.raw_app_meta_data->>'must_change_password', 'true'))
    not in ('false', 'f', '0');
  v_name text := coalesce(
    nullif(btrim(new.raw_user_meta_data->>'full_name'), ''),
    nullif(split_part(coalesce(new.email, ''), '@', 1), ''),
    'Conta'
  );
  v_profile public.profiles%rowtype;
begin
  if tg_op = 'UPDATE' then
    v_old_role := coalesce(
      nullif(btrim(old.raw_app_meta_data->>'profile_role'), ''),
      nullif(btrim(old.raw_app_meta_data->>'role'), '')
    );
    v_old_known := coalesce(v_old_role in ('admin', 'pastor', 'discipulador', 'lider'), false);
    if v_old_known or not v_known then
      return new;
    end if;
    select * into v_profile from public.profiles where id = new.id;
    if found and not (
      v_profile.role = 'admin'
      and v_profile.supervisor_id is null
    ) then
      return new;
    end if;
  elsif not v_known then
    if public.needs_initial_setup() then
      v_role := 'admin';
      v_supervisor := null;
      v_admin := true;
    else
      return new;
    end if;
  end if;

  if v_role = 'admin' then
    v_supervisor := null;
    v_admin := true;
  end if;

  perform set_config('internal.managing_accounts', 'on', true);
  insert into public.profiles (
    id, full_name, email, role, supervisor_id, is_admin, must_change_password
  )
  values (
    new.id, v_name, coalesce(new.email, ''), v_role, v_supervisor, v_admin, v_must
  )
  on conflict (id) do update
  set full_name = excluded.full_name,
      email = excluded.email,
      role = excluded.role,
      supervisor_id = excluded.supervisor_id,
      is_admin = excluded.is_admin,
      must_change_password = excluded.must_change_password;
  return new;
end;
$$;

revoke all on function public.handle_new_user() from public, anon, authenticated;

drop trigger if exists on_auth_user_role_arrived on auth.users;
create trigger on_auth_user_role_arrived
  after update of raw_app_meta_data on auth.users
  for each row
  when (
    coalesce(
      nullif(btrim(old.raw_app_meta_data->>'profile_role'), ''),
      nullif(btrim(old.raw_app_meta_data->>'role'), '')
    ) is null
    or coalesce(
      nullif(btrim(old.raw_app_meta_data->>'profile_role'), ''),
      nullif(btrim(old.raw_app_meta_data->>'role'), '')
    ) not in ('admin', 'pastor', 'discipulador', 'lider')
  )
  execute function public.handle_new_user();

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
  'Marca o administrador da rede. O papel admin consulta tudo e gerencia contas; não lança chamada nem fecha o mês.';

alter table public.profiles enable row level security;
alter table public.profiles force row level security;
alter table public.cells enable row level security;
alter table public.cells force row level security;
alter table public.children enable row level security;
alter table public.children force row level security;
alter table public.attendance enable row level security;
alter table public.attendance force row level security;
alter table public.monthly_reports enable row level security;
alter table public.monthly_reports force row level security;
