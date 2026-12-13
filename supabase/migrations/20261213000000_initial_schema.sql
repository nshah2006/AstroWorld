-- AstroWorld initial schema
-- Data classes (see OFFLINE_FIRST_BUILD_SPEC.md):
--   REFERENCE    read-only catalogs, readable by everyone, synced to devices for offline search
--   LOCAL-FIRST  user-owned rows, synced via PowerSync, client-generated UUIDs, soft delete, LWW on server updated_at
--   SERVER-ONLY  social/market data, Supabase direct (network required), never in PowerSync

-- ─────────────────────────────────────────── helpers

-- Server-authoritative updated_at for last-write-wins. Device clocks are never trusted.
create or replace function public.touch_updated_at() returns trigger
language plpgsql as $$
begin
  new.updated_at := now();
  return new;
end $$;

-- ═══════════════════════════════════════════ REFERENCE

create table public.celestial_objects (
  id            text primary key,                 -- catalog id, e.g. 'M42', 'NGC7000', 'jupiter'
  name          text not null,                    -- 'Orion Nebula'
  object_type   text not null,                    -- 'emission_nebula' | 'planet' | 'open_cluster' | ...
  constellation text,
  ra_hours      double precision,                 -- J2000; null for solar-system bodies (computed on device)
  dec_degrees   double precision,
  magnitude     real,
  aliases       text[] not null default '{}'      -- searchable alternate names ('M45', 'Seven Sisters')
);

create table public.equipment_catalog (
  id              text primary key,               -- 'orion-xt8'
  brand           text not null,
  model           text not null,
  category        text not null check (category in ('telescope','mount','eyepiece','camera','binoculars','filter','accessory')),
  aperture_mm     real,
  focal_length_mm real
);

-- ═══════════════════════════════════════════ LOCAL-FIRST (PowerSync)

-- One row per user. id = auth.users.id. Also publicly readable so authors/sellers can be shown.
create table public.profiles (
  id                uuid primary key references auth.users(id) on delete cascade,
  user_id           uuid not null generated always as (id) stored,  -- uniform column for PowerSync bucket rules
  username          text unique check (username ~ '^[a-z0-9_]{3,24}$'),
  display_name      text not null default '',
  bio               text not null default '',
  avatar_path       text,                                            -- storage: avatars/<user_id>/...
  home_region       text,                                            -- coarse label, e.g. 'DFW' (never exact home location)
  terms_accepted_at timestamptz,
  onboarded_at      timestamptz,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now(),
  deleted           boolean not null default false
);

-- Gear the user owns. Optionally points at the catalog; custom gear uses name/category only.
create table public.equipment (
  id          uuid primary key,
  user_id     uuid not null references auth.users(id) on delete cascade,
  catalog_id  text references public.equipment_catalog(id),
  name        text not null,
  category    text not null,
  notes       text not null default '',
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  deleted     boolean not null default false
);

-- Saved observing sites ("My Sites").
create table public.sites (
  id               uuid primary key,
  user_id          uuid not null references auth.users(id) on delete cascade,
  name             text not null,
  location_label   text not null default '',
  latitude         double precision not null,
  longitude        double precision not null,
  bortle           smallint check (bortle between 1 and 9),
  last_visited_at  timestamptz,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  deleted          boolean not null default false
);

-- A planned session (Journey 1): where + when + which targets.
create table public.plans (
  id           uuid primary key,
  user_id      uuid not null references auth.users(id) on delete cascade,
  site_id      uuid references public.sites(id),
  planned_for  date not null,
  notes        text not null default '',
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  deleted      boolean not null default false
);

create table public.plan_targets (
  id          uuid primary key,
  user_id     uuid not null references auth.users(id) on delete cascade,
  plan_id     uuid not null references public.plans(id),
  object_id   text not null references public.celestial_objects(id),
  position    smallint not null default 0,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  deleted     boolean not null default false
);

-- A logged observation session (Journey 2).
create table public.sessions (
  id              uuid primary key,
  user_id         uuid not null references auth.users(id) on delete cascade,
  plan_id         uuid references public.plans(id),
  site_id         uuid references public.sites(id),
  observed_at     timestamptz not null,
  location_label  text not null default '',
  latitude        double precision,
  longitude       double precision,
  conditions      jsonb not null default '{}',   -- { moonIllumination, cloudCover, seeing, bortle, ... }
  notes           text not null default '',
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  deleted         boolean not null default false
);

