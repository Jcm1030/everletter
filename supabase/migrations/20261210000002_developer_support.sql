-- EVERLETTER Developer Support: Personal Maya QR pending submissions & developer-only verification

create table if not exists public.developer_accounts (
  user_id uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

alter table public.developer_accounts enable row level security;

revoke all on public.developer_accounts from anon;
revoke insert, update, delete on public.developer_accounts from authenticated;
grant select on public.developer_accounts to authenticated;

drop policy if exists "Authenticated user can view own developer membership" on public.developer_accounts;
create policy "Authenticated user can view own developer membership"
  on public.developer_accounts
  for select
  to authenticated
  using (auth.uid() = user_id);

create or replace function public.is_everletter_developer()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.developer_accounts da
    where da.user_id = auth.uid()
  );
$$;

revoke all on function public.is_everletter_developer() from public;
grant execute on function public.is_everletter_developer() to authenticated;

create table if not exists public.support_submissions (
  id uuid primary key default gen_random_uuid(),
  supporter_user_id uuid null default auth.uid() references auth.users (id) on delete set null,
  payment_channel text not null default 'maya_personal_qr' check (payment_channel = 'maya_personal_qr'),
  transaction_reference text null check (
    transaction_reference is null
    or char_length(transaction_reference) between 2 and 64
  ),
  amount_php numeric(10, 2) null check (
    amount_php is null
    or (amount_php > 0 and amount_php <= 1000000)
  ),
  supporter_note text null check (
    supporter_note is null
    or char_length(supporter_note) <= 280
  ),
  status text not null default 'PENDING' check (status in ('PENDING', 'CONFIRMED', 'REJECTED')),
  verification_note text null check (
    verification_note is null
    or char_length(verification_note) <= 280
  ),
  verified_by uuid null references auth.users (id) on delete set null,
  verified_at timestamptz null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.support_submissions enable row level security;

-- Lock down privileges: anonymous & normal users can ONLY insert pending records and can NEVER read or modify records
revoke all on public.support_submissions from anon;
revoke all on public.support_submissions from authenticated;

grant insert (
  transaction_reference,
  amount_php,
  supporter_note
) on public.support_submissions to anon, authenticated;

grant select, update (
  status,
  verification_note
) on public.support_submissions to authenticated;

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
  );

drop policy if exists "Only developer can view support submissions" on public.support_submissions;
create policy "Only developer can view support submissions"
  on public.support_submissions
  for select
  to authenticated
  using (public.is_everletter_developer());

drop policy if exists "Only developer can verify support submissions" on public.support_submissions;
create policy "Only developer can verify support submissions"
  on public.support_submissions
  for update
  to authenticated
  using (public.is_everletter_developer())
  with check (
    public.is_everletter_developer()
    and status in ('PENDING', 'CONFIRMED', 'REJECTED')
  );

-- Always force newly inserted records to PENDING regardless of caller input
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
  return new;
end;
$$;

drop trigger if exists on_support_submission_insert on public.support_submissions;
create trigger on_support_submission_insert
  before insert on public.support_submissions
  for each row
  execute function public.enforce_pending_support_submission();

-- Keep submission fields immutable and stamp verifier metadata when developer confirms or rejects
create or replace function public.stamp_support_verification()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.id = old.id;
  new.supporter_user_id = old.supporter_user_id;
  new.payment_channel = old.payment_channel;
  new.transaction_reference = old.transaction_reference;
  new.amount_php = old.amount_php;
  new.supporter_note = old.supporter_note;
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

drop trigger if exists on_support_submission_update on public.support_submissions;
create trigger on_support_submission_update
  before update on public.support_submissions
  for each row
  execute function public.stamp_support_verification();
