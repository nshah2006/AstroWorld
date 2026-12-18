-- AstroWorld development seed data

-- 1. Celestial objects

INSERT INTO public.celestial_objects
    (id, name, object_type, aliases)
VALUES
    ('M42', 'Orion Nebula', 'emission_nebula', ARRAY['NGC1976']),
    ('jupiter', 'Jupiter', 'planet', ARRAY[]::text[]),
    ('M45', 'Pleiades', 'open_cluster', ARRAY['Seven Sisters']),
    ('M31', 'Andromeda Galaxy', 'galaxy', ARRAY['NGC224']),
    ('mars', 'Mars', 'planet', ARRAY[]::text[]),
    ('M1', 'Crab Nebula', 'supernova_remnant', ARRAY['NGC1952']),
    ('NGC869', 'NGC 869', 'open_cluster', ARRAY['Double Cluster']),
    ('NGC884', 'NGC 884', 'open_cluster', ARRAY['Double Cluster']),
    ('sirius', 'Sirius', 'star', ARRAY['Dog Star']),
    ('saturn', 'Saturn', 'planet', ARRAY[]::text[]),
    ('M51', 'Whirlpool Galaxy', 'galaxy', ARRAY['NGC5194']),
    ('M57', 'Ring Nebula', 'planetary_nebula', ARRAY['NGC6720']),
    ('M44', 'Beehive Cluster', 'open_cluster', ARRAY['Praesepe'])
ON CONFLICT (id) DO NOTHING;



-- 2. Equipment catalog

INSERT INTO public.equipment_catalog
    (id, brand, model, category, aperture_mm)
VALUES
    ('orion-xt8', 'Orion',
     'SkyQuest XT8', 'telescope', 203),

    ('nexstar-6se', 'Celestron',
     'NexStar 6SE', 'telescope', 150),

    ('heritage-130', 'Sky-Watcher',
     'Heritage 130P', 'telescope', 130),

    ('ad8', 'Apertura',
     'AD8 Dobsonian', 'telescope', 203),

    ('at72edii', 'Astro-Tech',
     'AT72EDII', 'telescope', 72),

    ('seestar-s50', 'ZWO',
     'Seestar S50', 'telescope', 50)
ON CONFLICT (id) DO NOTHING;


-- 3. Local test user fixtures

-- These accounts are non-login placeholders.
INSERT INTO auth.users
    (id, email, raw_user_meta_data)
VALUES
    (
        '10000000-0000-4000-8000-000000000001',
        'amelia@example.test',
        '{"full_name": "Amelia Reyes"}'::jsonb
    ),
    (
        '10000000-0000-4000-8000-000000000002',
        'noah@example.test',
        '{"full_name": "Noah Kim"}'::jsonb
    )
ON CONFLICT (id) DO NOTHING;

UPDATE public.profiles
SET username = 'amelia_demo',
    home_region = 'DFW'
WHERE id = '10000000-0000-4000-8000-000000000001';

UPDATE public.profiles
SET username = 'noah_demo',
    home_region = 'DFW'
WHERE id = '10000000-0000-4000-8000-000000000002';


-- 4. Community posts

INSERT INTO public.posts
    (id, author_id, object_id, gear_label,
     body, region, photo_type)
VALUES
    (
        '20000000-0000-4000-8000-000000000001',
        '10000000-0000-4000-8000-000000000001',
        'M45',
        'Sky-Watcher Heritage 130P',
        'Beautiful views of the Pleiades tonight.',
        'DFW',
        'Tracked'
    ),
    (
        '20000000-0000-4000-8000-000000000002',
        '10000000-0000-4000-8000-000000000002',
        'M51',
        'Orion SkyQuest XT8',
        'Finally spotted the Whirlpool Galaxy!',
        'DFW',
        'Stacked'
    ),
    (
        '20000000-0000-4000-8000-000000000003',
        '10000000-0000-4000-8000-000000000001',
        'M42',
        'Sky-Watcher Heritage 130P',
        'Clear skies made for a wonderful session.',
        'DFW',
        'Wide field'
    )
ON CONFLICT (id) DO NOTHING;


-- 5. Marketplace listings

INSERT INTO public.listings
    (id, seller_id, catalog_id, title, description,
     category, condition, price_cents, location_label)
VALUES
    (
        '30000000-0000-4000-8000-000000000001',
        '10000000-0000-4000-8000-000000000002',
        'orion-xt8',
        'Orion SkyQuest XT8 Dobsonian',
        'Well-maintained telescope with accessories.',
        'telescopes',
        'excellent',
        42500,
        'Plano, TX'
    ),
    (
        '30000000-0000-4000-8000-000000000002',
        '10000000-0000-4000-8000-000000000001',
        'heritage-130',
        'Sky-Watcher Heritage 130P',
        'Portable telescope for beginners.',
        'telescopes',
        'good',
        18000,
        'Grapevine, TX'
    ),
    (
        '30000000-0000-4000-8000-000000000003',
        '10000000-0000-4000-8000-000000000002',
        'seestar-s50',
        'ZWO Seestar S50',
        'Smart telescope in excellent condition.',
        'telescopes',
        'excellent',
        40000,
        'Plano, TX'
    )
ON CONFLICT (id) DO NOTHING;


