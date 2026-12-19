-- EVERLETTER Secure Letter Media Storage:
-- Private Supabase Storage bucket for letter photos, videos, and voice recordings,
-- strict owner-only Storage & metadata RLS, and per-letter download preference.

alter table public.letters
  add column if not exists allow_media_downloads boolean not null default true;

grant select, insert (
  share_token, status, wizard_step, client_draft_key, occasion_slug,
  occasion, creation_mode, preset_slug, recipient_name, recipient_salutation, body,
  closing_line, sender_display_name, is_anonymous, paper_tone, theme_config,
  interactive_elements, photos, media_items, allow_media_downloads,
  music_provider, music_url, track_interactions, notify_on_open,
  scheduled_at, expires_at, password_hash, sent_at
), update (
  share_token, status, wizard_step, occasion_slug,
  occasion, creation_mode, preset_slug, recipient_name, recipient_salutation, body,
  closing_line, sender_display_name, is_anonymous, paper_tone, theme_config,
  interactive_elements, photos, media_items, allow_media_downloads,
  music_provider, music_url, track_interactions, notify_on_open,
  scheduled_at, expires_at, password_hash, sent_at
), delete on public.letters to authenticated;

-- Re-create privacy-gated shared letter RPC to include allow_media_downloads safely
drop function if exists public.get_shared_letter_by_token(text);

create or replace function public.get_shared_letter_by_token(
  p_share_token text
)
returns table (
  id uuid,
  share_token text,
  status text,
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
    case
      when l.password_hash is null
       and (l.scheduled_at is null or l.scheduled_at <= now())
       and (l.expires_at is null or l.expires_at > now())
      then l.occasion
      else null
    end as occasion,
    case
      when l.password_hash is null
       and (l.scheduled_at is null or l.scheduled_at <= now())
       and (l.expires_at is null or l.expires_at > now())
      then l.sender_display_name
      else null
    end as sender_display_name,
    case
      when l.password_hash is null
       and (l.scheduled_at is null or l.scheduled_at <= now())
       and (l.expires_at is null or l.expires_at > now())
      then l.recipient_salutation
      else null
    end as recipient_salutation,
    case
      when l.password_hash is null
       and (l.scheduled_at is null or l.scheduled_at <= now())
       and (l.expires_at is null or l.expires_at > now())
      then l.closing_line
      else null
    end as closing_line,
    case
      when l.password_hash is null
       and (l.scheduled_at is null or l.scheduled_at <= now())
       and (l.expires_at is null or l.expires_at > now())
      then l.body
      else null
    end as body,
    case
      when l.password_hash is null
       and (l.scheduled_at is null or l.scheduled_at <= now())
       and (l.expires_at is null or l.expires_at > now())
      then l.paper_tone
      else null
    end as paper_tone,
    case
      when l.password_hash is null
       and (l.scheduled_at is null or l.scheduled_at <= now())
       and (l.expires_at is null or l.expires_at > now())
      then l.theme_config
      else '{}'::jsonb
    end as theme_config,
    case
      when l.password_hash is null
       and (l.scheduled_at is null or l.scheduled_at <= now())
       and (l.expires_at is null or l.expires_at > now())
      then l.interactive_elements
      else '[]'::jsonb
    end as interactive_elements,
    case
      when l.password_hash is null
       and (l.scheduled_at is null or l.scheduled_at <= now())
       and (l.expires_at is null or l.expires_at > now())
      then l.photos
      else '[]'::jsonb
    end as photos,
    case
      when l.password_hash is null
       and (l.scheduled_at is null or l.scheduled_at <= now())
       and (l.expires_at is null or l.expires_at > now())
      then l.media_items
      else '[]'::jsonb
    end as media_items,
    case
      when l.password_hash is null
       and (l.scheduled_at is null or l.scheduled_at <= now())
       and (l.expires_at is null or l.expires_at > now())
      then l.allow_media_downloads
      else false
    end as allow_media_downloads,
    case
      when l.password_hash is null
       and (l.scheduled_at is null or l.scheduled_at <= now())
       and (l.expires_at is null or l.expires_at > now())
      then l.music_provider
      else null
    end as music_provider,
    case
      when l.password_hash is null
       and (l.scheduled_at is null or l.scheduled_at <= now())
       and (l.expires_at is null or l.expires_at > now())
      then l.music_url
      else null
    end as music_url,
    case
      when l.password_hash is null
       and (l.scheduled_at is null or l.scheduled_at <= now())
       and (l.expires_at is null or l.expires_at > now())
      then l.track_interactions
      else false
    end as track_interactions,
    l.scheduled_at,
    l.expires_at,
    (l.password_hash is not null) as has_password
  from public.letters l
  where l.share_token = v_clean_token
    and l.status = 'sent'
  limit 1;
end;
$$;

revoke all on function public.get_shared_letter_by_token(text) from public;
grant execute on function public.get_shared_letter_by_token(text) to anon, authenticated;

-- Track uploaded private letter media objects strictly scoped to their authenticated uploader
create table if not exists public.letter_media_objects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  letter_id uuid null references public.letters (id) on delete set null,
  client_draft_key uuid null,
  media_kind text not null check (media_kind in ('photo', 'video', 'audio')),
  mime_type text not null check (
    mime_type in (
      'image/jpeg',
      'image/png',
      'image/webp',
      'video/mp4',
      'video/webm',
      'audio/webm',
      'audio/ogg',
      'audio/mp4',
      'audio/mpeg',
      'audio/wav'
    )
  ),
  byte_size bigint not null check (byte_size > 0),
  storage_path text not null unique check (char_length(storage_path) between 10 and 300),
  original_filename text null check (original_filename is null or char_length(original_filename) <= 180),
  sha256_hash text null check (sha256_hash is null or char_length(sha256_hash) = 64),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists letter_media_objects_user_letter_idx
  on public.letter_media_objects (user_id, letter_id);

create index if not exists letter_media_objects_user_draft_hash_idx
  on public.letter_media_objects (user_id, client_draft_key, sha256_hash);

alter table public.letter_media_objects enable row level security;

revoke all on public.letter_media_objects from anon;
revoke insert, update, delete on public.letter_media_objects from authenticated;
grant select, insert (
  id, letter_id, client_draft_key, media_kind, mime_type, byte_size, storage_path, original_filename, sha256_hash
), update (
  letter_id, client_draft_key
), delete on public.letter_media_objects to authenticated;

drop policy if exists "Authenticated senders manage own media objects" on public.letter_media_objects;
create policy "Authenticated senders manage own media objects"
  on public.letter_media_objects
  for all
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create or replace function public.preserve_letter_media_object_metadata()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.id = old.id;
  new.user_id = old.user_id;
  new.storage_path = old.storage_path;
  new.media_kind = old.media_kind;
  new.mime_type = old.mime_type;
  new.byte_size = old.byte_size;
  new.sha256_hash = old.sha256_hash;
  new.created_at = old.created_at;
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists on_letter_media_object_updated on public.letter_media_objects;
create trigger on_letter_media_object_updated
  before update on public.letter_media_objects
  for each row
  execute function public.preserve_letter_media_object_metadata();

-- Private Supabase Storage bucket for letter photos, videos, and voice recordings.
-- Bucket ceiling of 50 MB matches Supabase Free Plan single-object limit;
-- per-category limits (photo/audio/video) are enforced server-side via environment variables.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'letter-media',
  'letter-media',
  false,
  52428800,
  array[
    'image/jpeg',
    'image/png',
    'image/webp',
    'video/mp4',
    'video/webm',
    'audio/webm',
    'audio/ogg',
    'audio/mp4',
    'audio/mpeg',
    'audio/wav'
  ]
)
on conflict (id) do update
  set public = false,
      file_size_limit = 52428800,
      allowed_mime_types = array[
        'image/jpeg',
        'image/png',
        'image/webp',
        'video/mp4',
        'video/webm',
        'audio/webm',
        'audio/ogg',
        'audio/mp4',
        'audio/mpeg',
        'audio/wav'
      ];

