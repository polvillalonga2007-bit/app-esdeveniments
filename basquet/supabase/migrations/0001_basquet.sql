-- Banqueta: app personal per planificar un equip de bàsquet.
-- Taules amb prefix bq_ (comparteixen base de dades amb Quedem però són independents).
-- RLS activat sense polítiques: el navegador només hi entra a través de les funcions bq_*,
-- que comproven el token de sessió de l'entrenador. Dades de jugadores (menors): privades.

create extension if not exists pgcrypto with schema extensions;

create table public.bq_coaches (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 80),
  email text not null unique check (email = lower(email) and email like '%_@_%'),
  password_hash text not null,
  created_at timestamptz not null default now()
);

create table public.bq_sessions (
  token uuid primary key default gen_random_uuid(),
  coach_id uuid not null references public.bq_coaches(id) on delete cascade,
  created_at timestamptz not null default now()
);
create index on public.bq_sessions(coach_id);

-- Tots els elements de l'entrenador: jugadores, informes, partits, entrenaments, exercicis i jugades propis.
create table public.bq_items (
  id uuid primary key default gen_random_uuid(),
  coach_id uuid not null references public.bq_coaches(id) on delete cascade,
  kind text not null check (kind in ('player', 'report', 'match', 'training', 'drill', 'play')),
  data jsonb not null default '{}'::jsonb check (pg_column_size(data) < 200000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on public.bq_items(coach_id, kind);

alter table public.bq_coaches enable row level security;
alter table public.bq_sessions enable row level security;
alter table public.bq_items enable row level security;

create or replace function public._bq_auth(p_token uuid)
returns uuid language plpgsql stable security definer set search_path = public as $$
declare v uuid;
begin
  select coach_id into v from bq_sessions where token = p_token;
  if v is null then raise exception 'SESSIO_INVALIDA'; end if;
  return v;
end $$;

create or replace function public.bq_register(p_name text, p_email text, p_password text)
returns jsonb language plpgsql volatile security definer set search_path = public, extensions as $$
declare v_id uuid; v_token uuid; v_email text := lower(trim(p_email));
begin
  if char_length(coalesce(p_password, '')) < 8 then raise exception 'CONTRASENYA_CURTA'; end if;
  if exists (select 1 from bq_coaches where email = v_email) then raise exception 'EMAIL_JA_EXISTEIX'; end if;
  insert into bq_coaches (name, email, password_hash)
    values (trim(p_name), v_email, crypt(p_password, gen_salt('bf')))
    returning id into v_id;
  insert into bq_sessions (coach_id) values (v_id) returning token into v_token;
  return jsonb_build_object('token', v_token);
end $$;

create or replace function public.bq_login(p_email text, p_password text)
returns jsonb language plpgsql volatile security definer set search_path = public, extensions as $$
declare c bq_coaches; v_token uuid;
begin
  select * into c from bq_coaches where email = lower(trim(p_email));
  if c.id is null or c.password_hash <> crypt(p_password, c.password_hash) then
    raise exception 'LOGIN_INCORRECTE';
  end if;
  insert into bq_sessions (coach_id) values (c.id) returning token into v_token;
  return jsonb_build_object('token', v_token);
end $$;

create or replace function public.bq_logout(p_token uuid)
returns void language sql volatile security definer set search_path = public as $$
  delete from bq_sessions where token = p_token;
$$;

-- Tot el contingut de l'entrenador d'un sol cop (és poca cosa: un equip).
create or replace function public.bq_all(p_token uuid)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare v_id uuid := _bq_auth(p_token);
begin
  return jsonb_build_object(
    'coach', (select jsonb_build_object('name', name, 'email', email) from bq_coaches where id = v_id),
    'items', coalesce((select jsonb_agg(jsonb_build_object('id', id, 'kind', kind, 'data', data,
        'created_at', created_at, 'updated_at', updated_at) order by created_at)
      from bq_items where coach_id = v_id), '[]'::jsonb));
end $$;

create or replace function public.bq_save(p_token uuid, p_kind text, p_id uuid, p_data jsonb)
returns jsonb language plpgsql volatile security definer set search_path = public as $$
declare v_id uuid := _bq_auth(p_token); r bq_items;
begin
  if p_id is null then
    insert into bq_items (coach_id, kind, data) values (v_id, p_kind, coalesce(p_data, '{}'::jsonb)) returning * into r;
  else
    update bq_items set data = coalesce(p_data, '{}'::jsonb), updated_at = now()
      where id = p_id and coach_id = v_id returning * into r;
    if r.id is null then raise exception 'NO_TROBAT'; end if;
  end if;
  return jsonb_build_object('id', r.id, 'kind', r.kind, 'data', r.data, 'created_at', r.created_at, 'updated_at', r.updated_at);
end $$;

create or replace function public.bq_delete(p_token uuid, p_id uuid)
returns void language plpgsql volatile security definer set search_path = public as $$
declare v_id uuid := _bq_auth(p_token);
begin
  delete from bq_items where id = p_id and coach_id = v_id;
end $$;

revoke all on function public._bq_auth(uuid) from public, anon, authenticated;
grant execute on function public.bq_register(text, text, text) to anon, authenticated;
grant execute on function public.bq_login(text, text) to anon, authenticated;
grant execute on function public.bq_logout(uuid) to anon, authenticated;
grant execute on function public.bq_all(uuid) to anon, authenticated;
grant execute on function public.bq_save(uuid, text, uuid, jsonb) to anon, authenticated;
grant execute on function public.bq_delete(uuid, uuid) to anon, authenticated;
