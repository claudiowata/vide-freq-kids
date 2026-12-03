-- O admin createUser do GoTrue grava auth.users só com {provider, providers}
-- e aplica o app_metadata num UPDATE seguinte. O INSERT não pode
-- inventar o papel 'lider': isso aborta a primeira conta com
-- "líder precisa de um discipulador".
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
  v_known boolean := v_role in ('pastor', 'discipulador', 'lider');
  v_supervisor uuid := nullif(new.raw_app_meta_data->>'supervisor_id', '')::uuid;
  v_admin boolean := lower(coalesce(new.raw_app_meta_data->>'is_admin', '')) in ('true', 't', '1');
  v_must boolean := lower(coalesce(new.raw_app_meta_data->>'must_change_password', 'true'))
    not in ('false', 'f', '0');
  v_name text := coalesce(
    nullif(btrim(new.raw_user_meta_data->>'full_name'), ''),
    nullif(split_part(coalesce(new.email, ''), '@', 1), ''),
    'Conta'
  );
begin
  if tg_op = 'INSERT' and not v_known then
    if public.needs_initial_setup() then
      -- Primeira conta: nasce discipuladora raiz. O UPDATE seguinte
      -- regrava a mesma linha (mesmo id, mesmo admin raiz) e não
      -- esbarra em profiles_one_admin_root.
      v_role := 'discipulador';
      v_supervisor := null;
      v_admin := true;
    else
      return new;
    end if;
  elsif not v_known then
    if v_role is null then
      raise exception 'papel da conta ausente no cadastro';
    end if;
    raise exception 'papel da conta inválido';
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
  'Cria ou atualiza o perfil quando o app_metadata chega. Sem papel no INSERT, a rede vazia ganha a discipuladora raiz; com gente já cadastrada, espera o UPDATE.';

revoke all on function public.handle_new_user() from public, anon, authenticated;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert or update of raw_app_meta_data on auth.users
  for each row execute function public.handle_new_user();
