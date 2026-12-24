-- Self-check for the blocks_and_deletion migration. Needs a local database without seed data; rolls everything back:
--   psql "$LOCAL_DB_URL" -v ON_ERROR_STOP=1 -f supabase/tests/blocks_and_deletion.sql
begin;

-- Ann and Bob are blocked from each other later on. Cat is a bystander.
insert into auth.users (id) values
  ('aaaaaaaa-0000-4000-8000-000000000001'), ('bbbbbbbb-0000-4000-8000-000000000002'), ('cccccccc-0000-4000-8000-000000000003');

create function pg_temp.act_as(who text) returns void language sql as $$
  select set_config('role', case who when 'anon' then 'anon' else 'authenticated' end, true),
         set_config('request.jwt.claims', case who when 'anon' then '{}' else json_build_object('sub', id)::text end, true),
         set_config('request.jwt.claim.sub', case who when 'anon' then '' else id end, true)
  from (select case who when 'ann' then 'aaaaaaaa-0000-4000-8000-000000000001'
                        when 'bob' then 'bbbbbbbb-0000-4000-8000-000000000002'
                        else 'cccccccc-0000-4000-8000-000000000003' end as id) person
$$;
create function pg_temp.expect(what text, actual bigint, wanted bigint) returns void language plpgsql as $$
begin
  if actual is distinct from wanted then raise exception '%: got %, wanted %', what, actual, wanted; end if;
end $$;
create function pg_temp.refused(what text, statement text) returns void language plpgsql as $$
begin
  begin
    execute statement;
  exception when insufficient_privilege then return;  -- row level security and missing grants
  end;
  raise exception '%: was allowed', what;
end $$;

-- Before the block, everything between Ann and Bob works.
select pg_temp.act_as('ann');
insert into public.posts (id, author_id, body) values
  ('10000000-0000-4000-8000-000000000001', 'aaaaaaaa-0000-4000-8000-000000000001', 'M42'),
  ('10000000-0000-4000-8000-000000000002', 'aaaaaaaa-0000-4000-8000-000000000001', 'Deleted below');
insert into public.post_media (post_id, storage_path) values
  ('10000000-0000-4000-8000-000000000001', 'x'), ('10000000-0000-4000-8000-000000000002', 'x');
insert into public.listings (id, seller_id, title, category, condition, price_cents, status) values
  ('20000000-0000-4000-8000-000000000001', 'aaaaaaaa-0000-4000-8000-000000000001', 'Dob', 'telescopes', 'good', 100, 'active'),
  ('20000000-0000-4000-8000-000000000002', 'aaaaaaaa-0000-4000-8000-000000000001', 'Draft', 'telescopes', 'good', 100, 'removed');
insert into public.listing_photos (listing_id, storage_path) values
  ('20000000-0000-4000-8000-000000000001', 'x'), ('20000000-0000-4000-8000-000000000002', 'x');
insert into public.sessions (id, user_id, observed_at) values
  ('30000000-0000-4000-8000-000000000001', 'aaaaaaaa-0000-4000-8000-000000000001', now());
insert into public.sites (id, user_id, name, latitude, longitude) values
  ('60000000-0000-4000-8000-000000000001', 'aaaaaaaa-0000-4000-8000-000000000001', 'Field', 1, 1);
insert into public.plans (id, user_id, planned_for) values
  ('70000000-0000-4000-8000-000000000001', 'aaaaaaaa-0000-4000-8000-000000000001', now());
insert into public.equipment (id, user_id, name, category) values
  ('80000000-0000-4000-8000-000000000001', 'aaaaaaaa-0000-4000-8000-000000000001', 'Dob', 'telescope');

select pg_temp.act_as('bob');
insert into public.replies (id, post_id, author_id, body) values
  ('40000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', 'bbbbbbbb-0000-4000-8000-000000000002', 'Nice');
