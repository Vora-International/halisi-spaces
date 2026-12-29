-- Who works for Halisi. Only these people can add or change anything. Edited by hand, never from the site.
create schema if not exists private;
revoke all on schema private from public, anon;
grant usage on schema private to authenticated;

create table private.staff (
  email text primary key check (email = lower(email)),
  name text not null default '',
  added_at timestamptz not null default now()
);
alter table private.staff enable row level security;

create function private.is_staff() returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from auth.users u join private.staff s on s.email = lower(u.email)
    where u.id = (select auth.uid()) and u.email_confirmed_at is not null
  )
$$;
revoke all on function private.is_staff() from public, anon;
grant execute on function private.is_staff() to authenticated;

create sequence public.space_number start 201;

create table public.spaces (
  id text primary key default ('HS-' || lpad(nextval('public.space_number')::text, 4, '0')) check (id ~ '^HS-[0-9]{4,}$'),
  type text not null check (type in ('Office', 'Godown', 'Shop')),
  area text not null check (char_length(area) between 2 and 60),
  size integer not null check (size between 20 and 5000000),
  rent integer not null check (rent between 1000 and 500000000),
  service integer not null default 0 check (service between 0 and 500000000),
  was integer check (was > 0),
  power text not null default 'Single phase' check (power in ('Single phase', '3-phase')),
  bays smallint not null default 0 check (bays between 0 and 200),
  parking smallint not null default 0 check (parking between 0 and 5000),
  ceiling numeric(4,1) not null default 2.9 check (ceiling between 1.5 and 60),
  free date,
  allowed_use text not null default 'Commercial' check (char_length(allowed_use) <= 60),
  tenure text not null default 'Leasehold' check (tenure in ('Leasehold', 'Freehold')),
  about text not null default '' check (char_length(about) <= 600),
  photos text[] not null default '{}' check (cardinality(photos) <= 12),
  docs_on date,
  search_on date,
  visit_on date,
  status text not null default 'draft' check (status in ('draft', 'live', 'let')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  -- the site promises three checks and real photos, so nothing goes live without them
  constraint live_means_checked check (
    status <> 'live' or (docs_on is not null and search_on is not null and visit_on is not null and cardinality(photos) > 0)
  )
);
alter table public.spaces enable row level security;

-- never shown on the site
create table public.space_private (
  space_id text primary key references public.spaces(id) on delete cascade,
  owner_name text not null default '' check (char_length(owner_name) <= 120),
  owner_phone text not null default '' check (char_length(owner_phone) <= 30),
  note text not null default '' check (char_length(note) <= 1000),
  updated_at timestamptz not null default now()
);
alter table public.space_private enable row level security;

create function private.touch() returns trigger language plpgsql set search_path = ''
as $$ begin new.updated_at = now(); return new; end $$;
create trigger touch before update on public.spaces for each row execute function private.touch();
create trigger touch before update on public.space_private for each row execute function private.touch();

create policy "anyone sees live spaces seen in the last 90 days" on public.spaces
  for select to anon using (status = 'live' and visit_on >= current_date - 90);
create policy "signed in people see live spaces, staff see all" on public.spaces
  for select to authenticated using ((status = 'live' and visit_on >= current_date - 90) or (select private.is_staff()));
create policy "staff add" on public.spaces for insert to authenticated with check ((select private.is_staff()));
create policy "staff change" on public.spaces for update to authenticated using ((select private.is_staff())) with check ((select private.is_staff()));
create policy "staff delete" on public.spaces for delete to authenticated using ((select private.is_staff()));
create policy "staff only" on public.space_private for all to authenticated using ((select private.is_staff())) with check ((select private.is_staff()));

revoke all on public.spaces, public.space_private from anon, authenticated;
grant select on public.spaces to anon;
grant select, insert, update, delete on public.spaces, public.space_private to authenticated;
revoke all on sequence public.space_number from anon;
grant usage on sequence public.space_number to authenticated;

-- lets the page ask "am I staff?" after signing in
create function public.am_staff() returns boolean language sql stable security invoker set search_path = ''
as $$ select private.is_staff() $$;
revoke all on function public.am_staff() from public, anon;
grant execute on function public.am_staff() to authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('photos', 'photos', true, 3145728, array['image/webp', 'image/jpeg']);
create policy "staff see photos" on storage.objects for select to authenticated using (bucket_id = 'photos' and (select private.is_staff()));
create policy "staff add photos" on storage.objects for insert to authenticated with check (bucket_id = 'photos' and (select private.is_staff()));
create policy "staff delete photos" on storage.objects for delete to authenticated using (bucket_id = 'photos' and (select private.is_staff()));

-- then add each person by hand: insert into private.staff (email, name) values ('someone@example.com', 'Name');
