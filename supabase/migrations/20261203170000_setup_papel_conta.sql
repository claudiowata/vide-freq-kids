-- O admin createUser do GoTrue grava auth.users só com {provider, providers}
-- e aplica o app_metadata num UPDATE seguinte. O INSERT não pode
-- inventar o papel 'lider': isso aborta a primeira conta com
-- "líder precisa de um discipulador".
-- Esse UPDATE só sincroniza o perfil na primeira vez em que o papel
-- aparece. Mudanças posteriores do metadata (provedor, convite,
-- updateUserById) não reescrevem nome, papel, superior nem senha.
-- RLS permanece ligado. Nenhuma migration anterior é reescrita.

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
    -- OLD só existe no UPDATE. Conta que já tinha papel não é regravada.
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
      -- Primeira conta: nasce administrador, fora da hierarquia.
      -- O UPDATE seguinte, ainda sem papel no OLD, regrava esta linha.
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
    id,
    full_name,
    email,
    role,
    supervisor_id,
    is_admin,
    must_change_password
  )
  values (
    new.id,
    v_name,
    coalesce(new.email, ''),
    v_role,
    v_supervisor,
    v_admin,
    v_must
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

comment on function public.handle_new_user() is
  'Cria o perfil no INSERT com papel, ou na primeira vez em que o papel chega num UPDATE. Sem papel no INSERT, a rede vazia ganha o administrador. Updates posteriores do metadata não alteram o perfil.';

revoke all on function public.handle_new_user() from public, anon, authenticated;

-- Dois gatilhos: o WHEN de um gatilho que também faz INSERT não pode
-- ler TG_OP nem OLD. A função continua recusando regravar o perfil.
drop trigger if exists on_auth_user_created on auth.users;
drop trigger if exists on_auth_user_role_arrived on auth.users;

create trigger on_auth_user_created
  after insert on auth.users
  for each row
  execute function public.handle_new_user();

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
