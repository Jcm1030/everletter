-- EVERLETTER - Garden of Appreciation
-- Secure supporter profile customization, private storage for optional avatars,
-- explicit publication consent, withdrawal support, and strict manual Maya verification gating.

-- 1. Extend support_submissions with a server-hashed manage capability token (never readable by clients)
alter table public.support_submissions
  add column if not exists manage_token_hash text null;

-- Update verification trigger so supporter submission attributes and token hashes remain protected
create or replace function public.stamp_support_verification()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.id = old.id;
  new.submission_key = old.submission_key;
  new.supporter_user_id = old.supporter_user_id;
  new.payment_channel = old.payment_channel;
  new.transaction_reference = old.transaction_reference;
  new.amount_php = old.amount_php;
  new.supporter_note = old.supporter_note;
  new.show_in_garden = old.show_in_garden;
  new.garden_display_name = old.garden_display_name;
  new.manage_token_hash = coalesce(new.manage_token_hash, old.manage_token_hash);
  new.created_at = old.created_at;
  new.updated_at = now();

  if new.status in ('CONFIRMED', 'REJECTED') then
    new.verified_by = auth.uid();
    new.verified_at = now();
  else
    new.verified_by = null;
    new.verified_at = null;
  end if;

  return new;
end;
$$;

-- 2. Private/Owner-managed Supporter Appreciation Profiles
create table if not exists public.supporter_profiles (
  id uuid primary key default gen_random_uuid(),
  submission_id uuid unique not null references public.support_submissions (id) on delete cascade,
  user_id uuid null references auth.users (id) on delete set null,
  manage_token_hash text null,
  display_username text null check (
    display_username is null
    or char_length(btrim(display_username)) between 2 and 40
  ),
  participate_anonymously boolean not null default false,
  is_public boolean not null default false,
  consent_granted boolean not null default false,
  publication_status text not null default 'PRIVATE' check (
    publication_status in ('PRIVATE', 'PENDING_REVIEW', 'APPROVED', 'WITHDRAWN')
  ),
  avatar_type text not null default 'symbolic' check (
    avatar_type in ('uploaded', 'illustrated', 'symbolic', 'anonymous')
  ),
  avatar_preset text null check (
    avatar_preset is null
    or avatar_preset in (
      'rose-botanist',
      'ivory-poet',
      'sage-dreamer',
      'golden-herald',
      'starlight-muse',
      'tea-garden'
    )
  ),
  avatar_symbol text not null default 'flower' check (
    avatar_symbol in ('flower', 'heart', 'star', 'monogram')
  ),
  monogram_text text null check (
    monogram_text is null
    or char_length(btrim(monogram_text)) between 1 and 3
  ),
  avatar_image_path text null,
  frame_style text not null default 'champagne-gold' check (
    frame_style in ('champagne-gold', 'blush-rose', 'sage-botanical', 'ivory-oval')
  ),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.supporter_profiles enable row level security;

revoke all on public.supporter_profiles from anon;
revoke all on public.supporter_profiles from authenticated;

grant select (
  id,
  submission_id,
  user_id,
  display_username,
  participate_anonymously,
  is_public,
  consent_granted,
  publication_status,
  avatar_type,
  avatar_preset,
  avatar_symbol,
  monogram_text,
  avatar_image_path,
  frame_style,
  created_at,
  updated_at
) on public.supporter_profiles to authenticated;

grant update (
  display_username,
  participate_anonymously,
  is_public,
  consent_granted,
  publication_status,
  avatar_type,
  avatar_preset,
  avatar_symbol,
  monogram_text,
  avatar_image_path,
  frame_style
) on public.supporter_profiles to authenticated;

drop policy if exists "Authenticated supporters view own profile" on public.supporter_profiles;
create policy "Authenticated supporters view own profile"
  on public.supporter_profiles
  for select
  to authenticated
  using (auth.uid() = user_id or public.is_everletter_developer());

drop policy if exists "Authenticated supporters update own profile" on public.supporter_profiles;
create policy "Authenticated supporters update own profile"
  on public.supporter_profiles
  for update
  to authenticated
  using (auth.uid() = user_id or public.is_everletter_developer())
  with check (auth.uid() = user_id or public.is_everletter_developer());

-- 3. Strictly public read-only table for approved Garden of Appreciation frames
-- Physically stores ONLY display presentation attributes: zero amounts, refs, emails, phone numbers, or user IDs.
create table if not exists public.appreciation_garden_public (
  id uuid primary key references public.supporter_profiles (id) on delete cascade,
  display_name text not null check (char_length(btrim(display_name)) between 2 and 40),
  is_anonymous boolean not null default false,
  avatar_type text not null check (avatar_type in ('uploaded', 'illustrated', 'symbolic', 'anonymous')),
  avatar_preset text null,
  avatar_symbol text not null default 'flower',
  monogram_text text null,
  has_uploaded_avatar boolean not null default false,
  frame_style text not null default 'champagne-gold',
  verified_at timestamptz not null default now()
);

alter table public.appreciation_garden_public enable row level security;

revoke all on public.appreciation_garden_public from anon;
revoke all on public.appreciation_garden_public from authenticated;

grant select (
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
) on public.appreciation_garden_public to anon, authenticated;

drop policy if exists "Public can view approved Garden of Appreciation entries" on public.appreciation_garden_public;
create policy "Public can view approved Garden of Appreciation entries"
  on public.appreciation_garden_public
  for select
  to anon, authenticated
  using (true);

-- 4. Keep supporter_profiles synced with support_submissions and publish ONLY verified + consented + approved entries
create or replace function public.ensure_supporter_profile_for_submission()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  initial_public boolean;
  initial_status text;
begin
  initial_public := coalesce(new.show_in_garden, false)
    and new.garden_display_name is not null
    and char_length(btrim(new.garden_display_name)) between 2 and 50;

  initial_status := case when initial_public then 'APPROVED' else 'PRIVATE' end;

  insert into public.supporter_profiles (
    submission_id,
    user_id,
    manage_token_hash,
    display_username,
    participate_anonymously,
    is_public,
    consent_granted,
    publication_status,
    avatar_type,
    avatar_symbol
  )
  values (
    new.id,
    new.supporter_user_id,
    new.manage_token_hash,
    case when initial_public then left(btrim(new.garden_display_name), 40) else null end,
    false,
    initial_public,
    initial_public,
    initial_status,
    'symbolic',
    'flower'
  )
  on conflict (submission_id) do update
    set manage_token_hash = coalesce(excluded.manage_token_hash, public.supporter_profiles.manage_token_hash),
        user_id = coalesce(excluded.user_id, public.supporter_profiles.user_id),
        updated_at = now();

  return new;
end;
$$;

drop trigger if exists on_support_submission_ensure_profile on public.support_submissions;
create trigger on_support_submission_ensure_profile
  after insert or update of manage_token_hash, supporter_user_id on public.support_submissions
  for each row
  execute function public.ensure_supporter_profile_for_submission();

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

create or replace function public.touch_supporter_profile_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists on_supporter_profile_touch_updated_at on public.supporter_profiles;
create trigger on_supporter_profile_touch_updated_at
  before update on public.supporter_profiles
  for each row
  execute function public.touch_supporter_profile_updated_at();

create or replace function public.trg_sync_appreciation_from_profile()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'DELETE' then
    delete from public.appreciation_garden_public where id = old.id;
    return old;
  end if;

  perform public.sync_appreciation_garden_entry(new.id);
  return new;
end;
$$;

drop trigger if exists on_supporter_profile_sync_garden on public.supporter_profiles;
create trigger on_supporter_profile_sync_garden
  after insert or update or delete on public.supporter_profiles
  for each row
  execute function public.trg_sync_appreciation_from_profile();

create or replace function public.trg_sync_appreciation_from_submission()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  pid uuid;
begin
  select id into pid from public.supporter_profiles where submission_id = new.id;
  if pid is not null then
    perform public.sync_appreciation_garden_entry(pid);
  end if;
  return new;
end;
$$;

drop trigger if exists on_support_submission_sync_appreciation on public.support_submissions;
create trigger on_support_submission_sync_appreciation
  after update of status, verified_at on public.support_submissions
  for each row
  execute function public.trg_sync_appreciation_from_submission();

-- Backfill existing support_submissions safely
insert into public.supporter_profiles (
  submission_id,
  user_id,
  display_username,
  participate_anonymously,
  is_public,
  consent_granted,
  publication_status,
  avatar_type,
  avatar_symbol
)
select
  ss.id,
  ss.supporter_user_id,
  case
    when ss.show_in_garden and ss.garden_display_name is not null then left(btrim(ss.garden_display_name), 40)
    else null
  end,
  false,
  coalesce(ss.show_in_garden, false),
  coalesce(ss.show_in_garden, false),
  case when coalesce(ss.show_in_garden, false) then 'APPROVED' else 'PRIVATE' end,
  'symbolic',
  'flower'
from public.support_submissions ss
on conflict (submission_id) do nothing;

do $$
declare
  p_rec record;
begin
  for p_rec in select id from public.supporter_profiles loop
    perform public.sync_appreciation_garden_entry(p_rec.id);
  end loop;
end $$;

-- 5. Private Supabase Storage bucket for optional supporter portrait photos (<= 2 MB, strict MIME types)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'supporter-avatars',
  'supporter-avatars',
  false,
  2097152,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update
  set public = false,
      file_size_limit = 2097152,
      allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp'];

drop policy if exists "Supporter avatar bucket authenticated own folder read" on storage.objects;
create policy "Supporter avatar bucket authenticated own folder read"
  on storage.objects
  for select
  to authenticated
  using (
    bucket_id = 'supporter-avatars'
    and (
      auth.uid()::text = (storage.foldername(name))[1]
      or public.is_everletter_developer()
    )
  );

drop policy if exists "Supporter avatar bucket authenticated own folder write" on storage.objects;
create policy "Supporter avatar bucket authenticated own folder write"
  on storage.objects
  for insert
  to authenticated
  with check (
    bucket_id = 'supporter-avatars'
    and auth.uid()::text = (storage.foldername(name))[1]
  );

drop policy if exists "Supporter avatar bucket authenticated own folder delete" on storage.objects;
create policy "Supporter avatar bucket authenticated own folder delete"
  on storage.objects
  for delete
  to authenticated
  using (
    bucket_id = 'supporter-avatars'
    and auth.uid()::text = (storage.foldername(name))[1]
  );