create table public.session_objects (
  id          uuid primary key,
  user_id     uuid not null references auth.users(id) on delete cascade,
  session_id  uuid not null references public.sessions(id),
  object_id   text not null references public.celestial_objects(id),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  deleted     boolean not null default false
);

create table public.session_equipment (
  id            uuid primary key,
  user_id       uuid not null references auth.users(id) on delete cascade,
  session_id    uuid not null references public.sessions(id),
  equipment_id  uuid not null references public.equipment(id),
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  deleted       boolean not null default false
);

-- Photo metadata; the file itself uploads separately to storage (queued while offline).
create table public.session_photos (
  id            uuid primary key,
  user_id       uuid not null references auth.users(id) on delete cascade,
  session_id    uuid not null references public.sessions(id),
  storage_path  text not null,                  -- session-photos/<user_id>/<id>.jpg
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  deleted       boolean not null default false
);

-- ═══════════════════════════════════════════ SERVER-ONLY: community

create table public.posts (
  id          uuid primary key default gen_random_uuid(),
  author_id   uuid not null references public.profiles(id) on delete cascade,
  session_id  uuid references public.sessions(id) on delete set null,  -- set when shared from the Log flow
  object_id   text references public.celestial_objects(id),
  gear_label  text not null default '',          -- snapshot, e.g. '8″ SkyQuest' (survives gear edits)
  body        text not null check (char_length(body) <= 2000),
  region      text,                              -- powers the "Region" feed
  photo_type  text,                              -- 'Tracked' | 'Stacked' | 'Wide field' | ...
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  deleted     boolean not null default false
);
create index posts_feed_idx on public.posts (region, created_at desc) where not deleted;
create index posts_author_idx on public.posts (author_id, created_at desc);

create table public.post_media (
  id            uuid primary key default gen_random_uuid(),
  post_id       uuid not null references public.posts(id) on delete cascade,
  storage_path  text not null,                  -- post-media/<author_id>/<post_id>/<n>.jpg
  alt_text      text not null default '',
  position      smallint not null default 0
);

create table public.replies (
  id               uuid primary key default gen_random_uuid(),
  post_id          uuid not null references public.posts(id) on delete cascade,
  author_id        uuid not null references public.profiles(id) on delete cascade,
  parent_reply_id  uuid references public.replies(id) on delete cascade,  -- one level of threading
  body             text not null check (char_length(body) <= 1000),
  created_at       timestamptz not null default now(),
  deleted          boolean not null default false
);
create index replies_post_idx on public.replies (post_id, created_at);

create table public.post_likes (
  post_id     uuid not null references public.posts(id) on delete cascade,
  user_id     uuid not null references public.profiles(id) on delete cascade,
  created_at  timestamptz not null default now(),
  primary key (post_id, user_id)
);

create table public.post_saves (
  post_id     uuid not null references public.posts(id) on delete cascade,
  user_id     uuid not null references public.profiles(id) on delete cascade,
  created_at  timestamptz not null default now(),
  primary key (post_id, user_id)
);

create table public.follows (
  follower_id  uuid not null references public.profiles(id) on delete cascade,
  followee_id  uuid not null references public.profiles(id) on delete cascade,
  created_at   timestamptz not null default now(),
  primary key (follower_id, followee_id),
  check (follower_id <> followee_id)
);
create index follows_followee_idx on public.follows (followee_id);

-- ═══════════════════════════════════════════ SERVER-ONLY: marketplace & messaging

create table public.listings (
  id              uuid primary key default gen_random_uuid(),
  seller_id       uuid not null references public.profiles(id) on delete cascade,
  catalog_id      text references public.equipment_catalog(id),
  title           text not null,
  description     text not null default '',
  category        text not null check (category in ('telescopes','mounts','eyepieces','cameras','accessories')),
  condition       text not null check (condition in ('new','like_new','excellent','good','fair')),
  price_cents     integer not null check (price_cents >= 0),
  currency        text not null default 'USD',
  location_label  text not null default '',
  latitude        double precision,             -- approximate (rounded) for distance filtering
  longitude       double precision,
  status          text not null default 'active' check (status in ('active','sold','removed')),
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);
create index listings_browse_idx on public.listings (status, category, created_at desc);

create table public.listing_photos (
  id            uuid primary key default gen_random_uuid(),
  listing_id    uuid not null references public.listings(id) on delete cascade,
  storage_path  text not null,                  -- listing-photos/<seller_id>/<listing_id>/<n>.jpg
  position      smallint not null default 0
);

