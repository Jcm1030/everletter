-- EVERLETTER Personal Maya Support & EVERLETTER Garden
-- Adds idempotent submission_key, optional EVERLETTER Garden display consent,
-- and a strictly scoped public garden_entries table containing ONLY display names
-- of verified supporters who gave explicit consent.

alter table public.support_submissions
  add column if not exists submission_key uuid null,
  add column if not exists show_in_garden boolean not null default false,
  add column if not exists garden_display_name text null;

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'support_submissions_garden_display_name_check'
  ) then
    alter table public.support_submissions
      add constraint support_submissions_garden_display_name_check
      check (
        garden_display_name is null
        or char_length(btrim(garden_display_name)) between 2 and 50
      );
  end if;
end $$;

create unique index if not exists support_submissions_submission_key_uidx
  on public.support_submissions (submission_key)
  where submission_key is not null;

-- Update column-level INSERT grants so anon/authenticated supporters can provide
-- submission_key, show_in_garden, and garden_display_name without reading any rows.
grant insert (
  submission_key,
  transaction_reference,
  amount_php,
  supporter_note,
  show_in_garden,
  garden_display_name
) on public.support_submissions to anon, authenticated;

drop policy if exists "Supporters can submit pending Maya support" on public.support_submissions;
create policy "Supporters can submit pending Maya support"
  on public.support_submissions
  for insert
  to anon, authenticated
  with check (
    status = 'PENDING'
    and payment_channel = 'maya_personal_qr'
    and verified_by is null
    and verified_at is null
    and (
      show_in_garden = false
      or (
        show_in_garden = true
        and garden_display_name is not null
        and char_length(btrim(garden_display_name)) between 2 and 50
      )
    )
  );

-- Enforce PENDING status & sanitize garden preference on insert
create or replace function public.enforce_pending_support_submission()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.payment_channel = 'maya_personal_qr';
  new.status = 'PENDING';
  new.verification_note = null;
  new.verified_by = null;
  new.verified_at = null;
  new.created_at = now();
  new.updated_at = now();

  if coalesce(new.show_in_garden, false) = true
     and new.garden_display_name is not null
     and char_length(btrim(new.garden_display_name)) between 2 and 50 then
    new.show_in_garden = true;
    new.garden_display_name = btrim(new.garden_display_name);
  else
    new.show_in_garden = false;
    new.garden_display_name = null;
  end if;

  return new;
end;
$$;

-- Keep supporter-submitted attributes immutable during developer verification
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

-- Public EVERLETTER Garden table: physically stores ONLY display_name + verified_at.
-- Never stores amounts, Maya details, references, emails, phone numbers, or private submissions.
create table if not exists public.garden_entries (
  id uuid primary key references public.support_submissions (id) on delete cascade,
  display_name text not null check (char_length(btrim(display_name)) between 2 and 50),
  verified_at timestamptz not null default now()
);

alter table public.garden_entries enable row level security;

revoke all on public.garden_entries from anon;
revoke all on public.garden_entries from authenticated;
grant select (id, display_name, verified_at) on public.garden_entries to anon, authenticated;

drop policy if exists "Public can view verified EVERLETTER Garden names" on public.garden_entries;
create policy "Public can view verified EVERLETTER Garden names"
  on public.garden_entries
  for select
  to anon, authenticated
  using (true);

create or replace function public.sync_everletter_garden_entry()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'DELETE' then
    delete from public.garden_entries where id = old.id;
    return old;
  end if;

  if new.status = 'CONFIRMED'
     and new.show_in_garden = true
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

drop trigger if exists on_support_submission_sync_garden on public.support_submissions;
create trigger on_support_submission_sync_garden
  after insert or update or delete on public.support_submissions
  for each row
  execute function public.sync_everletter_garden_entry();
