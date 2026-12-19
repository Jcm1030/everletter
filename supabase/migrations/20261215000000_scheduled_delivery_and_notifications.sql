-- EVERLETTER Reliable Scheduled Delivery & Privacy-Preserving Notifications
-- Adds delivery lifecycle status tracking, atomic worker claiming, idempotent
-- notification logging, and trigger-enforced status integrity.

alter table public.letters
  add column if not exists delivery_status text,
  add column if not exists recipient_email text null,
  add column if not exists sender_timezone text not null default 'UTC',
  add column if not exists notify_recipient_on_delivery boolean not null default true,
  add column if not exists notify_sender_on_delivery boolean not null default true,
  add column if not exists notify_on_delivery_failure boolean not null default true,
  add column if not exists delivery_attempts smallint not null default 0,
  add column if not exists delivery_cycle integer not null default 1,
  add column if not exists processing_started_at timestamptz null,
  add column if not exists delivered_at timestamptz null,
  add column if not exists failed_at timestamptz null,
  add column if not exists cancelled_at timestamptz null,
  add column if not exists opened_at timestamptz null,
  add column if not exists next_retry_at timestamptz null,
  add column if not exists last_delivery_error text null;

-- Backfill existing letters safely without altering historical behavior
update public.letters
set
  delivery_status = case
    when status = 'draft' then 'draft'
    when status = 'sent' and scheduled_at is not null and scheduled_at > now() then 'scheduled'
    else 'delivered'
  end,
  delivered_at = case
    when status = 'sent' and (scheduled_at is null or scheduled_at <= now())
      then coalesce(sent_at, updated_at, now())
    else null
  end
where delivery_status is null;

alter table public.letters
  alter column delivery_status set default 'draft',
  alter column delivery_status set not null;

do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'letters_delivery_status_check'
  ) then
    alter table public.letters
      add constraint letters_delivery_status_check
      check (delivery_status in ('draft', 'scheduled', 'processing', 'delivered', 'failed', 'cancelled'));
  end if;

  if not exists (
    select 1 from pg_constraint where conname = 'letters_recipient_email_check'
  ) then
    alter table public.letters
      add constraint letters_recipient_email_check
      check (recipient_email is null or char_length(recipient_email) <= 254);
  end if;

  if not exists (
    select 1 from pg_constraint where conname = 'letters_sender_timezone_check'
  ) then
    alter table public.letters
      add constraint letters_sender_timezone_check
      check (char_length(sender_timezone) between 1 and 80);
  end if;

  if not exists (
    select 1 from pg_constraint where conname = 'letters_delivery_attempts_check'
  ) then
    alter table public.letters
      add constraint letters_delivery_attempts_check
      check (delivery_attempts >= 0);
  end if;

  if not exists (
    select 1 from pg_constraint where conname = 'letters_delivery_cycle_check'
  ) then
    alter table public.letters
      add constraint letters_delivery_cycle_check
      check (delivery_cycle >= 1);
  end if;

  if not exists (
    select 1 from pg_constraint where conname = 'letters_last_delivery_error_check'
  ) then
    alter table public.letters
      add constraint letters_last_delivery_error_check
      check (last_delivery_error is null or char_length(last_delivery_error) <= 300);
  end if;
end $$;

create index if not exists letters_scheduled_due_idx
  on public.letters (scheduled_at, next_retry_at)
  where status = 'sent' and delivery_status in ('scheduled', 'failed', 'processing');

-- Update column-level privileges so authenticated senders can edit schedule/notification
-- preferences, while worker-only telemetry columns remain protected.
revoke insert, update on public.letters from authenticated;
grant select, insert (
  share_token, status, delivery_status, wizard_step, client_draft_key, occasion_slug,
  occasion, creation_mode, preset_slug, recipient_name, recipient_email,
  recipient_salutation, body, closing_line, sender_display_name, is_anonymous,
  paper_tone, theme_config, interactive_elements, photos, media_items,
  allow_media_downloads, music_provider, music_url, track_interactions,
  notify_on_open, notify_recipient_on_delivery, notify_sender_on_delivery,
  notify_on_delivery_failure, sender_timezone, scheduled_at, expires_at,
  password_hash, sent_at, delivered_at, cancelled_at, delivery_cycle
), update (
  share_token, status, delivery_status, wizard_step, occasion_slug,
  occasion, creation_mode, preset_slug, recipient_name, recipient_email,
  recipient_salutation, body, closing_line, sender_display_name, is_anonymous,
  paper_tone, theme_config, interactive_elements, photos, media_items,
  allow_media_downloads, music_provider, music_url, track_interactions,
  notify_on_open, notify_recipient_on_delivery, notify_sender_on_delivery,
  notify_on_delivery_failure, sender_timezone, scheduled_at, expires_at,
  password_hash, sent_at, delivered_at, cancelled_at, delivery_cycle,
  delivery_attempts, failed_at, next_retry_at, last_delivery_error, processing_started_at
), delete on public.letters to authenticated;

