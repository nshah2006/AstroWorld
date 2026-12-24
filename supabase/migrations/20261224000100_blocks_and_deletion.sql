-- Make blocking work both ways, let people delete their posts and their account, and send messages live.

-- ─────────────────────────────────────────── account deletion

-- A row in someone else's session, plan, site or gear stopped that person's account from being deleted.
alter table public.plans
  drop constraint plans_site_id_fkey,
  add constraint plans_site_id_fkey foreign key (site_id) references public.sites(id) on delete set null;
alter table public.plan_targets
  drop constraint plan_targets_plan_id_fkey,
  add constraint plan_targets_plan_id_fkey foreign key (plan_id) references public.plans(id) on delete cascade;
alter table public.sessions
  drop constraint sessions_plan_id_fkey,
  add constraint sessions_plan_id_fkey foreign key (plan_id) references public.plans(id) on delete set null,
  drop constraint sessions_site_id_fkey,
  add constraint sessions_site_id_fkey foreign key (site_id) references public.sites(id) on delete set null;
alter table public.session_objects
  drop constraint session_objects_session_id_fkey,
  add constraint session_objects_session_id_fkey foreign key (session_id) references public.sessions(id) on delete cascade;
alter table public.session_equipment
  drop constraint session_equipment_session_id_fkey,
  add constraint session_equipment_session_id_fkey foreign key (session_id) references public.sessions(id) on delete cascade,
  drop constraint session_equipment_equipment_id_fkey,
  add constraint session_equipment_equipment_id_fkey foreign key (equipment_id) references public.equipment(id) on delete cascade;
alter table public.session_photos
  drop constraint session_photos_session_id_fkey,
  add constraint session_photos_session_id_fkey foreign key (session_id) references public.sessions(id) on delete cascade;

-- ─────────────────────────────────────────── blocks

-- Not in `public` and without usage grants, so only the policies below can reach it.
create schema private;

-- Everyone the caller blocked or was blocked by. Security definer: a blocked person cannot read the block itself.
create function private.blocked_ids() returns setof uuid
language sql stable security definer set search_path = '' as $$
  select blocked_id from public.blocks where blocker_id = (select auth.uid())
  union
  select blocker_id from public.blocks where blocked_id = (select auth.uid())
$$;

-- The primary key only covers lookups by blocker.
create index blocks_blocked_idx on public.blocks (blocked_id);
alter table public.blocks add constraint blocks_not_self check (blocker_id <> blocked_id);

-- ─────────────────────────────────────────── community

-- Authors keep sight of their own deleted rows: Postgres refuses an update whose result its author cannot read.
alter policy "posts readable" on public.posts using (
  author_id = (select auth.uid())
  or (not deleted and author_id not in (select private.blocked_ids())));
alter policy "replies readable" on public.replies using (
  author_id = (select auth.uid())
  or (not deleted and author_id not in (select private.blocked_ids())));

-- The policies below look posts and listings up as the caller, so the rules on those tables apply here too.
alter policy "post media readable" on public.post_media using (
  exists (select 1 from public.posts p where p.id = post_id));
alter policy "own replies insert" on public.replies with check (
  author_id = (select auth.uid())
  and exists (select 1 from public.posts p where p.id = post_id and not p.deleted));
alter policy "own likes" on public.post_likes with check (
  user_id = (select auth.uid())
  and exists (select 1 from public.posts p where p.id = post_id and not p.deleted));
alter policy "own follow" on public.follows with check (
  follower_id = (select auth.uid()) and followee_id not in (select private.blocked_ids()));

-- Otherwise a reply could be moved to a post its author may not reply to.
revoke update on public.replies from anon, authenticated;
grant update (body, deleted) on public.replies to authenticated;

create index post_media_post_idx on public.post_media (post_id, position);

-- ─────────────────────────────────────────── marketplace & messaging

alter policy "listings browsable" on public.listings using (
  seller_id = (select auth.uid())
  or (status = 'active' and seller_id not in (select private.blocked_ids())));
alter policy "listing photos readable" on public.listing_photos using (
  exists (select 1 from public.listings l where l.id = listing_id));
create index listing_photos_listing_idx on public.listing_photos (listing_id, position);

-- Starting a conversation needs a visible listing, so a block already stops that. Old conversations stay readable.
alter policy "participants send messages" on public.messages with check (
  sender_id = (select auth.uid())
  and exists (
    select 1 from public.conversations c
    where c.id = conversation_id
      and (select auth.uid()) in (c.buyer_id, c.seller_id)
      and c.buyer_id not in (select private.blocked_ids())
      and c.seller_id not in (select private.blocked_ids())));

-- The server sets the time and the read state, not the sender.
revoke insert on public.messages from anon, authenticated;
grant insert (id, conversation_id, sender_id, body, offer_cents) on public.messages to authenticated;

alter publication supabase_realtime add table public.messages;

-- Same limits as the sell form.
update storage.buckets set file_size_limit = 15728640, allowed_mime_types = '{image/jpeg}' where id = 'listing-photos';
