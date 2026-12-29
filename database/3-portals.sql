-- The owner, admin and team portals, and requests from the site.
-- Rule: admins read and write tables. Owners and the team reach nothing directly: they call owner_* and team_*,
-- and those hand out only their own rows. Visitors may ask, and be counted. Nothing else.

-- ---------- people ----------
alter table private.staff add column role text not null default 'admin' check (role in ('admin', 'team'));

create table public.owners (
  id uuid primary key default gen_random_uuid(),
  user_id uuid unique references auth.users(id) on delete set null,
  name text not null default '' check (char_length(name) <= 120),
  phone text not null default '' check (char_length(phone) <= 30),
  email text unique check (email = lower(email) and char_length(email) <= 160),
  shut date[] not null default '{}' check (cardinality(shut) <= 400),
  created_at timestamptz not null default now()
);

-- a private link that lets one person choose a password. Only a fingerprint of it is kept
create table private.invites (
  hash text primary key,
  kind text not null check (kind in ('owner', 'admin', 'team')),
  email text not null,
  name text not null default '',
  expires_at timestamptz not null default now() + interval '7 days',
  used_at timestamptz
);
alter table private.invites enable row level security;

create function private.today() returns date language sql stable set search_path = '' as $$ select (now() at time zone 'Africa/Nairobi')::date $$;

create function private.my_staff() returns private.staff language sql stable security definer set search_path = '' as $$
  select s from auth.users u join private.staff s on s.email = lower(u.email)
  where u.id = (select auth.uid()) and u.email_confirmed_at is not null
$$;
create function private.is_admin() returns boolean language sql stable security definer set search_path = '' as $$
  select coalesce((private.my_staff()).role = 'admin', false)
$$;
create function private.my_owner() returns uuid language sql stable security definer set search_path = '' as $$
  select id from public.owners where user_id = (select auth.uid())
$$;
revoke all on function private.today(), private.my_staff(), private.is_admin(), private.my_owner() from public, anon;
grant execute on function private.today(), private.is_admin(), private.my_owner() to authenticated;

create function public.whoami() returns jsonb language sql stable security definer set search_path = '' as $$
  select case
    when (private.my_staff()).email is not null then jsonb_build_object('role', (private.my_staff()).role, 'name', (private.my_staff()).name, 'email', (private.my_staff()).email)
    when private.my_owner() is not null then (select jsonb_build_object('role', 'owner', 'name', name, 'email', email) from public.owners where id = private.my_owner())
    else jsonb_build_object('role', null) end
$$;

-- ---------- spaces: where each one is in the checks, and more facts ----------
alter table public.spaces
  add column step text not null default 'docs' check (step in ('docs', 'search', 'visit', 'done', 'failed')),
  add column closed date[] not null default '{}',
  add column backup text not null default '' check (char_length(backup) <= 60),
  add column water text not null default '' check (char_length(water) <= 60),
  add column internet text not null default '' check (char_length(internet) <= 60),
  add column security text not null default '' check (char_length(security) <= 60),
  add column trucks text not null default '' check (char_length(trucks) <= 60),
  add column floor_load text not null default '' check (char_length(floor_load) <= 60),
  add column lease text not null default '' check (char_length(lease) <= 60),
  add column deposit text not null default '' check (char_length(deposit) <= 60),
  add column rise text not null default '' check (char_length(rise) <= 60),
  add column vat text not null default '' check (vat in ('', 'Added to the rent', 'Included', 'Not charged'));
update public.spaces set step = 'done' where status in ('live', 'let');

create function private.keep_step() returns trigger language plpgsql set search_path = '' as $$
begin
  if new.status in ('live', 'let') then new.step = 'done';
  elsif new.step in ('docs', 'search', 'visit') then
    new.step = case when new.docs_on is null then 'docs' when new.search_on is null then 'search' else 'visit' end;
  end if;
  return new;
end $$;
create trigger keep_step before insert or update on public.spaces for each row execute function private.keep_step();