-- Guard delivery_status & server-managed telemetry against tampering via direct user JWT requests
create or replace function public.enforce_letter_delivery_integrity()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_role text := coalesce(current_setting('role', true), '');
  v_is_server_context boolean := (v_role = 'service_role' or auth.uid() is null);
begin
  if v_is_server_context then
    return new;
  end if;

  -- Authenticated browser/API session: block tampering with worker states or telemetry
  if new.delivery_status in ('processing', 'failed') then
    raise exception 'Only the delivery worker may set processing or failed status.';
  end if;

  if new.delivery_status = 'delivered' and new.scheduled_at is not null and new.scheduled_at > now() then
    raise exception 'Scheduled letters cannot be marked delivered before delivery time.';
  end if;

  if tg_op = 'INSERT' then
    new.delivery_attempts = 0;
    new.delivery_cycle = 1;
    new.processing_started_at = null;
    new.failed_at = null;
    new.next_retry_at = null;
    new.last_delivery_error = null;
    new.opened_at = null;
    if new.delivery_status = 'delivered' then
      new.delivered_at = coalesce(new.delivered_at, now());
    else
      new.delivered_at = null;
    end if;
    return new;
  end if;

  -- On UPDATE by authenticated owner: protect already-delivered or actively-processing rows
  if old.delivery_status = 'processing' then
    raise exception 'Cannot modify a letter while delivery is in progress.';
  end if;

  if old.delivery_status = 'delivered' and (
    new.delivery_status is distinct from 'delivered'
    or new.scheduled_at is distinct from old.scheduled_at
  ) then
    raise exception 'Delivered letters cannot be rescheduled or cancelled.';
  end if;

  -- Preserve server-controlled telemetry unless resetting cleanly for reschedule/cancel
  new.opened_at = old.opened_at;
  new.processing_started_at = null;

  if new.delivery_status = 'scheduled' or new.delivery_status = 'cancelled' or new.delivery_status = 'draft' then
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
    if new.delivery_status = 'scheduled' and old.delivery_status is distinct from 'scheduled' then
      new.delivery_cycle = old.delivery_cycle + 1;
    elsif new.delivery_status = 'scheduled' and new.scheduled_at is distinct from old.scheduled_at then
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

drop trigger if exists on_letter_delivery_integrity on public.letters;
create trigger on_letter_delivery_integrity
  before insert or update on public.letters
  for each row
  execute function public.enforce_letter_delivery_integrity();

-- Idempotent notification log keyed by (letter_id, delivery_cycle, event_type)
create table if not exists public.letter_notifications (
  id uuid primary key default gen_random_uuid(),
  letter_id uuid not null references public.letters (id) on delete cascade,
  delivery_cycle integer not null default 1 check (delivery_cycle >= 1),
  event_type text not null check (
    event_type in (
      'recipient_delivery',
      'sender_delivered',
      'sender_opened',
      'sender_failed'
    )
  ),
  channel text not null default 'email' check (channel in ('email')),
  status text not null check (status in ('pending', 'sent', 'failed', 'skipped')),
  provider text null check (provider is null or char_length(provider) <= 40),
  provider_message_id text null check (provider_message_id is null or char_length(provider_message_id) <= 160),
  error_message text null check (error_message is null or char_length(error_message) <= 300),
  sent_at timestamptz null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (letter_id, delivery_cycle, event_type)
);

create index if not exists letter_notifications_letter_idx
  on public.letter_notifications (letter_id, event_type);

alter table public.letter_notifications enable row level security;

revoke all on public.letter_notifications from anon, authenticated;
grant select on public.letter_notifications to authenticated;

