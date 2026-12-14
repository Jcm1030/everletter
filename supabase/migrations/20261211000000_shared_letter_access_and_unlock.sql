-- EVERLETTER Production Release: Shared Letter Lookup Index & Privacy-Gated RPC Fallback
-- Ensures sent letters can be safely resolved via share_token without exposing drafts,
-- user_id, password_hash, scheduled future content, or expired letters to anonymous callers.

create index if not exists letters_share_token_sent_idx
  on public.letters (share_token)
  where status = 'sent';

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
