-- EVERLETTER Milestone 2/3 Foundation: Letters, Private Personal Templates, and Privacy-Gated Interaction Tracking

create table if not exists public.letters (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  share_token text not null unique check (char_length(share_token) between 12 and 128),
  occasion text not null default 'Romantic & Love' check (char_length(occasion) <= 80),
  creation_mode text not null default 'custom' check (creation_mode in ('preset', 'custom')),
  preset_slug text null check (preset_slug is null or char_length(preset_slug) <= 80),
  recipient_salutation text not null default 'Dearest,' check (char_length(recipient_salutation) <= 120),
  body text not null default '' check (char_length(body) <= 20000),
  closing_line text not null default 'Warmly,' check (char_length(closing_line) <= 120),
  sender_display_name text not null default 'Someone who cares' check (char_length(sender_display_name) <= 120),
  is_anonymous boolean not null default false,
  paper_tone text not null default 'ivory' check (paper_tone in ('ivory', 'blush', 'parchment', 'sage', 'midnight')),
  theme_config jsonb not null default '{}'::jsonb,
  interactive_elements jsonb not null default '[]'::jsonb,
  photos jsonb not null default '[]'::jsonb,
  media_items jsonb not null default '[]'::jsonb,
  music_provider text null check (music_provider in ('spotify', 'youtube')),
  music_url text null check (music_url is null or char_length(music_url) <= 500),
  track_interactions boolean not null default false,
  scheduled_at timestamptz null,
  expires_at timestamptz null,
  password_hash text null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.letters enable row level security;

revoke all on public.letters from anon;
revoke insert, update, delete on public.letters from authenticated;
grant select, insert (
  share_token, occasion, creation_mode, preset_slug, recipient_salutation, body,
  closing_line, sender_display_name, is_anonymous, paper_tone, theme_config,
  interactive_elements, photos, media_items, music_provider, music_url,
  track_interactions, scheduled_at, expires_at, password_hash
), update (
  occasion, creation_mode, preset_slug, recipient_salutation, body,
  closing_line, sender_display_name, is_anonymous, paper_tone, theme_config,
  interactive_elements, photos, media_items, music_provider, music_url,
  track_interactions, scheduled_at, expires_at, password_hash
), delete on public.letters to authenticated;

drop policy if exists "Senders can manage own letters" on public.letters;
create policy "Senders can manage own letters"
  on public.letters
  for all
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- Private reusable templates saved by authenticated users
create table if not exists public.personal_templates (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (char_length(trim(name)) between 1 and 100),
  occasion text not null default 'Romantic & Love' check (char_length(occasion) <= 80),
  creation_mode text not null default 'custom' check (creation_mode in ('preset', 'custom')),
  preset_slug text null check (preset_slug is null or char_length(preset_slug) <= 80),
  theme_config jsonb not null default '{}'::jsonb,
  letter_content jsonb not null default '{}'::jsonb,
  interactive_elements jsonb not null default '[]'::jsonb,
  media_items jsonb not null default '[]'::jsonb,
  music_provider text null check (music_provider in ('spotify', 'youtube')),
  music_url text null check (music_url is null or char_length(music_url) <= 500),
  track_interactions boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.personal_templates enable row level security;

revoke all on public.personal_templates from anon;
revoke insert, update on public.personal_templates from authenticated;
grant select, insert (
  name, occasion, creation_mode, preset_slug, theme_config, letter_content,
  interactive_elements, media_items, music_provider, music_url, track_interactions
), update (
  name, occasion, creation_mode, preset_slug, theme_config, letter_content,
  interactive_elements, media_items, music_provider, music_url, track_interactions
), delete on public.personal_templates to authenticated;

drop policy if exists "Users can manage own private templates" on public.personal_templates;
create policy "Users can manage own private templates"
  on public.personal_templates
  for all
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- Privacy-gated recipient interaction log (written via verified server API only when track_interactions = true)
create table if not exists public.letter_interactions (
  id uuid primary key default gen_random_uuid(),
  letter_id uuid not null references public.letters (id) on delete cascade,
  element_id text not null check (char_length(element_id) between 1 and 120),
  element_type text not null check (
    element_type in (
      'letter',
      'interactive_message',
      'question',
      'scratch_card',
      'flip_card',
      'blooming_flower',
      'gift',
      'treasure_hunt'
    )
  ),
  interaction_kind text not null check (char_length(interaction_kind) between 1 and 80),
  response_text text null check (response_text is null or char_length(response_text) <= 500),
  created_at timestamptz not null default now()
);

alter table public.letter_interactions enable row level security;

revoke all on public.letter_interactions from anon;
revoke insert, update, delete on public.letter_interactions from authenticated;
grant select on public.letter_interactions to authenticated;

drop policy if exists "Senders can view interactions for opted-in letters" on public.letter_interactions;
create policy "Senders can view interactions for opted-in letters"
  on public.letter_interactions
  for select
  to authenticated
  using (
    exists (
      select 1
      from public.letters l
      where l.id = letter_id
        and l.user_id = auth.uid()
        and l.track_interactions = true
    )
  );

-- Keep created_at/user_id immutable on updates (SECURITY INVOKER)
create or replace function public.preserve_owned_record_metadata()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.id = old.id;
  new.user_id = old.user_id;
  new.created_at = old.created_at;
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists on_letter_updated on public.letters;
create trigger on_letter_updated
  before update on public.letters
  for each row
  execute function public.preserve_owned_record_metadata();

drop trigger if exists on_personal_template_updated on public.personal_templates;
create trigger on_personal_template_updated
  before update on public.personal_templates
  for each row
  execute function public.preserve_owned_record_metadata();

-- Privacy-gated RPC for verified recipient interaction recording (only when track_interactions = true and unlocked)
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

revoke all on function public.record_letter_interaction(text, text, text, text, text) from public;
grant execute on function public.record_letter_interaction(text, text, text, text, text) to anon, authenticated;
