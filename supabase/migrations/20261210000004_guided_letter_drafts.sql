-- EVERLETTER Guided Step-by-Step Creation: Draft persistence, active stage tracking,
-- deduplicated client_draft_key, and delivery notification preference.

alter table public.letters
  add column if not exists status text not null default 'sent',
  add column if not exists wizard_step smallint not null default 1,
  add column if not exists client_draft_key uuid null,
  add column if not exists occasion_slug text not null default 'romantic-love',
  add column if not exists recipient_name text not null default '',
  add column if not exists notify_on_open boolean not null default false,
  add column if not exists sent_at timestamptz null;

do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'letters_status_check'
  ) then
    alter table public.letters
      add constraint letters_status_check check (status in ('draft', 'sent'));
  end if;

  if not exists (
    select 1 from pg_constraint where conname = 'letters_wizard_step_check'
  ) then
    alter table public.letters
      add constraint letters_wizard_step_check check (wizard_step between 1 and 7);
  end if;

  if not exists (
    select 1 from pg_constraint where conname = 'letters_occasion_slug_check'
  ) then
    alter table public.letters
      add constraint letters_occasion_slug_check check (char_length(occasion_slug) <= 80);
  end if;

  if not exists (
    select 1 from pg_constraint where conname = 'letters_recipient_name_check'
  ) then
    alter table public.letters
      add constraint letters_recipient_name_check check (char_length(recipient_name) <= 120);
  end if;
end $$;

-- Prevent duplicate drafts for the same authenticated sender & client_draft_key
create unique index if not exists letters_user_client_draft_key_uidx
  on public.letters (user_id, client_draft_key)
  where client_draft_key is not null;

-- Update column-level privileges for authenticated letter owners
grant select, insert (
  share_token, status, wizard_step, client_draft_key, occasion_slug,
  occasion, creation_mode, preset_slug, recipient_name, recipient_salutation, body,
  closing_line, sender_display_name, is_anonymous, paper_tone, theme_config,
  interactive_elements, photos, media_items, music_provider, music_url,
  track_interactions, notify_on_open, scheduled_at, expires_at, password_hash, sent_at
), update (
  share_token, status, wizard_step, occasion_slug,
  occasion, creation_mode, preset_slug, recipient_name, recipient_salutation, body,
  closing_line, sender_display_name, is_anonymous, paper_tone, theme_config,
  interactive_elements, photos, media_items, music_provider, music_url,
  track_interactions, notify_on_open, scheduled_at, expires_at, password_hash, sent_at
), delete on public.letters to authenticated;

-- Never allow recording interactions against unpublished drafts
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