drop policy if exists "Senders can view own letter notification status" on public.letter_notifications;
create policy "Senders can view own letter notification status"
  on public.letter_notifications
  for select
  to authenticated
  using (
    exists (
      select 1
      from public.letters l
      where l.id = letter_id
        and l.user_id = auth.uid()
    )
  );

drop trigger if exists on_letter_notification_updated on public.letter_notifications;
create trigger on_letter_notification_updated
  before update on public.letter_notifications
  for each row
  execute function public.preserve_owned_record_metadata();

-- Atomic batch claiming RPC using FOR UPDATE SKIP LOCKED for concurrency-safe Vercel Cron runs
create or replace function public.claim_due_scheduled_letters(
  p_batch_size integer default 20,
  p_max_attempts integer default 5,
  p_stale_lock_seconds integer default 300
)
returns setof public.letters
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_limit integer := least(greatest(coalesce(p_batch_size, 20), 1), 100);
  v_max_attempts integer := least(greatest(coalesce(p_max_attempts, 5), 1), 20);
  v_stale_interval interval := make_interval(
    secs => least(greatest(coalesce(p_stale_lock_seconds, 300), 30), 3600)
  );
begin
  return query
  with candidates as (
    select l.id
    from public.letters l
    where l.status = 'sent'
      and (
        (
          l.delivery_status = 'scheduled'
          and l.scheduled_at is not null
          and l.scheduled_at <= now()
        )
        or (
          l.delivery_status = 'failed'
          and l.scheduled_at is not null
          and l.scheduled_at <= now()
          and l.delivery_attempts < v_max_attempts
          and (l.next_retry_at is null or l.next_retry_at <= now())
        )
        or (
          l.delivery_status = 'processing'
          and l.processing_started_at is not null
          and l.processing_started_at <= now() - v_stale_interval
          and l.delivery_attempts < v_max_attempts
        )
      )
    order by l.scheduled_at asc nulls last, l.created_at asc
    limit v_limit
    for update skip locked
  )
  update public.letters l
  set
    delivery_status = 'processing',
    processing_started_at = now(),
    delivery_attempts = l.delivery_attempts + 1
  from candidates c
  where l.id = c.id
  returning l.*;
end;
$$;

revoke all on function public.claim_due_scheduled_letters(integer, integer, integer)
  from public, anon, authenticated;
grant execute on function public.claim_due_scheduled_letters(integer, integer, integer)
  to service_role;

