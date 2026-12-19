-- Fix on_letter_notification_updated trigger on public.letter_notifications.
-- Migration 20261215000000 bound on_letter_notification_updated to
-- preserve_owned_record_metadata(), which assigns NEW.user_id = OLD.user_id,
-- even though public.letter_notifications does not have a user_id column.

create or replace function public.set_letter_notification_updated_at()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  new.id = old.id;
  new.letter_id = old.letter_id;
  new.delivery_cycle = old.delivery_cycle;
  new.event_type = old.event_type;
  new.created_at = old.created_at;
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists on_letter_notification_updated on public.letter_notifications;
create trigger on_letter_notification_updated
  before update on public.letter_notifications
  for each row
  execute function public.set_letter_notification_updated_at();
