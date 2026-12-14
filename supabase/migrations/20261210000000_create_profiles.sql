-- EVERLETTER Foundation: Private user profiles with strict Row Level Security

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text null check (display_name is null or char_length(display_name) <= 100),
  preferred_locale text not null default 'en' check (preferred_locale in ('en', 'fil')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

-- Restrict table privileges so users cannot insert, delete, or alter immutable columns
revoke insert, delete, update on public.profiles from anon, authenticated;
grant select, update (display_name, preferred_locale) on public.profiles to authenticated;

-- Ownership-checked RLS policies (never trust user-editable metadata)
drop policy if exists "Users can view own profile" on public.profiles;
create policy "Users can view own profile"
  on public.profiles
  for select
  to authenticated
  using (auth.uid() = id);

drop policy if exists "Users can update own profile" on public.profiles;
create policy "Users can update own profile"
  on public.profiles
  for update
  to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- Automatic profile provisioning on auth.users insert
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, display_name)
  values (
    new.id,
    left(nullif(trim(coalesce(new.raw_user_meta_data ->> 'display_name', '')), ''), 100)
  );
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row
  execute function public.handle_new_user();

-- Keep created_at immutable and updated_at current on profile updates (SECURITY INVOKER)
create or replace function public.set_profile_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.id = old.id;
  new.created_at = old.created_at;
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists on_profile_updated on public.profiles;
create trigger on_profile_updated
  before update on public.profiles
  for each row
  execute function public.set_profile_updated_at();