-- Update privacy-gated shared letter RPC to require delivery_status = 'delivered'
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

  return query
  select
    l.id,
    l.share_token,
    l.status,
    l.delivery_status,
    case
      when l.password_hash is null
       and l.delivery_status = 'delivered'
       and (l.scheduled_at is null or l.scheduled_at <= now())
       and (l.expires_at is null or l.expires_at > now())
      then l.occasion
      else null
    end as occasion,
    case
      when l.password_hash is null
       and l.delivery_status = 'delivered'
       and (l.scheduled_at is null or l.scheduled_at <= now())
       and (l.expires_at is null or l.expires_at > now())
      then l.sender_display_name
      else null
    end as sender_display_name,
    case
      when l.password_hash is null
       and l.delivery_status = 'delivered'
       and (l.scheduled_at is null or l.scheduled_at <= now())
       and (l.expires_at is null or l.expires_at > now())
      then l.recipient_salutation
      else null
    end as recipient_salutation,
    case
      when l.password_hash is null
       and l.delivery_status = 'delivered'
       and (l.scheduled_at is null or l.scheduled_at <= now())
       and (l.expires_at is null or l.expires_at > now())
      then l.closing_line
      else null
    end as closing_line,
    case
      when l.password_hash is null
       and l.delivery_status = 'delivered'
       and (l.scheduled_at is null or l.scheduled_at <= now())
       and (l.expires_at is null or l.expires_at > now())
      then l.body
      else null
    end as body,
    case
      when l.password_hash is null
       and l.delivery_status = 'delivered'
       and (l.scheduled_at is null or l.scheduled_at <= now())
       and (l.expires_at is null or l.expires_at > now())
      then l.paper_tone
      else null
    end as paper_tone,
    case
      when l.password_hash is null
       and l.delivery_status = 'delivered'
       and (l.scheduled_at is null or l.scheduled_at <= now())
       and (l.expires_at is null or l.expires_at > now())
      then l.theme_config
      else '{}'::jsonb
    end as theme_config,
    case
      when l.password_hash is null
       and l.delivery_status = 'delivered'
       and (l.scheduled_at is null or l.scheduled_at <= now())
       and (l.expires_at is null or l.expires_at > now())
      then l.interactive_elements
      else '[]'::jsonb
    end as interactive_elements,
    case
      when l.password_hash is null
       and l.delivery_status = 'delivered'
       and (l.scheduled_at is null or l.scheduled_at <= now())
       and (l.expires_at is null or l.expires_at > now())
      then l.photos
      else '[]'::jsonb
    end as photos,
    case
      when l.password_hash is null
       and l.delivery_status = 'delivered'
       and (l.scheduled_at is null or l.scheduled_at <= now())
       and (l.expires_at is null or l.expires_at > now())
      then l.media_items
      else '[]'::jsonb
    end as media_items,
    case
      when l.password_hash is null
       and l.delivery_status = 'delivered'
       and (l.scheduled_at is null or l.scheduled_at <= now())
       and (l.expires_at is null or l.expires_at > now())
      then l.allow_media_downloads
      else false
    end as allow_media_downloads,
    case
      when l.password_hash is null
       and l.delivery_status = 'delivered'
       and (l.scheduled_at is null or l.scheduled_at <= now())
       and (l.expires_at is null or l.expires_at > now())
      then l.music_provider
      else null
    end as music_provider,
    case
      when l.password_hash is null
       and l.delivery_status = 'delivered'
       and (l.scheduled_at is null or l.scheduled_at <= now())
       and (l.expires_at is null or l.expires_at > now())
      then l.music_url
      else null
    end as music_url,
    case
      when l.password_hash is null
       and l.delivery_status = 'delivered'
       and (l.scheduled_at is null or l.scheduled_at <= now())
       and (l.expires_at is null or l.expires_at > now())
      then l.track_interactions
      else false
    end as track_interactions,
    case
      when l.password_hash is null
       and l.delivery_status = 'delivered'
       and (l.scheduled_at is null or l.scheduled_at <= now())
       and (l.expires_at is null or l.expires_at > now())
      then l.notify_on_open
      else false
    end as notify_on_open,
    l.scheduled_at,
    l.expires_at,
    (l.password_hash is not null) as has_password
  from public.letters l
  where l.share_token = v_clean_token
    and l.status = 'sent'
    and l.delivery_status not in ('draft', 'cancelled')
  limit 1;
end;
$$;

revoke all on function public.get_shared_letter_by_token(text) from public;
grant execute on function public.get_shared_letter_by_token(text) to anon, authenticated;

-- Also block interactions before delivery_status = 'delivered'
create or replace function public.record_letter_interaction(
  p_share_token text,
  p_element_id text,
  p_element_type text,
  p_interaction_kind text,
  p_response_text text default null
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_letter_id uuid;
begin
  if p_share_token is null or char_length(trim(p_share_token)) < 3 then
    return false;
  end if;

  if p_element_id is null or char_length(trim(p_element_id)) not between 1 and 120 then
    return false;
  end if;

  if p_interaction_kind is null or char_length(trim(p_interaction_kind)) not between 1 and 80 then
    return false;
  end if;

  if p_element_type not in (
    'letter',
    'interactive_message',
    'question',
    'scratch_card',
    'flip_card',
    'blooming_flower',
    'gift',
    'treasure_hunt'
  ) then
    return false;
  end if;

  select l.id
  into v_letter_id
  from public.letters l
  where l.share_token = trim(p_share_token)
    and l.status = 'sent'
    and l.delivery_status = 'delivered'
    and l.track_interactions = true
    and l.password_hash is null
    and (l.scheduled_at is null or l.scheduled_at <= now())
    and (l.expires_at is null or l.expires_at > now())
  limit 1;

  if v_letter_id is null then
    return false;
  end if;

  insert into public.letter_interactions (
    letter_id,
    element_id,
    element_type,
    interaction_kind,
    response_text
  )
  values (
    v_letter_id,
    left(trim(p_element_id), 120),
    p_element_type,
    left(trim(p_interaction_kind), 80),
    case
      when p_response_text is null or char_length(trim(p_response_text)) = 0 then null
      else left(trim(p_response_text), 500)
    end
  );

  return true;
end;
$$;