create table public.listing_saves (
  listing_id  uuid not null references public.listings(id) on delete cascade,
  user_id     uuid not null references public.profiles(id) on delete cascade,
  created_at  timestamptz not null default now(),
  primary key (listing_id, user_id)
);

-- One conversation per (listing, buyer).
create table public.conversations (
  id               uuid primary key default gen_random_uuid(),
  listing_id       uuid not null references public.listings(id) on delete cascade,
  buyer_id         uuid not null references public.profiles(id) on delete cascade,
  seller_id        uuid not null references public.profiles(id) on delete cascade,
  last_message_at  timestamptz not null default now(),
  created_at       timestamptz not null default now(),
  unique (listing_id, buyer_id),
  check (buyer_id <> seller_id)
);

create table public.messages (
  id               uuid primary key default gen_random_uuid(),
  conversation_id  uuid not null references public.conversations(id) on delete cascade,
  sender_id        uuid not null references public.profiles(id) on delete cascade,
  body             text not null check (char_length(body) <= 2000),
  offer_cents      integer check (offer_cents >= 0),   -- set when the message carries an offer
  read_at          timestamptz,
  created_at       timestamptz not null default now()
);
create index messages_conversation_idx on public.messages (conversation_id, created_at);

-- ═══════════════════════════════════════════ SERVER-ONLY: safety

create table public.reports (
  id           uuid primary key default gen_random_uuid(),
  reporter_id  uuid not null references public.profiles(id) on delete cascade,
  target_type  text not null check (target_type in ('post','reply','listing','profile','message')),
  target_id    uuid not null,
  reason       text not null,
  created_at   timestamptz not null default now()
);

create table public.blocks (
  blocker_id  uuid not null references public.profiles(id) on delete cascade,
  blocked_id  uuid not null references public.profiles(id) on delete cascade,
  created_at  timestamptz not null default now(),
  primary key (blocker_id, blocked_id)
);

-- ─────────────────────────────────────────── triggers

do $$
declare t text;
begin
  foreach t in array array['profiles','equipment','sites','plans','plan_targets','sessions',
                           'session_objects','session_equipment','session_photos','posts','listings']
  loop
    execute format('create trigger touch_updated_at before update on public.%I
                    for each row execute function public.touch_updated_at()', t);
  end loop;
end $$;

-- Create a profile row when someone signs up.
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, coalesce(new.raw_user_meta_data->>'full_name', ''));
  return new;
end $$;

create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- Keep conversation ordering fresh for the inbox.
create or replace function public.bump_conversation() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  update public.conversations set last_message_at = new.created_at where id = new.conversation_id;
  return new;
end $$;

create trigger on_message_sent after insert on public.messages
  for each row execute function public.bump_conversation();

-- ─────────────────────────────────────────── row level security

alter table public.celestial_objects  enable row level security;
alter table public.equipment_catalog  enable row level security;
alter table public.profiles           enable row level security;
alter table public.equipment          enable row level security;
alter table public.sites              enable row level security;
alter table public.plans              enable row level security;
alter table public.plan_targets       enable row level security;
alter table public.sessions           enable row level security;
alter table public.session_objects    enable row level security;
alter table public.session_equipment  enable row level security;
alter table public.session_photos     enable row level security;
alter table public.posts              enable row level security;
alter table public.post_media         enable row level security;
alter table public.replies            enable row level security;
alter table public.post_likes         enable row level security;
alter table public.post_saves         enable row level security;
alter table public.follows            enable row level security;
alter table public.listings           enable row level security;
alter table public.listing_photos     enable row level security;
alter table public.listing_saves      enable row level security;
alter table public.conversations      enable row level security;
alter table public.messages           enable row level security;
alter table public.reports            enable row level security;
alter table public.blocks             enable row level security;

-- Reference: anyone may read; only admins (service role) write.
create policy "catalog readable" on public.celestial_objects for select using (true);
create policy "catalog readable" on public.equipment_catalog for select using (true);

-- Profiles: signed-in users can see non-deleted profiles; you edit only your own.
create policy "profiles readable" on public.profiles for select to authenticated using (not deleted or id = auth.uid());
create policy "own profile update" on public.profiles for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

