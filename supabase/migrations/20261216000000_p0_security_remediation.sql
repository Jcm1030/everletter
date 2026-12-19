-- EVERLETTER — P0 Production Security Remediation
-- Additive migration addressing:
--   P0-H1: Atomic Garden consent withdrawal across supporter_profiles, support_submissions, & garden_entries
--   P0-H2: Revoke direct authenticated UPDATE on supporter_profiles avatar path/type + DB ownership safeguard
--   P0-H3: Shared PostgreSQL database-backed rate limiting table & atomic RPC

-- ============================================================================
-- 1. P0-H1: Ensure garden_entries stays strictly synchronized on withdrawal
-- ============================================================================

create or replace function public.sync_everletter_garden_entry()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  profile_blocks_public boolean := false;
begin
  if tg_op = 'DELETE' then
    delete from public.garden_entries where id = old.id;
    return old;
  end if;

  select exists (
    select 1
    from public.supporter_profiles sp
    where sp.submission_id = new.id
      and (
        sp.is_public = false
        or sp.consent_granted = false
        or sp.publication_status <> 'APPROVED'
      )
  )
  into profile_blocks_public;

  if new.status = 'CONFIRMED'
     and new.show_in_garden = true
     and not profile_blocks_public
     and new.garden_display_name is not null
     and char_length(btrim(new.garden_display_name)) between 2 and 50 then
    insert into public.garden_entries (id, display_name, verified_at)
    values (new.id, btrim(new.garden_display_name), coalesce(new.verified_at, now()))
    on conflict (id) do update
      set display_name = excluded.display_name,
          verified_at = excluded.verified_at;
  else
    delete from public.garden_entries where id = new.id;
  end if;

  return new;
end;
$$;