insert into public.post_likes (post_id, user_id) values ('10000000-0000-4000-8000-000000000001', 'bbbbbbbb-0000-4000-8000-000000000002');
insert into public.conversations (id, listing_id, buyer_id, seller_id) values
  ('50000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000001', 'bbbbbbbb-0000-4000-8000-000000000002', 'aaaaaaaa-0000-4000-8000-000000000001');
insert into public.messages (id, conversation_id, sender_id, body, offer_cents) values
  (gen_random_uuid(), '50000000-0000-4000-8000-000000000001', 'bbbbbbbb-0000-4000-8000-000000000002', 'Still for sale?', 90);
select pg_temp.refused('choosing a message''s time', $$insert into public.messages (conversation_id, sender_id, body, created_at)
  values ('50000000-0000-4000-8000-000000000001', 'bbbbbbbb-0000-4000-8000-000000000002', 'x', '2099-01-01')$$);
select pg_temp.expect('photos of a hidden listing', (select count(*) from public.listing_photos), 1);
-- Bob hangs rows on Ann's, which used to stop her account from being deleted.
reset role;
insert into public.celestial_objects (id, name, object_type) values ('test-object', 'Test', 'planet');
select pg_temp.act_as('bob');
insert into public.session_objects (id, user_id, session_id, object_id) values
  (gen_random_uuid(), 'bbbbbbbb-0000-4000-8000-000000000002', '30000000-0000-4000-8000-000000000001', 'test-object');
insert into public.session_photos (id, user_id, session_id, storage_path) values
  (gen_random_uuid(), 'bbbbbbbb-0000-4000-8000-000000000002', '30000000-0000-4000-8000-000000000001', 'x');
insert into public.plans (id, user_id, site_id, planned_for) values
  (gen_random_uuid(), 'bbbbbbbb-0000-4000-8000-000000000002', '60000000-0000-4000-8000-000000000001', now());
insert into public.plan_targets (id, user_id, plan_id, object_id) values
  (gen_random_uuid(), 'bbbbbbbb-0000-4000-8000-000000000002', '70000000-0000-4000-8000-000000000001', 'test-object');
insert into public.sessions (id, user_id, plan_id, site_id, observed_at) values
  ('30000000-0000-4000-8000-000000000002', 'bbbbbbbb-0000-4000-8000-000000000002', '70000000-0000-4000-8000-000000000001', null, now()),
  (gen_random_uuid(), 'bbbbbbbb-0000-4000-8000-000000000002', null, '60000000-0000-4000-8000-000000000001', now());
insert into public.session_equipment (id, user_id, session_id, equipment_id) values
  (gen_random_uuid(), 'bbbbbbbb-0000-4000-8000-000000000002', '30000000-0000-4000-8000-000000000001', '80000000-0000-4000-8000-000000000001'),
  (gen_random_uuid(), 'bbbbbbbb-0000-4000-8000-000000000002', '30000000-0000-4000-8000-000000000002', '80000000-0000-4000-8000-000000000001');

-- Deleting your own post and reply.
select pg_temp.act_as('ann');
update public.posts set deleted = true, updated_at = '2099-01-01' where id = '10000000-0000-4000-8000-000000000002';
select pg_temp.expect('the server sets the edit time', (select count(*) from public.posts where deleted and updated_at = now()), 1);
select pg_temp.act_as('bob');
update public.replies set deleted = true where id = '40000000-0000-4000-8000-000000000001';
update public.replies set deleted = false where id = '40000000-0000-4000-8000-000000000001';
select pg_temp.refused('moving a reply to another post',
  $$update public.replies set post_id = '10000000-0000-4000-8000-000000000002' where id = '40000000-0000-4000-8000-000000000001'$$);