-- Local-first tables: owner-only, full access (PowerSync uploads as the user).
do $$
declare t text;
begin
  foreach t in array array['equipment','sites','plans','plan_targets','sessions',
                           'session_objects','session_equipment','session_photos']
  loop
    execute format('create policy "owner all" on public.%I for all to authenticated
                    using (user_id = auth.uid()) with check (user_id = auth.uid())', t);
  end loop;
end $$;

-- Posts: readable by signed-in users unless deleted or the author blocked you / you blocked them.
create policy "posts readable" on public.posts for select to authenticated using (
  not deleted and not exists (
    select 1 from public.blocks b
    where (b.blocker_id = auth.uid() and b.blocked_id = posts.author_id)
       or (b.blocker_id = posts.author_id and b.blocked_id = auth.uid())));
create policy "own posts write" on public.posts for insert to authenticated with check (author_id = auth.uid());
create policy "own posts update" on public.posts for update to authenticated using (author_id = auth.uid()) with check (author_id = auth.uid());

create policy "post media readable" on public.post_media for select to authenticated using (true);
create policy "own post media" on public.post_media for insert to authenticated
  with check (exists (select 1 from public.posts p where p.id = post_id and p.author_id = auth.uid()));

create policy "replies readable" on public.replies for select to authenticated using (not deleted);
create policy "own replies insert" on public.replies for insert to authenticated with check (author_id = auth.uid());
create policy "own replies update" on public.replies for update to authenticated using (author_id = auth.uid());

create policy "likes readable" on public.post_likes for select to authenticated using (true);
create policy "own likes" on public.post_likes for insert to authenticated with check (user_id = auth.uid());
create policy "own unlike" on public.post_likes for delete to authenticated using (user_id = auth.uid());

create policy "own saves" on public.post_saves for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy "follows readable" on public.follows for select to authenticated using (true);
create policy "own follow" on public.follows for insert to authenticated with check (follower_id = auth.uid());
create policy "own unfollow" on public.follows for delete to authenticated using (follower_id = auth.uid());

-- Marketplace: browsing works without an account (PRD); only sellers edit their listings.
create policy "listings browsable" on public.listings for select using (status = 'active' or seller_id = auth.uid());
create policy "own listings insert" on public.listings for insert to authenticated with check (seller_id = auth.uid());
create policy "own listings update" on public.listings for update to authenticated using (seller_id = auth.uid()) with check (seller_id = auth.uid());

create policy "listing photos readable" on public.listing_photos for select using (true);
create policy "own listing photos" on public.listing_photos for insert to authenticated
  with check (exists (select 1 from public.listings l where l.id = listing_id and l.seller_id = auth.uid()));

create policy "own listing saves" on public.listing_saves for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Messaging: only the buyer and seller of a conversation.
create policy "participants read conversations" on public.conversations for select to authenticated
  using (auth.uid() in (buyer_id, seller_id));
create policy "buyer starts conversation" on public.conversations for insert to authenticated
  with check (buyer_id = auth.uid()
              and exists (select 1 from public.listings l where l.id = listing_id and l.seller_id = conversations.seller_id));

create policy "participants read messages" on public.messages for select to authenticated using (
  exists (select 1 from public.conversations c where c.id = conversation_id and auth.uid() in (c.buyer_id, c.seller_id)));
create policy "participants send messages" on public.messages for insert to authenticated with check (
  sender_id = auth.uid()
  and exists (select 1 from public.conversations c where c.id = conversation_id and auth.uid() in (c.buyer_id, c.seller_id)));

create policy "own reports" on public.reports for insert to authenticated with check (reporter_id = auth.uid());
create policy "own blocks" on public.blocks for all to authenticated using (blocker_id = auth.uid()) with check (blocker_id = auth.uid());

-- ─────────────────────────────────────────── storage buckets

insert into storage.buckets (id, name, public) values
  ('avatars', 'avatars', true),
  ('post-media', 'post-media', true),
  ('listing-photos', 'listing-photos', true),
  ('session-photos', 'session-photos', false);   -- private until shared

-- Users upload only into a folder named after their own user id.
create policy "own folder upload" on storage.objects for insert to authenticated
  with check (bucket_id in ('avatars','post-media','listing-photos','session-photos')
              and (storage.foldername(name))[1] = auth.uid()::text);
create policy "own folder modify" on storage.objects for update to authenticated
  using ((storage.foldername(name))[1] = auth.uid()::text);
create policy "own folder delete" on storage.objects for delete to authenticated
  using ((storage.foldername(name))[1] = auth.uid()::text);
create policy "own private photos read" on storage.objects for select to authenticated
  using (bucket_id = 'session-photos' and (storage.foldername(name))[1] = auth.uid()::text);