create or replace function public.sync_appreciation_garden_entry(target_profile_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  rec record;
  effective_name text;
  effective_avatar_type text;
begin
  select
    sp.id as profile_id,
    sp.submission_id as submission_id,
    sp.display_username,
    sp.participate_anonymously,
    sp.is_public,
    sp.consent_granted,
    sp.publication_status,
    sp.avatar_type,
    sp.avatar_preset,
    sp.avatar_symbol,
    sp.monogram_text,
    sp.avatar_image_path,
    sp.frame_style,
    ss.status as submission_status,
    ss.verified_at as submission_verified_at
  into rec
  from public.supporter_profiles sp
  join public.support_submissions ss on ss.id = sp.submission_id
  where sp.id = target_profile_id;

  if not found
     or rec.submission_status <> 'CONFIRMED'
     or rec.is_public <> true
     or rec.consent_granted <> true
     or rec.publication_status <> 'APPROVED' then
    delete from public.appreciation_garden_public where id = target_profile_id;

    if found and rec.submission_id is not null then
      delete from public.garden_entries where id = rec.submission_id;

      if rec.publication_status = 'WITHDRAWN' then
        update public.support_submissions
          set show_in_garden = false,
              updated_at = now()
          where id = rec.submission_id
            and show_in_garden = true;
      end if;
    end if;

    return;
  end if;

  if rec.participate_anonymously then
    effective_name := 'Anonymous Bloom';
    effective_avatar_type := 'anonymous';
  else
    effective_name := coalesce(nullif(btrim(rec.display_username), ''), 'Kind Supporter');
    effective_avatar_type := rec.avatar_type;
  end if;

  insert into public.appreciation_garden_public (
    id,
    display_name,
    is_anonymous,
    avatar_type,
    avatar_preset,
    avatar_symbol,
    monogram_text,
    has_uploaded_avatar,
    frame_style,
    verified_at
  )
  values (
    rec.profile_id,
    left(effective_name, 40),
    rec.participate_anonymously,
    effective_avatar_type,
    case when effective_avatar_type = 'illustrated' then rec.avatar_preset else null end,
    rec.avatar_symbol,
    case when effective_avatar_type = 'symbolic' and rec.avatar_symbol = 'monogram' then rec.monogram_text else null end,
    (effective_avatar_type = 'uploaded' and rec.avatar_image_path is not null and not rec.participate_anonymously),
    rec.frame_style,
    coalesce(rec.submission_verified_at, now())
  )
  on conflict (id) do update
    set display_name = excluded.display_name,
        is_anonymous = excluded.is_anonymous,
        avatar_type = excluded.avatar_type,
        avatar_preset = excluded.avatar_preset,
        avatar_symbol = excluded.avatar_symbol,
        monogram_text = excluded.monogram_text,
        has_uploaded_avatar = excluded.has_uploaded_avatar,
        frame_style = excluded.frame_style,
        verified_at = excluded.verified_at;
end;
$$;

-- Reconcile any previously withdrawn/non-public entries cleanly
delete from public.garden_entries ge
where not exists (
  select 1
  from public.support_submissions ss
  left join public.supporter_profiles sp on sp.submission_id = ss.id
  where ss.id = ge.id
    and ss.status = 'CONFIRMED'
    and coalesce(sp.is_public, ss.show_in_garden) = true
    and coalesce(sp.consent_granted, ss.show_in_garden) = true
    and coalesce(sp.publication_status, 'APPROVED') = 'APPROVED'
);

-- ============================================================================
-- 2. P0-H2: Protect supporter_profiles.avatar_image_path & avatar_type
-- ============================================================================

revoke update (avatar_image_path, avatar_type)
  on public.supporter_profiles
  from authenticated;

create or replace function public.protect_supporter_avatar_fields()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  jwt_role text;
  expected_user_prefix text;
  expected_profile_prefix text;
  expected_filename_prefix text;
begin
  jwt_role := coalesce(
    nullif(current_setting('request.jwt.claim.role', true), ''),
    auth.role()
  );

  -- Authenticated PostgREST callers cannot modify avatar_image_path or avatar_type directly
  if jwt_role = 'authenticated' then
    if new.avatar_image_path is distinct from old.avatar_image_path
       or new.avatar_type is distinct from old.avatar_type then
      raise exception 'Avatar paths and types can only be modified through validated server endpoints.';
    end if;
  end if;

  if new.avatar_image_path is not null then
    new.avatar_image_path := btrim(new.avatar_image_path);

    if new.avatar_image_path !~* '^([0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}|profile-[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12})/[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}-[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\.(jpg|png|webp)$' then
      raise exception 'Invalid supporter avatar storage path format.';
    end if;

    expected_filename_prefix := lower(new.id::text) || '-';
    expected_profile_prefix := 'profile-' || lower(new.id::text) || '/' || expected_filename_prefix;
    expected_user_prefix := case
      when new.user_id is not null then lower(new.user_id::text) || '/' || expected_filename_prefix
      else null
    end;

    if not (
      lower(new.avatar_image_path) like expected_profile_prefix || '%'
      or (expected_user_prefix is not null and lower(new.avatar_image_path) like expected_user_prefix || '%')
    ) then
      raise exception 'Supporter avatar storage path must belong to this profile.';
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists on_supporter_profile_protect_avatar on public.supporter_profiles;
create trigger on_supporter_profile_protect_avatar
  before insert or update on public.supporter_profiles
  for each row
  execute function public.protect_supporter_avatar_fields();

-- ============================================================================
-- 3. P0-H3: Database-backed distributed rate limiting
-- ============================================================================

create table if not exists public.security_rate_limits (
  bucket_key text primary key,
  request_count integer not null default 1 check (request_count >= 1),
  window_started_at timestamptz not null default now(),
  window_expires_at timestamptz not null,
  updated_at timestamptz not null default now()
);

create index if not exists security_rate_limits_expires_idx
  on public.security_rate_limits (window_expires_at);

alter table public.security_rate_limits enable row level security;

revoke all on public.security_rate_limits from anon;
revoke all on public.security_rate_limits from authenticated;

create or replace function public.consume_rate_limit(
  p_bucket_key text,
  p_limit integer,
  p_window_seconds integer
)
returns table (
  allowed boolean,
  remaining integer,
  retry_after_seconds integer,
  reset_at timestamptz
)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_now timestamptz := clock_timestamp();
  v_expires_at timestamptz;
  v_count integer;
  v_current_expires timestamptz;
  v_clean_key text;
  v_safe_limit integer;
  v_safe_window integer;
begin
  v_clean_key := left(btrim(coalesce(p_bucket_key, '')), 200);
  v_safe_limit := greatest(coalesce(p_limit, 1), 1);
  v_safe_window := greatest(coalesce(p_window_seconds, 60), 1);
  v_expires_at := v_now + make_interval(secs => v_safe_window);

  if v_clean_key = '' then
    raise exception 'Rate limit bucket key cannot be empty.';
  end if;

  insert into public.security_rate_limits as rl (
    bucket_key,
    request_count,
    window_started_at,
    window_expires_at,
    updated_at
  )
  values (
    v_clean_key,
    1,
    v_now,
    v_expires_at,
    v_now
  )
  on conflict (bucket_key) do update
    set request_count = case
          when rl.window_expires_at <= v_now then 1
          else rl.request_count + 1
        end,
        window_started_at = case
          when rl.window_expires_at <= v_now then v_now
          else rl.window_started_at
        end,
        window_expires_at = case
          when rl.window_expires_at <= v_now then v_expires_at
          else rl.window_expires_at
        end,
        updated_at = v_now
  returning rl.request_count, rl.window_expires_at
  into v_count, v_current_expires;

  -- Opportunistic bounded cleanup of stale windows
  delete from public.security_rate_limits
  where bucket_key in (
    select s.bucket_key
    from public.security_rate_limits s
    where s.window_expires_at < (v_now - interval '1 hour')
    limit 20
  );

  return query
  select
    (v_count <= v_safe_limit) as allowed,
    greatest(v_safe_limit - v_count, 0) as remaining,
    greatest(ceil(extract(epoch from (v_current_expires - v_now)))::integer, 1) as retry_after_seconds,
    v_current_expires as reset_at;
end;
$$;

revoke all on function public.consume_rate_limit(text, integer, integer) from public;
revoke all on function public.consume_rate_limit(text, integer, integer) from anon;
revoke all on function public.consume_rate_limit(text, integer, integer) from authenticated;
grant execute on function public.consume_rate_limit(text, integer, integer) to service_role;
