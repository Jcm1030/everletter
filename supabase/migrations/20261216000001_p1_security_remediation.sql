-- EVERLETTER — P1 Production Security Remediation
-- Additive migration addressing:
--   P1-M2: Strict storage path ownership trigger on public.letter_media_objects
--   P1-M3: Hide scheduled_at & pre-delivery state in get_shared_letter_by_token,
--          revoke worker-only telemetry columns from authenticated PostgREST writes,
--          enforce atomic delivery_status state transitions, and add append-only
--          letter_delivery_audit_logs.

-- ============================================================================
-- 1. P1-M2: Protect letter_media_objects.storage_path & immutable metadata
-- ============================================================================

create or replace function public.protect_letter_media_object_path()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_jwt_role text;
  v_expected_prefix text;
  v_expected_suffix text;
begin
  v_jwt_role := coalesce(
    nullif(current_setting('request.jwt.claim.role', true), ''),
    auth.role()
  );

  if tg_op = 'UPDATE' and v_jwt_role = 'authenticated' then
    if new.id is distinct from old.id
       or new.user_id is distinct from old.user_id
       or new.storage_path is distinct from old.storage_path
       or new.media_kind is distinct from old.media_kind
       or new.mime_type is distinct from old.mime_type
       or new.byte_size is distinct from old.byte_size
       or new.sha256_hash is distinct from old.sha256_hash then
      raise exception 'Immutable media object metadata cannot be modified directly.';
    end if;
  end if;

  if new.storage_path is null then
    raise exception 'Media storage path is required.';
  end if;

  new.storage_path := btrim(new.storage_path);

  if new.storage_path like '%..%'
     or new.storage_path like '%\%'
     or new.storage_path like '/%' then
    raise exception 'Invalid media storage path.';
  end if;

  if new.storage_path !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}/[a-z0-9_-]{1,80}/[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\.(jpg|png|webp|mp4|webm|ogg|m4a|mp3|wav)$' then
    raise exception 'Invalid letter media storage path format.';
  end if;

  v_expected_prefix := lower(new.user_id::text) || '/';
  v_expected_suffix := '/' || lower(new.id::text) || '.';

  if left(lower(new.storage_path), char_length(v_expected_prefix)) <> v_expected_prefix
     or position(v_expected_suffix in lower(new.storage_path)) = 0 then
    raise exception 'Letter media storage path must belong to its owner and media ID.';
  end if;

  return new;
end;
$$;

drop trigger if exists on_letter_media_object_protect_path on public.letter_media_objects;
create trigger on_letter_media_object_protect_path
  before insert or update on public.letter_media_objects
  for each row
  execute function public.protect_letter_media_object_path();

-- ============================================================================
-- 2. P1-M3: Hide scheduled_at & pre-delivery metadata in get_shared_letter_by_token
-- ============================================================================

drop function if exists public.get_shared_letter_by_token(text);

create or replace function public.get_shared_letter_by_token(
  p_share_token text
)
returns table (
  id uuid,
  share_token text,
  status text,
  delivery_status text,
  occasion text,
  sender_display_name text,
  recipient_salutation text,
  closing_line text,
  body text,
  paper_tone text,
  theme_config jsonb,
  interactive_elements jsonb,
  photos jsonb,
  media_items jsonb,
  allow_media_downloads boolean,
  music_provider text,
  music_url text,
  track_interactions boolean,
  notify_on_open boolean,
  scheduled_at timestamptz,
  expires_at timestamptz,
  has_password boolean
)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_clean_token text;
begin
  v_clean_token := trim(coalesce(p_share_token, ''));
  if char_length(v_clean_token) not between 3 and 80 then
    return;
  end if;

  -- Never expose draft, cancelled, scheduled, processing, failed, or future-dated
  -- letters (nor their scheduled_at timestamp) to anonymous callers.
  return query
  select
    l.id,
    l.share_token,
    l.status,
    l.delivery_status,
    case
      when l.password_hash is null
       and (l.expires_at is null or l.expires_at > now())
      then l.occasion
      else null
    end as occasion,
    case
      when l.password_hash is null
       and (l.expires_at is null or l.expires_at > now())
      then l.sender_display_name
      else null
    end as sender_display_name,
    case
      when l.password_hash is null
       and (l.expires_at is null or l.expires_at > now())
      then l.recipient_salutation
      else null
    end as recipient_salutation,
    case
      when l.password_hash is null
       and (l.expires_at is null or l.expires_at > now())
      then l.closing_line
      else null
    end as closing_line,
    case
      when l.password_hash is null
       and (l.expires_at is null or l.expires_at > now())
      then l.body
      else null
    end as body,
    case
      when l.password_hash is null
       and (l.expires_at is null or l.expires_at > now())
      then l.paper_tone
      else null
    end as paper_tone,
    case
      when l.password_hash is null
       and (l.expires_at is null or l.expires_at > now())
      then l.theme_config
      else '{}'::jsonb
    end as theme_config,
    case
      when l.password_hash is null
       and (l.expires_at is null or l.expires_at > now())
      then l.interactive_elements
      else '[]'::jsonb
    end as interactive_elements,
    case
      when l.password_hash is null
       and (l.expires_at is null or l.expires_at > now())
      then l.photos
      else '[]'::jsonb
    end as photos,
    case
      when l.password_hash is null
       and (l.expires_at is null or l.expires_at > now())
      then l.media_items
      else '[]'::jsonb
    end as media_items,
    case
      when l.password_hash is null
       and (l.expires_at is null or l.expires_at > now())
      then l.allow_media_downloads
      else false
    end as allow_media_downloads,
    case
      when l.password_hash is null
       and (l.expires_at is null or l.expires_at > now())
      then l.music_provider
      else null
    end as music_provider,
    case
      when l.password_hash is null
       and (l.expires_at is null or l.expires_at > now())
      then l.music_url
      else null
    end as music_url,
    case
      when l.password_hash is null
       and (l.expires_at is null or l.expires_at > now())
      then l.track_interactions
      else false
    end as track_interactions,
    case
      when l.password_hash is null
       and (l.expires_at is null or l.expires_at > now())
      then l.notify_on_open
      else false
    end as notify_on_open,
    null::timestamptz as scheduled_at,
    l.expires_at,
    case
      when l.expires_at is null or l.expires_at > now()
      then (l.password_hash is not null)
      else false
    end as has_password
  from public.letters l
  where l.share_token = v_clean_token
    and l.status = 'sent'
    and l.delivery_status = 'delivered'
    and (l.scheduled_at is null or l.scheduled_at <= now())
  limit 1;
end;
$$;

revoke all on function public.get_shared_letter_by_token(text) from public;
grant execute on function public.get_shared_letter_by_token(text) to anon, authenticated;

-- ============================================================================
-- 3. P1-M3: Revoke worker-only delivery telemetry columns from authenticated
-- ============================================================================

revoke insert (
  delivery_attempts,
  processing_started_at,
  delivered_at,
  failed_at,
  next_retry_at,
  last_delivery_error,
  opened_at
) on public.letters from authenticated;

revoke update (
  delivery_attempts,
  processing_started_at,
  delivered_at,
  failed_at,
  next_retry_at,
  last_delivery_error,
  opened_at
) on public.letters from authenticated;

-- ============================================================================
-- 4. P1-M3: Atomic delivery_status transition integrity (for all roles)
-- ============================================================================

create or replace function public.enforce_letter_delivery_integrity()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_role text := coalesce(current_setting('role', true), '');
  v_jwt_role text := coalesce(
    nullif(current_setting('request.jwt.claim.role', true), ''),
    auth.role()
  );
  v_is_server_context boolean := (
    v_role = 'service_role'
    or v_jwt_role = 'service_role'
    or auth.uid() is null
  );
begin
  if tg_op = 'INSERT' then
    if new.delivery_status not in ('draft', 'scheduled', 'delivered') then
      raise exception 'Invalid initial delivery status %.', new.delivery_status;
    end if;

    if new.delivery_status = 'delivered'
       and new.scheduled_at is not null
       and new.scheduled_at > now() then
      raise exception 'Scheduled letters cannot be marked delivered before delivery time.';
    end if;

    if not v_is_server_context then
      new.delivery_attempts = 0;
      new.delivery_cycle = 1;
      new.processing_started_at = null;
      new.failed_at = null;
      new.next_retry_at = null;
      new.last_delivery_error = null;
      new.opened_at = null;
      new.cancelled_at = null;
      if new.delivery_status = 'delivered' then
        new.delivered_at = coalesce(new.delivered_at, now());
      else
        new.delivered_at = null;
      end if;
    end if;

    return new;
  end if;

  -- Enforce valid state transitions regardless of caller role
  if old.delivery_status = 'delivered' then
    if new.delivery_status is distinct from 'delivered'
       or new.scheduled_at is distinct from old.scheduled_at then
      raise exception 'Delivered letters cannot be moved out of delivered state or rescheduled.';
    end if;
  elsif old.delivery_status = 'draft' then
    if new.delivery_status not in ('draft', 'scheduled', 'delivered', 'cancelled') then
      raise exception 'Invalid delivery status transition from draft to %.', new.delivery_status;
    end if;
  elsif old.delivery_status = 'scheduled' then
    if new.delivery_status not in ('scheduled', 'draft', 'cancelled', 'processing', 'delivered') then
      raise exception 'Invalid delivery status transition from scheduled to %.', new.delivery_status;
    end if;
    if new.delivery_status = 'processing'
       and (new.scheduled_at is null or new.scheduled_at > now()) then
      raise exception 'Scheduled letters cannot enter processing before delivery time.';
    end if;
  elsif old.delivery_status = 'processing' then
    if new.delivery_status not in ('processing', 'delivered', 'failed') then
      raise exception 'Invalid delivery status transition from processing to %.', new.delivery_status;
    end if;
  elsif old.delivery_status = 'failed' then
    if new.delivery_status not in ('processing', 'scheduled', 'draft', 'cancelled', 'delivered') then
      raise exception 'Invalid delivery status transition from failed to %.', new.delivery_status;
    end if;
  elsif old.delivery_status = 'cancelled' then
    if new.delivery_status not in ('cancelled', 'draft', 'scheduled', 'delivered') then
      raise exception 'Invalid delivery status transition from cancelled to %.', new.delivery_status;
    end if;
  end if;

  if new.delivery_status = 'delivered'
     and new.scheduled_at is not null
     and new.scheduled_at > now() then
    raise exception 'Scheduled letters cannot be marked delivered before delivery time.';
  end if;

  if v_is_server_context then
    return new;
  end if;

  -- Authenticated sender/browser context restrictions
  if new.delivery_status in ('processing', 'failed') then
    raise exception 'Only the delivery worker may set processing or failed status.';
  end if;

  if old.delivery_status = 'processing' then
    raise exception 'Cannot modify a letter while delivery is in progress.';
  end if;

  new.opened_at = old.opened_at;
  new.processing_started_at = null;

  if new.delivery_status in ('scheduled', 'cancelled', 'draft') then
    new.delivered_at = null;
    new.failed_at = null;
    new.next_retry_at = null;
    new.last_delivery_error = null;
    new.delivery_attempts = 0;

    if new.delivery_status = 'cancelled' then
      new.cancelled_at = coalesce(new.cancelled_at, now());
    else
      new.cancelled_at = null;
    end if;

    if new.delivery_status = 'scheduled' and (
      old.delivery_status is distinct from 'scheduled'
      or new.scheduled_at is distinct from old.scheduled_at
    ) then
      new.delivery_cycle = old.delivery_cycle + 1;
    else
      new.delivery_cycle = old.delivery_cycle;
    end if;
  else
    new.delivery_attempts = old.delivery_attempts;
    new.delivery_cycle = old.delivery_cycle;
    new.failed_at = old.failed_at;
    new.next_retry_at = old.next_retry_at;
    new.last_delivery_error = old.last_delivery_error;
    new.delivered_at = coalesce(old.delivered_at, now());
    new.cancelled_at = null;
  end if;

  return new;
end;
$$;

-- ============================================================================
-- 5. P1-M3: Safe, append-only delivery lifecycle audit trail
-- ============================================================================

create table if not exists public.letter_delivery_audit_logs (
  id uuid primary key default gen_random_uuid(),
  letter_id uuid not null references public.letters (id) on delete cascade,
  user_id uuid not null,
  event_type text not null check (
    event_type in (
      'scheduled',
      'rescheduled',
      'cancelled',
      'claimed',
      'delivered',
      'retry_scheduled',
      'failed'
    )
  ),
  actor_type text not null check (actor_type in ('sender', 'worker', 'system')),
  from_status text null check (
    from_status is null
    or from_status in ('draft', 'scheduled', 'processing', 'delivered', 'failed', 'cancelled')
  ),
  to_status text not null check (
    to_status in ('draft', 'scheduled', 'processing', 'delivered', 'failed', 'cancelled')
  ),
  delivery_cycle integer not null default 1 check (delivery_cycle >= 1),
  attempt_number smallint not null default 0 check (attempt_number >= 0),
  scheduled_for timestamptz null,
  next_retry_at timestamptz null,
  safe_reason text null check (safe_reason is null or char_length(safe_reason) <= 200),
  created_at timestamptz not null default now()
);

create index if not exists letter_delivery_audit_logs_letter_idx
  on public.letter_delivery_audit_logs (letter_id, created_at desc);

alter table public.letter_delivery_audit_logs enable row level security;

revoke all on public.letter_delivery_audit_logs from anon, authenticated;
grant select on public.letter_delivery_audit_logs to authenticated;

drop policy if exists "Senders can view own letter delivery audit logs" on public.letter_delivery_audit_logs;
create policy "Senders can view own letter delivery audit logs"
  on public.letter_delivery_audit_logs
  for select
  to authenticated
  using (
    auth.uid() = user_id
    and exists (
      select 1
      from public.letters l
      where l.id = letter_id
        and l.user_id = auth.uid()
    )
  );

create or replace function public.prevent_letter_delivery_audit_update()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  raise exception 'Delivery audit logs are append-only and cannot be modified.';
end;
$$;

drop trigger if exists on_letter_delivery_audit_immutable on public.letter_delivery_audit_logs;
create trigger on_letter_delivery_audit_immutable
  before update on public.letter_delivery_audit_logs
  for each row
  execute function public.prevent_letter_delivery_audit_update();

create or replace function public.sanitize_delivery_audit_reason(raw_reason text)
returns text
language plpgsql
immutable
set search_path = ''
as $$
declare
  v_clean text;
begin
  if raw_reason is null or btrim(raw_reason) = '' then
    return null;
  end if;

  v_clean := regexp_replace(raw_reason, '[\r\n\t]+', ' ', 'g');
  v_clean := regexp_replace(v_clean, 'https?://[^\s]+', '[redacted-url]', 'gi');
  v_clean := regexp_replace(v_clean, 'Bearer\s+[^\s]+', 'Bearer [redacted]', 'gi');
  v_clean := regexp_replace(v_clean, '(re|sb|sbp|eyJ)[A-Za-z0-9._-]+', '[redacted]', 'g');
  v_clean := regexp_replace(v_clean, '[^\s@]+@[^\s@]+\.[^\s@]+', '[redacted-email]', 'g');
  v_clean := left(btrim(v_clean), 200);

  return nullif(v_clean, '');
end;
$$;

create or replace function public.trg_audit_letter_delivery_events()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_event_type text;
  v_actor_type text;
  v_safe_reason text := null;
begin
  if tg_op = 'INSERT' then
    if new.delivery_status = 'scheduled' then
      v_event_type := 'scheduled';
      v_actor_type := 'sender';
    elsif new.delivery_status = 'delivered' then
      v_event_type := 'delivered';
      v_actor_type := 'sender';
    else
      return new;
    end if;

    insert into public.letter_delivery_audit_logs (
      letter_id,
      user_id,
      event_type,
      actor_type,
      from_status,
      to_status,
      delivery_cycle,
      attempt_number,
      scheduled_for
    )
    values (
      new.id,
      new.user_id,
      v_event_type,
      v_actor_type,
      null,
      new.delivery_status,
      new.delivery_cycle,
      new.delivery_attempts,
      new.scheduled_at
    );

    return new;
  end if;

  if new.delivery_status = 'scheduled' and old.delivery_status in ('draft', 'cancelled', 'failed') then
    v_event_type := 'scheduled';
    v_actor_type := 'sender';
  elsif new.delivery_status = 'scheduled' and old.delivery_status = 'scheduled'
        and new.scheduled_at is distinct from old.scheduled_at then
    v_event_type := 'rescheduled';
    v_actor_type := 'sender';
  elsif new.delivery_status = 'cancelled' and old.delivery_status is distinct from 'cancelled' then
    v_event_type := 'cancelled';
    v_actor_type := 'sender';
  elsif new.delivery_status = 'processing' then
    v_event_type := 'claimed';
    v_actor_type := 'worker';
  elsif new.delivery_status = 'delivered' and old.delivery_status is distinct from 'delivered' then
    v_event_type := 'delivered';
    v_actor_type := case when old.delivery_status = 'processing' then 'worker' else 'sender' end;
  elsif new.delivery_status = 'failed' and new.next_retry_at is not null then
    v_event_type := 'retry_scheduled';
    v_actor_type := 'worker';
    v_safe_reason := public.sanitize_delivery_audit_reason(new.last_delivery_error);
  elsif new.delivery_status = 'failed' and old.delivery_status is distinct from 'failed' then
    v_event_type := 'failed';
    v_actor_type := 'worker';
    v_safe_reason := public.sanitize_delivery_audit_reason(new.last_delivery_error);
  else
    return new;
  end if;

  insert into public.letter_delivery_audit_logs (
    letter_id,
    user_id,
    event_type,
    actor_type,
    from_status,
    to_status,
    delivery_cycle,
    attempt_number,
    scheduled_for,
    next_retry_at,
    safe_reason
  )
  values (
    new.id,
    new.user_id,
    v_event_type,
    v_actor_type,
    old.delivery_status,
    new.delivery_status,
    new.delivery_cycle,
    new.delivery_attempts,
    new.scheduled_at,
    new.next_retry_at,
    v_safe_reason
  );

  return new;
end;
$$;

drop trigger if exists on_letter_delivery_audit on public.letters;
create trigger on_letter_delivery_audit
  after insert or update on public.letters
  for each row
  execute function public.trg_audit_letter_delivery_events();