-- who owns it, who goes there, and what was said. One line for every space
create table public.space_work (
  space_id text primary key references public.spaces(id) on delete cascade,
  owner_id uuid references public.owners(id) on delete set null,
  staff text references private.staff(email) on update cascade on delete set null,
  say text not null default '' check (char_length(say) <= 400),
  land_ok boolean not null default false
);
create index on public.space_work (owner_id);
create index on public.space_work (staff);
create function private.add_work() returns trigger language plpgsql security definer set search_path = '' as $$
begin insert into public.space_work (space_id) values (new.id) on conflict do nothing; return new; end $$;
create trigger add_work after insert on public.spaces for each row execute function private.add_work();
insert into public.space_work (space_id) select id from public.spaces on conflict do nothing;

-- days an owner cannot open are copied to the space, so a visitor is not offered them
create function private.copy_shut() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if tg_table_name = 'owners' then
    update public.spaces s set closed = new.shut from public.space_work w where w.space_id = s.id and w.owner_id = new.id;
  else
    update public.spaces set closed = coalesce((select shut from public.owners where id = new.owner_id), '{}') where id = new.space_id;
  end if;
  return new;
end $$;
create trigger copy_shut after update of shut on public.owners for each row execute function private.copy_shut();
create trigger copy_shut after update of owner_id on public.space_work for each row execute function private.copy_shut();

-- ---------- what happens ----------
create table public.requests (
  id text primary key default 'r' || replace(gen_random_uuid()::text, '-', ''),
  kind text not null default 'visit' check (kind in ('visit', 'need', 'list')),
  space_id text references public.spaces(id) on delete set null,
  about text not null default '' check (char_length(about) <= 200),
  name text not null check (char_length(name) between 1 and 120),
  company text not null default '' check (char_length(company) <= 120),
  phone text not null check (char_length(phone) <= 30),
  day text not null default '' check (char_length(day) <= 60),
  time text check (time ~ '^[0-2][0-9]:[0-5][0-9]$'),
  more jsonb not null default '{}' check (pg_column_size(more) <= 4000),
  status text not null default 'new' check (status in ('new', 'yes', 'no', 'done', 'missed')),
  staff text references private.staff(email) on update cascade on delete set null,
  said text not null default '' check (char_length(said) <= 300),
  at date not null default private.today(),
  created_at timestamptz not null default now()
);
create index on public.requests (space_id);
create index on public.requests (staff);
create index on public.requests (created_at desc);

create table public.papers (
  id text primary key check (char_length(id) between 2 and 60),
  space_id text not null references public.spaces(id) on delete cascade,
  name text not null check (char_length(name) <= 60),
  by text not null default 'Halisi' check (by in ('Halisi', 'Owner')),
  at date not null default private.today(),
  wait boolean not null default false,
  "set" jsonb,
  body jsonb not null check (pg_column_size(body) <= 60000),
  sign jsonb,
  signed_by uuid,
  signed_at timestamptz,
  created_at timestamptz not null default now()
);
create index on public.papers (space_id);
-- a signed paper never changes again, whoever asks
create function private.keep_signed() returns trigger language plpgsql set search_path = '' as $$
begin
  if old.sign is not null then raise exception 'A signed paper cannot be changed.' using errcode = '42501'; end if;
  return case when tg_op = 'DELETE' then old else new end;
end $$;
create trigger keep_signed before update or delete on public.papers for each row execute function private.keep_signed();

create table public.offers (
  id text primary key check (char_length(id) between 2 and 60),
  space_id text not null references public.spaces(id) on delete cascade,
  request_id text references public.requests(id) on delete set null,
  rent integer not null check (rent between 1000 and 500000000),
  years smallint not null check (years between 1 and 30),
  status text not null default 'open' check (status in ('open', 'accepted', 'declined', 'counter')),
  want integer check (want between 1000 and 500000000),
  created_at timestamptz not null default now()
);
create index on public.offers (space_id);
create index on public.offers (request_id);

create table public.files (
  id uuid primary key,
  owner_id uuid not null references public.owners(id) on delete cascade,
  kind text not null check (char_length(kind) <= 40),
  name text not null check (char_length(name) <= 120),
  size integer not null check (size between 0 and 15000000),
  at date not null default private.today()
);
create index on public.files (owner_id);

create table public.feed (
  id bigint generated always as identity primary key,
  kind text not null check (char_length(kind) <= 12),
  text text not null check (char_length(text) <= 300),
  space_id text references public.spaces(id) on delete cascade,
  at timestamptz not null default now()
);
create index on public.feed (space_id);