select pg_temp.expect('deleted post, seen by others', (select count(*) from public.posts), 1);
select pg_temp.expect('media of a deleted post', (select count(*) from public.post_media), 1);
select pg_temp.refused('replying to a deleted post', $$insert into public.replies (post_id, author_id, body)
  values ('10000000-0000-4000-8000-000000000002', 'bbbbbbbb-0000-4000-8000-000000000002', 'x')$$);

-- Ann blocks Bob. It has to work from both sides.
select pg_temp.act_as('ann');
insert into public.blocks (blocker_id, blocked_id) values ('aaaaaaaa-0000-4000-8000-000000000001', 'bbbbbbbb-0000-4000-8000-000000000002');
select pg_temp.expect('blocker sees the reply', (select count(*) from public.replies), 0);
select pg_temp.refused('blocker sends a message', $$insert into public.messages (conversation_id, sender_id, body)
  values ('50000000-0000-4000-8000-000000000001', 'aaaaaaaa-0000-4000-8000-000000000001', 'x')$$);

select pg_temp.act_as('bob');
select pg_temp.expect('blocked person sees the block', (select count(*) from public.blocks), 0);
select pg_temp.expect('blocked person sees posts', (select count(*) from public.posts), 0);
select pg_temp.expect('blocked person sees media', (select count(*) from public.post_media), 0);
select pg_temp.expect('blocked person sees listings', (select count(*) from public.listings), 0);
select pg_temp.expect('old messages stay readable', (select count(*) from public.messages), 1);
select pg_temp.refused('blocked person replies', $$insert into public.replies (post_id, author_id, body)
  values ('10000000-0000-4000-8000-000000000001', 'bbbbbbbb-0000-4000-8000-000000000002', 'x')$$);
select pg_temp.refused('blocked person follows', $$insert into public.follows (follower_id, followee_id)
  values ('bbbbbbbb-0000-4000-8000-000000000002', 'aaaaaaaa-0000-4000-8000-000000000001')$$);
select pg_temp.refused('blocked person sends a message', $$insert into public.messages (conversation_id, sender_id, body)
  values ('50000000-0000-4000-8000-000000000001', 'bbbbbbbb-0000-4000-8000-000000000002', 'x')$$);
delete from public.post_likes;
select pg_temp.refused('blocked person likes', $$insert into public.post_likes (post_id, user_id)
  values ('10000000-0000-4000-8000-000000000001', 'bbbbbbbb-0000-4000-8000-000000000002')$$);

-- Nothing changes for anyone else.
select pg_temp.act_as('cat');
select pg_temp.expect('bystander sees the post', (select count(*) from public.posts), 1);
select pg_temp.expect('bystander sees the reply', (select count(*) from public.replies), 1);
select pg_temp.expect('bystander sees the listing', (select count(*) from public.listings), 1);
insert into public.follows (follower_id, followee_id) values ('cccccccc-0000-4000-8000-000000000003', 'aaaaaaaa-0000-4000-8000-000000000001');
select pg_temp.act_as('anon');
select pg_temp.expect('signed out visitor sees the listing', (select count(*) from public.listings), 1);
select pg_temp.expect('signed out visitor sees its photo', (select count(*) from public.listing_photos), 1);

-- Deleting Ann's account removes everything of hers and leaves Bob's account.
reset role;
delete from auth.users where id = 'aaaaaaaa-0000-4000-8000-000000000001';
select pg_temp.expect('rows left on her session', (select count(*) from public.session_objects), 0);
select pg_temp.expect('Bob''s own sessions', (select count(*) from public.sessions), 2);
select pg_temp.expect('posts left', (select count(*) from public.posts where author_id = 'aaaaaaaa-0000-4000-8000-000000000001'), 0);
select pg_temp.expect('other accounts', (select count(*) from public.profiles where id = 'bbbbbbbb-0000-4000-8000-000000000002'), 1);
select pg_temp.expect('messages are sent live', (select count(*) from pg_publication_tables where pubname = 'supabase_realtime' and tablename = 'messages'), 1);

rollback;
\echo ok