-- Strict Storage RLS: authenticated users can only read/write/delete inside their own {auth.uid()}/... folder.
-- Anonymous recipients NEVER query storage directly; authorized playback streams via /api/letters/media/[id].
drop policy if exists "Letter media bucket owner read" on storage.objects;
create policy "Letter media bucket owner read"
  on storage.objects
  for select
  to authenticated
  using (
    bucket_id = 'letter-media'
    and auth.uid()::text = (storage.foldername(name))[1]
  );

drop policy if exists "Letter media bucket owner insert" on storage.objects;
create policy "Letter media bucket owner insert"
  on storage.objects
  for insert
  to authenticated
  with check (
    bucket_id = 'letter-media'
    and auth.uid()::text = (storage.foldername(name))[1]
  );

drop policy if exists "Letter media bucket owner update" on storage.objects;
create policy "Letter media bucket owner update"
  on storage.objects
  for update
  to authenticated
  using (
    bucket_id = 'letter-media'
    and auth.uid()::text = (storage.foldername(name))[1]
  )
  with check (
    bucket_id = 'letter-media'
    and auth.uid()::text = (storage.foldername(name))[1]
  );

drop policy if exists "Letter media bucket owner delete" on storage.objects;
create policy "Letter media bucket owner delete"
  on storage.objects
  for delete
  to authenticated
  using (
    bucket_id = 'letter-media'
    and auth.uid()::text = (storage.foldername(name))[1]
  );