-- plain counts, with no person in them
create table public.opens (
  space_id text not null references public.spaces(id) on delete cascade,
  day date not null default private.today(),
  n integer not null default 1,
  primary key (space_id, day)
);
create table public.searches (
  type text not null,
  area text not null,
  day date not null default private.today(),
  n integer not null default 1,
  primary key (type, area, day)
);

do $$ declare t text; begin
  foreach t in array array['owners', 'space_work', 'requests', 'papers', 'offers', 'files', 'feed', 'opens', 'searches'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
    execute format('create policy "admins only" on public.%I for all to authenticated using ((select private.is_admin())) with check ((select private.is_admin()))', t);
  end loop;
end $$;
-- not even an admin signs for an owner
create policy "only the owner signs" on public.papers as restrictive for all to authenticated using (true) with check (sign is null);

-- the first rules let everyone on the team change spaces. Now it is admins; the team uses team_do
drop policy "signed in people see live spaces, staff see all" on public.spaces;
drop policy "staff add" on public.spaces;
drop policy "staff change" on public.spaces;
drop policy "staff delete" on public.spaces;
drop policy "staff only" on public.space_private;
drop policy "staff delete photos" on storage.objects;
create policy "signed in people see live spaces, admins see all" on public.spaces for select to authenticated using ((status = 'live' and visit_on >= current_date - 90) or (select private.is_admin()));
create policy "admins add" on public.spaces for insert to authenticated with check ((select private.is_admin()));
create policy "admins change" on public.spaces for update to authenticated using ((select private.is_admin())) with check ((select private.is_admin()));
create policy "admins delete" on public.spaces for delete to authenticated using ((select private.is_admin()));
create policy "admins only" on public.space_private for all to authenticated using ((select private.is_admin())) with check ((select private.is_admin()));
create policy "admins delete photos" on storage.objects for delete to authenticated using (bucket_id = 'photos' and (select private.is_admin()));

-- an owner's own papers: a closed box. Each owner has a folder, only they and the admins open it
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('papers', 'papers', false, 15728640, array['application/pdf', 'image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif']);
create policy "owners add their papers" on storage.objects for insert to authenticated
  with check (bucket_id = 'papers' and (storage.foldername(name))[1] = (select private.my_owner())::text);
create policy "owners and admins open papers" on storage.objects for select to authenticated
  using (bucket_id = 'papers' and ((storage.foldername(name))[1] = (select private.my_owner())::text or (select private.is_admin())));
create policy "owners remove their papers" on storage.objects for delete to authenticated
  using (bucket_id = 'papers' and (storage.foldername(name))[1] = (select private.my_owner())::text);

-- ---------- visitors ----------
create function public.ask(kind text, space text, name text, company text, phone text, day text, more jsonb) returns boolean
language plpgsql security definer set search_path = '' as $$
#variable_conflict use_column
declare tel text := regexp_replace(coalesce(phone, ''), '[\s-]', '', 'g'); sid text;
begin
  if kind not in ('visit', 'need', 'list') or btrim(coalesce(name, '')) = '' or tel !~ '^(\+?254|0)[17][0-9]{8}$' then
    raise exception 'Check the name and the phone number.' using errcode = '22023';
  end if;
  tel := '+254' || right(tel, 9);
  if (select count(*) from public.requests r where r.phone = tel and r.created_at > now() - interval '1 day') >= 6
    or (select count(*) from public.requests r where r.created_at > now() - interval '1 hour') >= 150 then
    raise exception 'Too many requests. Please use WhatsApp.' using errcode = '53400';
  end if;
  select s.id into sid from public.spaces s where s.id = space and s.status = 'live';
  insert into public.requests (kind, space_id, about, name, company, phone, day, more)
  values (kind, sid, case when sid is null and space is not null then 'Sample ' || left(space, 20) else '' end,
    left(btrim(name), 120), left(btrim(coalesce(company, '')), 120), tel, left(coalesce(day, ''), 60), coalesce(more, '{}'));
  insert into public.feed (kind, text, space_id) values (
    case kind when 'visit' then 'day' when 'need' then 'eye' else 'build' end,
    left(btrim(name), 60) || case kind when 'visit' then ' asked to visit' when 'need' then ' is looking for a space' else ' asked to be listed' end, sid);
  return true;
end $$;
create function public.seen(space text) returns void language sql security definer set search_path = '' as $$
  insert into public.opens as o (space_id) select id from public.spaces where id = space and status = 'live'
  on conflict (space_id, day) do update set n = least(o.n + 1, 100000)
$$;
create function public.searched(type text, area text) returns void language sql security definer set search_path = '' as $$
  insert into public.searches as s (type, area)
  select case when type in ('Office', 'Godown', 'Shop') then type else '' end, left(btrim(coalesce(area, '')), 40)
  where (select count(*) from public.searches where day = private.today()) < 2000
  on conflict (type, area, day) do update set n = least(s.n + 1, 100000)
$$;

-- ---------- admins ----------
create function private.admins() returns void language plpgsql stable set search_path = '' as $$
begin if not private.is_admin() then raise exception 'Only an admin may do this.' using errcode = '42501'; end if; end $$;
revoke all on function private.admins() from public, anon;
grant execute on function private.admins() to authenticated;

create function public.admin_home() returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  perform private.admins();
  return jsonb_build_object(
    'spaces', (select coalesce(jsonb_agg(to_jsonb(s) || (to_jsonb(w) - 'space_id') order by s.created_at desc), '[]') from public.spaces s join public.space_work w on w.space_id = s.id),
    'requests', (select coalesce(jsonb_agg(to_jsonb(r) order by r.created_at desc), '[]') from (select * from public.requests order by created_at desc limit 500) r),
    'papers', (select coalesce(jsonb_agg(to_jsonb(p) order by p.created_at desc), '[]') from public.papers p),
    'offers', (select coalesce(jsonb_agg(to_jsonb(o) order by o.created_at desc), '[]') from public.offers o),
    'files', (select coalesce(jsonb_agg(to_jsonb(f)), '[]') from public.files f),
    'feed', (select coalesce(jsonb_agg(to_jsonb(f) order by f.at desc), '[]') from (select * from public.feed order by at desc limit 60) f),
    'opens', (select coalesce(jsonb_agg(to_jsonb(o)), '[]') from public.opens o where o.day > private.today() - 14),
    'searches', (select coalesce(jsonb_agg(x), '[]') from (select type, area, sum(n) n from public.searches where day > private.today() - 30 group by 1, 2 order by 3 desc limit 12) x),
    'owners', (select coalesce(jsonb_agg(jsonb_build_object('id', id, 'name', name, 'phone', phone, 'email', email, 'in', user_id is not null) order by name), '[]') from public.owners),
    'staff', (select coalesce(jsonb_agg(jsonb_build_object('email', s.email, 'name', s.name, 'role', s.role, 'in', exists (select 1 from auth.users u where lower(u.email) = s.email)) order by s.added_at), '[]') from private.staff s));
end $$;

-- makes the private link for one person. Asking again makes a new link and stops the old one
create function public.invite(kind text, email text, name text, phone text default '', owner uuid default null) returns text
language plpgsql security definer set search_path = '' as $$
#variable_conflict use_column
declare mail text := lower(btrim(email)); token text := replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');
begin
  perform private.admins();
  if mail !~ '^[^\s@]+@[^\s@]+\.[^\s@]+$' or kind not in ('owner', 'admin', 'team') then raise exception 'That email does not look right.' using errcode = '22023'; end if;
  if kind = 'owner' then
    if exists (select 1 from private.staff s where s.email = mail) then raise exception 'That email belongs to someone on the team.' using errcode = '22023'; end if;
    if owner is not null then
      -- a new email means a new sign-in; the old one stops
      update public.owners o set email = mail, name = coalesce(nullif(btrim(invite.name), ''), o.name), user_id = case when o.email = mail then o.user_id end where o.id = owner;
    else
      insert into public.owners (email, name, phone) values (mail, coalesce(btrim(invite.name), ''), coalesce(invite.phone, ''))
      on conflict (email) do update set name = coalesce(nullif(excluded.name, ''), public.owners.name), phone = coalesce(nullif(excluded.phone, ''), public.owners.phone);
    end if;
  else
    if exists (select 1 from public.owners o where o.email = mail) then raise exception 'That email belongs to an owner.' using errcode = '22023'; end if;
    if mail = (private.my_staff()).email and kind <> 'admin' then raise exception 'You cannot take yourself off the admins.' using errcode = '22023'; end if;
    insert into private.staff (email, name, role) values (mail, coalesce(btrim(invite.name), ''), kind)
    on conflict (email) do update set name = coalesce(nullif(excluded.name, ''), private.staff.name), role = excluded.role;
  end if;
  delete from private.invites i where i.email = mail;
  insert into private.invites (hash, kind, email, name) values (encode(sha256(convert_to(token, 'UTF8')), 'hex'), kind, mail, coalesce(btrim(invite.name), ''));
  return token;
end $$;
create function public.remove_staff(email text) returns void language plpgsql security definer set search_path = '' as $$
#variable_conflict use_column
begin
  perform private.admins();
  if lower(email) = (private.my_staff()).email then raise exception 'You cannot remove yourself.' using errcode = '22023'; end if;
  delete from private.staff s where s.email = lower(remove_staff.email);
  delete from private.invites i where i.email = lower(remove_staff.email);
end $$;
-- turns "please list my space" into a space with its owner
create function public.take_listing(req text) returns text language plpgsql security definer set search_path = '' as $$
#variable_conflict use_column
declare r public.requests; o uuid; sid text;
begin
  perform private.admins();
  select * into r from public.requests where id = req and kind = 'list' for update;
  if r.id is null or r.space_id is not null then raise exception 'That one is already added.' using errcode = '22023'; end if;
  select id into o from public.owners where phone = r.phone limit 1;
  if o is null then insert into public.owners (name, phone) values (r.name, r.phone) returning id into o; end if;
  insert into public.spaces (type, area, size, rent, service, power, tenure)
  values (r.more ->> 'type', r.more ->> 'area', (r.more ->> 'size')::int, (r.more ->> 'rent')::int, coalesce((r.more ->> 'service')::int, 0), r.more ->> 'power', 'Leasehold') returning id into sid;
  update public.space_work set owner_id = o, say = 'Papers to collect.' where space_id = sid;
  insert into public.space_private (space_id, owner_name, owner_phone) values (sid, r.name, r.phone);
  update public.requests set space_id = sid, status = 'done' where id = req;
  return sid;
end $$;

-- ---------- owners ----------
create function public.owner_home() returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare me uuid := private.my_owner();
begin
  if me is null then raise exception 'This page is for owners.' using errcode = '42501'; end if;
  return (with mine as (select s.*, w.say, w.land_ok from public.spaces s join public.space_work w on w.space_id = s.id where w.owner_id = me)
    select jsonb_build_object(
      'me', (select jsonb_build_object('id', id, 'name', name, 'phone', phone, 'email', email, 'shut', shut) from public.owners where id = me),
      'spaces', (select coalesce(jsonb_agg((to_jsonb(m) - 'say') || jsonb_build_object('say', case when m.step = 'failed' then m.say else '' end) order by m.created_at desc), '[]') from mine m),
      -- the visitor's phone stays with Halisi
      'requests', (select coalesce(jsonb_agg(jsonb_build_object('id', r.id, 'kind', r.kind, 'space_id', r.space_id, 'name', r.name, 'company', r.company, 'day', r.day, 'time', r.time, 'status', r.status, 'said', r.said, 'at', r.at) order by r.created_at desc), '[]') from public.requests r where r.kind = 'visit' and r.space_id in (select id from mine)),
      'papers', (select coalesce(jsonb_agg(to_jsonb(p) - 'signed_by' order by p.created_at desc), '[]') from public.papers p where p.space_id in (select id from mine)),
      'offers', (select coalesce(jsonb_agg(to_jsonb(o) order by o.created_at desc), '[]') from public.offers o where o.space_id in (select id from mine)),
      'files', (select coalesce(jsonb_agg(to_jsonb(f) order by f.at desc), '[]') from public.files f where f.owner_id = me),
      'opens', (select coalesce(jsonb_agg(to_jsonb(o)), '[]') from public.opens o where o.day > private.today() - 14 and o.space_id in (select id from mine))));
end $$;

-- changes the owner and Halisi agreed: only these five, and only through here
create function private.apply(sid text, d jsonb) returns void language sql security definer set search_path = '' as $$
  update public.spaces s set
    was = case when d ? 'rent' and (d ->> 'rent')::int < s.rent then s.rent when d ? 'rent' and (d ->> 'rent')::int > s.rent then null else s.was end,
    rent = coalesce((d ->> 'rent')::int, s.rent),
    service = case when d ? 'service' then coalesce((d ->> 'service')::int, 0) else s.service end,
    parking = case when d ? 'parking' then coalesce((d ->> 'parking')::smallint, 0) else s.parking end,
    free = case when d ? 'free' then nullif(d ->> 'free', '')::date else s.free end,
    about = case when d ? 'desc' then left(d ->> 'desc', 600) else s.about end
  where s.id = sid
$$;
revoke all on function private.apply(text, jsonb) from public, anon, authenticated;

create function public.owner_do(what text, id text, d jsonb) returns void language plpgsql security definer set search_path = '' as $$
#variable_conflict use_column
declare me uuid := private.my_owner(); sid text; p public.papers; s public.spaces; signed boolean;
begin
  if me is null then raise exception 'This page is for owners.' using errcode = '42501'; end if;
  if what = 'me' then
    update public.owners o set name = left(btrim(d ->> 'name'), 120), phone = left(btrim(d ->> 'phone'), 30) where o.id = me;
    return;
  elsif what = 'shut' then
    update public.owners o set shut = coalesce((select array_agg(distinct x::date) from jsonb_array_elements_text(d -> 'shut') x where x::date >= private.today() - 31), '{}') where o.id = me;
    return;
  elsif what = 'file' then
    if (select count(*) from public.files f where f.owner_id = me) >= 200 then raise exception 'That is a lot of files. Remove some first.' using errcode = '22023'; end if;
    insert into public.files (id, owner_id, kind, name, size) values (owner_do.id::uuid, me, left(d ->> 'kind', 40), left(d ->> 'name', 120), (d ->> 'size')::int);
    return;
  elsif what = 'unfile' then
    delete from public.files f where f.id = owner_do.id::uuid and f.owner_id = me;
    return;
  end if;

  -- everything below is about one space, and it must be theirs
  sid := case
    when what in ('edit', 'land', 'again', 'amend') then owner_do.id
    when what = 'answer' then (select r.space_id from public.requests r where r.id = owner_do.id and r.kind = 'visit')
    when what = 'offer' then (select o.space_id from public.offers o where o.id = owner_do.id)
    when what in ('sign', 'drop') then (select q.space_id from public.papers q where q.id = owner_do.id) end;
  select x.* into s from public.spaces x join public.space_work w on w.space_id = x.id where x.id = sid and w.owner_id = me for update of x;
  if s.id is null then raise exception 'That is not yours to change.' using errcode = '42501'; end if;
  signed := exists (select 1 from public.papers q where q.space_id = sid and q.name = 'Listing agreement' and q.sign is not null);

  if what = 'edit' then
    if d ? 'off' and s.step = 'done' and s.status in ('live', 'let') then
      update public.spaces x set status = case when (d ->> 'off')::boolean then 'let' else 'live' end where x.id = sid;
    end if;
    if (d - 'off') <> '{}'::jsonb then
      if signed then raise exception 'You signed the agreement, so ask to amend it.' using errcode = '42501'; end if;
      perform private.apply(sid, d);
      -- an agreement that waits for a signature follows the new details
      select x.* into s from public.spaces x where x.id = sid;
      update public.papers q set body = jsonb_set(q.body, '{agreed}', (
        select coalesce(jsonb_agg(case e ->> 0
          when 'Rent asked' then jsonb_build_array('Rent asked', 'KSh ' || to_char(s.rent, 'FM999,999,999') || ' a month')
          when 'Service charge' then jsonb_build_array('Service charge', case when s.service > 0 then 'KSh ' || to_char(s.service, 'FM999,999,999') || ' a month' else 'None' end)
          when 'Free from' then jsonb_build_array('Free from', case when s.free is null then 'Now' else to_char(s.free, 'FMDD Mon YYYY') end)
          else e end), '[]') from jsonb_array_elements(q.body -> 'agreed') e))
      where q.space_id = sid and q.sign is null and jsonb_typeof(q.body -> 'agreed') = 'array' and jsonb_typeof(q.body -> 'changes') is distinct from 'array';
    end if;
  elsif what = 'land' then
    update public.space_work w set land_ok = true where w.space_id = sid;
  elsif what = 'again' then
    if s.step <> 'failed' then raise exception 'That one is already with us.' using errcode = '22023'; end if;
    update public.spaces x set step = 'docs', docs_on = null, search_on = null, visit_on = null where x.id = sid;
    update public.space_work w set land_ok = false, say = 'Sent again by the owner.' where w.space_id = sid;
  elsif what = 'answer' then
    if d ->> 'status' not in ('yes', 'no', 'new') then raise exception 'Not possible.' using errcode = '22023'; end if;
    update public.requests r set status = d ->> 'status', day = coalesce(left(d ->> 'day', 60), r.day), time = coalesce(d ->> 'time', r.time)
    where r.id = owner_do.id and r.status in ('new', 'yes', 'no');
    if not found then raise exception 'That visit is already finished.' using errcode = '22023'; end if;
  elsif what = 'offer' then
    if d ->> 'status' = 'counter' and (d ->> 'want') is null then raise exception 'Say the rent you want.' using errcode = '22023'; end if;
    update public.offers o set status = d ->> 'status', want = (d ->> 'want')::int where o.id = owner_do.id;
  elsif what = 'amend' then
    if not signed then raise exception 'Nothing is signed yet, so just edit it.' using errcode = '22023'; end if;
    delete from public.papers q where q.space_id = sid and q.sign is null and jsonb_typeof(q.body -> 'changes') = 'array';
    insert into public.papers (id, space_id, name, by, wait, "set", body)
    values (d ->> 'id', sid, 'Amendment ' || (1 + (select count(*) from public.papers q where q.space_id = sid and q.name like 'Amendment%')), 'Owner', true,
      (select jsonb_object_agg(k, v) from jsonb_each(d -> 'set') e(k, v) where k in ('rent', 'service', 'free', 'parking', 'desc')), d -> 'body');
  elsif what = 'drop' then
    delete from public.papers q where q.id = owner_do.id and q.by = 'Owner' and q.wait;
  elsif what = 'sign' then
    select * into p from public.papers q where q.id = owner_do.id for update;
    if p.sign is not null or p.wait then raise exception 'That paper cannot be signed now.' using errcode = '22023'; end if;
    if char_length(btrim(coalesce(d ->> 'name', ''))) < 3 or coalesce(d ->> 'img', '') !~ '^data:image/png;base64,' or char_length(d ->> 'img') > 400000 then
      raise exception 'Write your name and sign in the box.' using errcode = '22023';
    end if;
    update public.papers q set signed_by = auth.uid(), signed_at = now(),
      sign = jsonb_build_object('name', left(btrim(d ->> 'name'), 80), 'role', left(d ->> 'role', 40), 'img', d ->> 'img', 'code', left(d ->> 'code', 20), 'at', private.today())
    where q.id = owner_do.id;
    if p."set" is not null then perform private.apply(sid, p."set"); end if;
  else
    raise exception 'Not possible.' using errcode = '22023';
  end if;
  if coalesce(d ->> 'say', '') <> '' then insert into public.feed (kind, text, space_id) values (left(coalesce(d ->> 'icon', 'build'), 12), left(d ->> 'say', 300), sid); end if;
end $$;

-- ---------- the team ----------
create function public.team_home() returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare me text := (private.my_staff()).email;
begin
  if me is null then raise exception 'This page is for the team.' using errcode = '42501'; end if;
  return jsonb_build_object(
    -- spaces to check, and those with a visit to host
    'spaces', (select coalesce(jsonb_agg(to_jsonb(s) || (to_jsonb(w) - 'space_id' - 'owner_id') || case when w.staff = me then jsonb_build_object('owner_name', coalesce(o.name, v.owner_name), 'owner_phone', coalesce(nullif(o.phone, ''), v.owner_phone), 'gate', v.note) else '{}' end order by s.id), '[]')
      from public.spaces s join public.space_work w on w.space_id = s.id left join public.owners o on o.id = w.owner_id left join public.space_private v on v.space_id = s.id
      where w.staff = me or s.id in (select r.space_id from public.requests r where r.staff = me)),
    'requests', (select coalesce(jsonb_agg(to_jsonb(r) order by r.created_at desc), '[]') from (select * from public.requests where staff = me order by created_at desc limit 200) r),
    'staff', jsonb_build_array(jsonb_build_object('email', me, 'name', (private.my_staff()).name, 'role', (private.my_staff()).role)));
end $$;
create function public.team_do(what text, id text, d jsonb) returns void language plpgsql security definer set search_path = '' as $$
#variable_conflict use_column
declare me text := (private.my_staff()).email; sid text;
begin
  if me is null then raise exception 'This page is for the team.' using errcode = '42501'; end if;
  if what = 'stamp' then
    update public.spaces s set size = (d ->> 'size')::int, ceiling = (d ->> 'ceiling')::numeric, bays = (d ->> 'bays')::smallint, parking = (d ->> 'parking')::smallint,
      about = left(d ->> 'about', 600), photos = array(select jsonb_array_elements_text(d -> 'photos')), visit_on = private.today(), status = 'live'
    from public.space_work w where w.space_id = s.id and s.id = team_do.id and w.staff = me and (s.step = 'visit' or s.status = 'live') returning s.id into sid;
    if sid is null then raise exception 'That space is not waiting for you.' using errcode = '42501'; end if;
    update public.space_work w set say = '' where w.space_id = sid;
  elsif what = 'host' then
    if d ->> 'status' not in ('yes', 'done', 'missed') then raise exception 'Not possible.' using errcode = '22023'; end if;
    update public.requests r set status = d ->> 'status', said = left(coalesce(d ->> 'said', ''), 300) where r.id = team_do.id and r.staff = me and r.status in ('yes', 'done', 'missed') returning r.space_id into sid;
    if not found then raise exception 'That viewing is not yours.' using errcode = '42501'; end if;
  else
    raise exception 'Not possible.' using errcode = '22023';
  end if;
  if coalesce(d ->> 'say', '') <> '' then insert into public.feed (kind, text, space_id) values (left(coalesce(d ->> 'icon', 'pin'), 12), left(d ->> 'say', 300), sid); end if;
end $$;

-- ---------- joining: called only by the "join" function on the server, never by a browser ----------
create function public.claim_invite(token text) returns jsonb language sql security definer set search_path = '' as $$
  update private.invites set used_at = now() where hash = encode(sha256(convert_to(token, 'UTF8')), 'hex') and used_at is null and expires_at > now()
  returning jsonb_build_object('email', email, 'kind', kind)
$$;
create function public.finish_invite(token text, uid uuid) returns void language plpgsql security definer set search_path = '' as $$
declare i private.invites;
begin
  select * into i from private.invites where hash = encode(sha256(convert_to(token, 'UTF8')), 'hex');
  if uid is null then update private.invites set used_at = null where hash = i.hash; -- it failed, so the link still works
  elsif i.kind = 'owner' then update public.owners set user_id = uid where email = i.email;
  end if;
end $$;
create function public.uid_of(mail text) returns uuid language sql stable security definer set search_path = '' as $$ select id from auth.users where lower(email) = lower(mail) $$;

-- who may call what
do $$ declare f regprocedure; begin
  for f in select p.oid::regprocedure from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname in
    ('whoami', 'ask', 'seen', 'searched', 'admin_home', 'invite', 'remove_staff', 'take_listing', 'owner_home', 'owner_do', 'team_home', 'team_do', 'claim_invite', 'finish_invite', 'uid_of') loop
    execute format('revoke all on function %s from public, anon, authenticated', f);
  end loop;
end $$;
grant execute on function public.ask, public.seen, public.searched to anon, authenticated;
grant execute on function public.whoami, public.admin_home, public.invite, public.remove_staff, public.take_listing, public.owner_home, public.owner_do, public.team_home, public.team_do to authenticated;
grant execute on function public.claim_invite, public.finish_invite, public.uid_of to service_role;
