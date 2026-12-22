-- ============================================================
--  HimFrontier — Neon (PostgreSQL) Schema
--  Step 1: Globe Section facts table
--  Run this once in your Neon SQL editor or psql
-- ============================================================

CREATE TABLE IF NOT EXISTS globe_facts (
    id         SERIAL PRIMARY KEY,
    region     TEXT NOT NULL CHECK (region IN ('india', 'world')),
    tag        TEXT NOT NULL CHECK (tag    IN ('defence', 'cyber')),
    fact_text  TEXT NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ── Seed data (all the hardcoded JS facts, now in the DB) ──

INSERT INTO globe_facts (region, tag, fact_text) VALUES
-- India
('india', 'defence', 'India''s defence exports surged 62.6% to a record 38,424 crore rupees in FY2025-26, driven by missiles, radar systems and artillery.'),
('india', 'cyber',   'India''s CERT-In reported over 16 lakh cybersecurity incidents in 2023, a 3x rise from the previous year.'),
('india', 'defence', 'India successfully tested the Agni-V MIRV ballistic missile with multiple independent re-entry vehicles in March 2024.'),
('india', 'cyber',   'The Indian Army Cyber Group neutralised over 100 state-sponsored intrusion attempts on defence networks in 2024.'),
('india', 'defence', 'India signed a 13,500 crore rupee deal to procure 97 Tejas Mk-1A fighter jets for the Indian Air Force.'),
('india', 'cyber',   'India launched the Cyber Surakshit Bharat initiative to train over 50,000 government officials in cybersecurity.'),
('india', 'defence', 'INS Vikrant, India''s first domestically built aircraft carrier, is fully operational with MiG-29K fighters aboard.'),
('india', 'cyber',   'India ranked 10th globally in the Global Cybersecurity Index 2024, its highest position to date.'),
('india', 'defence', 'BrahMos supersonic cruise missile is being exported to Philippines; negotiations ongoing with 12 more nations.'),
('india', 'defence', 'DRDO developed a lightweight bulletproof jacket using domestic Dyneema fibre, reducing soldier load by 30%.'),
('india', 'cyber',   'NTRO intercepted a sophisticated APT campaign targeting Indian nuclear and space infrastructure in Q3 2024.'),
('india', 'defence', 'India''s first Astra Mk-2 beyond-visual-range air-to-air missile completed all user trials successfully in 2024.'),

-- World
('world', 'defence', 'NATO expanded its rapid response force to 300,000 troops following heightened tensions along the eastern European flank.'),
('world', 'cyber',   'Volt Typhoon, linked to China, was found pre-positioning malware in US critical infrastructure since 2021.'),
('world', 'defence', 'The US Pentagon approved a 95 billion dollar supplemental package for Ukraine, Israel and Taiwan defence assistance.'),
('world', 'cyber',   'A ransomware attack disrupted 47 hospitals across Europe in early 2025, attributed to the LockBit 4.0 syndicate.'),
('world', 'defence', 'China''s J-35A stealth fighter jet officially entered service with the PLA Air Force in late 2024.'),
('world', 'cyber',   'The UN adopted a global cybercrime treaty in 2024, signed by 140 nations, setting binding norms for cyber operations.'),
('world', 'defence', 'Russia deployed Zircon hypersonic missiles operationally in the Black Sea Fleet, capable of Mach 8+ speeds.'),
('world', 'cyber',   'Microsoft reported state-sponsored hackers compromised US government email accounts via a forged authentication token.'),
('world', 'defence', 'South Korea and the US conducted Freedom Shield, their largest ever combined live-fire exercise with 40,000 troops.'),
('world', 'cyber',   'Interpol Operation Synergia II dismantled over 22,000 malicious cyber infrastructures across 95 countries in 2024.'),
('world', 'defence', 'Israel''s Iron Dome intercepted over 3,000 projectiles during 2024 conflicts, achieving a 97% success rate.'),
('world', 'cyber',   'A supply-chain attack on the XZ Utils Linux library came within hours of compromising millions of servers worldwide.');


-- ============================================================
--  Step 2: Photo Strip table
-- ============================================================

CREATE TABLE IF NOT EXISTS photo_strip (
    id          SERIAL PRIMARY KEY,
    title       TEXT NOT NULL,
    category    TEXT NOT NULL,
    pub_date    TEXT NOT NULL,
    description TEXT NOT NULL,
    image_url   TEXT NOT NULL,
    sort_order  INT  NOT NULL DEFAULT 0,
    created_at  TIMESTAMPTZ DEFAULT NOW()
);

-- ── Seed data (mirrors the 8 hardcoded items in Final.html) ──

INSERT INTO photo_strip (title, category, pub_date, description, image_url, sort_order) VALUES
('Air Power Rising',                  'Indian Defence', 'March 28, 2026', 'India''s air force has seen a dramatic surge in operational capability following the induction of Tejas Mk-1A squadrons and the recent MRFA procurement decision, marking a generational leap in domestic aerospace defence manufacturing.', 'https://images.unsplash.com/photo-1504711434969-e33886168f5c?w=400&h=220&fit=crop', 80),
('Cyber Warfare Escalates',           'Cyber Security', 'March 25, 2026', 'State-sponsored hacking groups have intensified attacks on critical infrastructure across Asia-Pacific, with India''s CERT-In logging a record number of intrusion attempts targeting power grids and financial networks in Q1 2026.', 'https://images.unsplash.com/photo-1580128660010-fd027e1e587a?w=400&h=220&fit=crop', 70),
('Naval Dominance in the Indian Ocean','Indian Navy',   'March 22, 2026', 'INS Vikrant''s first full carrier strike group exercise demonstrated India''s growing blue-water capability, with coordinated drills spanning over 800,000 sq km of the Indian Ocean Region alongside allied naval forces.', 'https://images.unsplash.com/photo-1521295121783-8a321d551ad2?w=400&h=220&fit=crop', 60),
('Border Infrastructure Push',        'Indian Army',   'March 19, 2026', 'India has fast-tracked construction of over 60 strategic roads and tunnels along the LAC in Ladakh and Arunachal Pradesh, enhancing troop mobilisation speed and logistics depth in high-altitude theatres.', 'https://images.unsplash.com/photo-1532375810709-75b1da00537c?w=400&h=220&fit=crop', 50),
('Missile Shield Expands',            'Indian Defence', 'March 15, 2026', 'The Phase-II of India''s Ballistic Missile Defence system passed final user trials, offering layered interception capability against short and medium-range ballistic missiles at altitudes up to 150 km.', 'https://images.unsplash.com/photo-1542621334-a254cf47733d?w=400&h=220&fit=crop', 40),
('NATO''s Eastern Flank Fortified',   'World Affairs', 'March 12, 2026', 'NATO has completed deployment of its enhanced Forward Presence battalions across Estonia, Latvia, Lithuania and Poland, backed by pre-positioned heavy armour and new air-defence batteries along the eastern border.', 'https://images.unsplash.com/photo-1570126618953-d437176e8c79?w=400&h=220&fit=crop', 30),
('Quantum Cryptography Breakthrough', 'Cyber Security', 'March 9, 2026',  'Indian scientists at IISc Bengaluru demonstrated a working quantum key distribution network over a 120 km fibre link, a milestone that could underpin next-generation secure military communications.', 'https://images.unsplash.com/photo-1593508512255-86ab42a8e620?w=400&h=220&fit=crop', 20),
('Hypersonic Race Intensifies',       'World Affairs', 'March 5, 2026',  'Russia, China and the US are locked in a three-way race to field operational hypersonic glide vehicles, with each nation conducting multiple test flights in early 2026 and accelerating production timelines.', 'https://images.unsplash.com/photo-1614064641938-3bbee52942c7?w=400&h=220&fit=crop', 10);


-- ============================================================
--  Step 3: Indian Defence Articles table
--  Feeds the "All The News" (ATN) section on the frontend
--  and the Articles manager in Admin.
-- ============================================================

CREATE TABLE IF NOT EXISTS indian_defence (
    id          SERIAL PRIMARY KEY,
    title       TEXT        NOT NULL,
    summary     TEXT        NOT NULL DEFAULT '',
    body        TEXT        NOT NULL DEFAULT '',
    category    TEXT        NOT NULL
                    CHECK (category IN ('army','navy','airforce','cyber','world','drdo')),
    tag         TEXT        NOT NULL DEFAULT '',
    author      TEXT        NOT NULL DEFAULT '',
    pub_date    TEXT        NOT NULL,           -- human-readable, e.g. "April 1, 2026"
    image_url   TEXT        NOT NULL DEFAULT '',
    is_hero              BOOLEAN     NOT NULL DEFAULT FALSE,  -- appears in the 2 large hero cards
    is_featured          BOOLEAN     NOT NULL DEFAULT FALSE,  -- appears in Top News grid (Final.html)
    is_indiandef_featured BOOLEAN    NOT NULL DEFAULT FALSE,  -- pinned to IndianDef featured section per category
    is_trending_now      BOOLEAN     NOT NULL DEFAULT FALSE,  -- shown in Trending Now sidebar (page-scoped)
    status      TEXT        NOT NULL DEFAULT 'published'
                    CHECK (status IN ('published','draft')),
    created_at  TIMESTAMPTZ DEFAULT NOW()
);

-- ── Seed data (mirrors ATN_DATA in Final.html) ──────────────

INSERT INTO indian_defence
    (title, summary, category, tag, author, pub_date, image_url, is_hero, status)
VALUES
-- ── latest (hero) ──
('India''s defence exports cross ₹38,000 crore milestone driven by BrahMos and Tejas programmes',
 'India''s defence exports surged 62.6 % to a record ₹38,424 crore in FY2025-26, driven by missiles, radar systems and artillery.',
 'airforce','exports','Arjun Sharma','April 1, 2026',
 'https://images.unsplash.com/photo-1606761568499-6d2451b23c66?w=600&q=80', TRUE, 'published'),

('INS Vikrant carrier strike group completes first full combat-readiness exercise in the Indian Ocean',
 'INS Vikrant led coordinated carrier drills spanning over 800,000 sq km of the Indian Ocean Region.',
 'navy','vikrant','Priya Nair','March 30, 2026',
 'https://images.unsplash.com/photo-1521295121783-8a321d551ad2?w=600&q=80', TRUE, 'published'),

-- ── latest (list) ──
('Tejas Mk-1A induction accelerates as HAL delivers first batch ahead of schedule',
 'HAL handed over the first production Tejas Mk-1A jets to the IAF ahead of the contractual timeline.',
 'airforce','tejas','','March 28, 2026',
 'https://images.unsplash.com/photo-1504711434969-e33886168f5c?w=200&q=80', FALSE, 'published'),

('CERT-In logs record 1.6 million cybersecurity incidents in FY2025-26',
 'India''s cyber emergency response team reported a 3× rise in incidents, targeting critical infrastructure.',
 'cyber','cert-in','','March 27, 2026',
 'https://images.unsplash.com/photo-1580128660010-fd027e1e587a?w=200&q=80', FALSE, 'published'),

('India fast-tracks 60 strategic border roads along LAC in Ladakh and Arunachal',
 'BRO completed 60 roads and tunnels along the Line of Actual Control, boosting troop logistics.',
 'army','lac','','March 25, 2026',
 'https://images.unsplash.com/photo-1532375810709-75b1da00537c?w=200&q=80', FALSE, 'published'),

('Phase-II ballistic missile defence shield clears final user trials successfully',
 'India''s BMD Phase-II offers layered interception against missiles at altitudes up to 150 km.',
 'airforce','bmd','','March 24, 2026',
 'https://images.unsplash.com/photo-1542621334-a254cf47733d?w=200&q=80', FALSE, 'published'),

('NATO completes enhanced Forward Presence deployment across eastern Europe',
 'NATO forward-deployed heavy armour and air-defence batteries along its eastern flank.',
 'world','nato','','March 22, 2026',
 'https://images.unsplash.com/photo-1570126618953-d437176e8c79?w=200&q=80', FALSE, 'published'),

('IISc demonstrates 120 km quantum key distribution network for military comms',
 'Indian scientists achieved a working QKD network, paving the way for quantum-secure defence communications.',
 'cyber','quantum','','March 20, 2026',
 'https://images.unsplash.com/photo-1593508512255-86ab42a8e620?w=200&q=80', FALSE, 'published'),

-- ── army ──
('Indian Army completes deployment of K9 Vajra self-propelled howitzers along northern borders',
 'The K9 Vajra batteries are now fully operational in high-altitude sectors facing China.',
 'army','k9-vajra','Col. R. Mehta (Retd.)','April 1, 2026',
 'https://images.unsplash.com/photo-1532375810709-75b1da00537c?w=600&q=80', FALSE, 'published'),

('Exercise Himvijay demonstrates multi-domain warfare capability in high-altitude terrain',
 'The annual exercise tested integrated air-land-cyber operations at altitudes above 14,000 feet.',
 'army','exercise','Suresh Pillai','March 29, 2026',
 'https://images.unsplash.com/photo-1542621334-a254cf47733d?w=600&q=80', FALSE, 'published'),

('Army inducts first batch of Zorawar light tanks designed for Ladakh operations',
 'Zorawar, the domestically developed light tank, fills a critical gap for high-altitude armoured warfare.',
 'army','zorawar','','March 27, 2026',
 'https://images.unsplash.com/photo-1504711434969-e33886168f5c?w=200&q=80', FALSE, 'published'),

('Over 60 strategic roads completed along LAC enhancing rapid troop mobilisation',
 'The roads cut transit times to forward posts by up to 40 %, a transformational logistics gain.',
 'army','lac','','March 25, 2026',
 'https://images.unsplash.com/photo-1570126618953-d437176e8c79?w=200&q=80', FALSE, 'published'),

('Indian Army cyber warriors neutralise 100+ state-sponsored intrusions in 2025',
 'The Army Cyber Group blocked attacks on military networks attributed to state-sponsored APT groups.',
 'army','cyber','','March 23, 2026',
 'https://images.unsplash.com/photo-1580128660010-fd027e1e587a?w=200&q=80', FALSE, 'published'),

('Astra Mk-2 beyond-visual-range missile to be integrated on Army drones by 2027',
 'DRDO plans to weaponise medium-altitude drones with the Astra Mk-2 air-to-air missile.',
 'army','astra','','March 21, 2026',
 'https://images.unsplash.com/photo-1614064641938-3bbee52942c7?w=200&q=80', FALSE, 'published'),

('Atal Tunnel expansion enables year-round supply to Siachen and Daulat Beg Oldie',
 'The extended tunnel network ensures logistics continuity to the world''s highest battlefield.',
 'army','tunnel','','March 19, 2026',
 'https://images.unsplash.com/photo-1532375810709-75b1da00537c?w=200&q=80', FALSE, 'published'),

('Army to field AI-powered surveillance drones along the entire LoC by year end',
 'Swarms of AI-guided drones will provide continuous intelligence, surveillance and reconnaissance.',
 'army','drone','','March 17, 2026',
 'https://images.unsplash.com/photo-1542621334-a254cf47733d?w=200&q=80', FALSE, 'published'),

-- ── navy ──
('INS Vikrant leads carrier strike group in largest Indian Ocean exercise spanning 800,000 sq km',
 'The exercise tested power-projection, anti-submarine and air-defence scenarios at extended range.',
 'navy','vikrant','Cdr. Anita Rao (Retd.)','April 1, 2026',
 'https://images.unsplash.com/photo-1521295121783-8a321d551ad2?w=600&q=80', FALSE, 'published'),

('Project 75-I submarine programme clears Cabinet Committee on Security for final procurement',
 'Six advanced submarines with air-independent propulsion will join the fleet by 2032.',
 'navy','submarine','Vikram Sood','March 28, 2026',
 'https://images.unsplash.com/photo-1593508512255-86ab42a8e620?w=600&q=80', FALSE, 'published'),

('BrahMos NG supersonic missile successfully tested from INS Mormugao destroyer',
 'The next-generation BrahMos is lighter and stealthier, extending India''s naval strike envelope.',
 'navy','brahmos','','March 26, 2026',
 'https://images.unsplash.com/photo-1521295121783-8a321d551ad2?w=200&q=80', FALSE, 'published'),

('India commissions second nuclear ballistic missile submarine INS Arighaat',
 'INS Arighaat strengthens India''s nuclear triad, carrying the K-15 Sagarika submarine-launched ballistic missile.',
 'navy','ssbn','','March 24, 2026',
 'https://images.unsplash.com/photo-1504711434969-e33886168f5c?w=200&q=80', FALSE, 'published'),

('Indian Navy to operate MQ-9B SeaGuardian drones across all three maritime commands',
 'The long-endurance drones will dramatically improve surveillance across the Indian Ocean.',
 'navy','drone','','March 22, 2026',
 'https://images.unsplash.com/photo-1614064641938-3bbee52942c7?w=200&q=80', FALSE, 'published'),

('Navy inducts MH-60R Romeo multi-role helicopters for anti-submarine warfare',
 'The Romeo helicopters bring advanced sonar, torpedoes and anti-ship missiles to the fleet.',
 'navy','helicopter','','March 20, 2026',
 'https://images.unsplash.com/photo-1580128660010-fd027e1e587a?w=200&q=80', FALSE, 'published'),

('India and Maldives sign maritime security pact restoring bilateral naval cooperation',
 'The pact includes joint patrols, coast-guard training and EEZ surveillance in the Indian Ocean.',
 'navy','diplomacy','','March 18, 2026',
 'https://images.unsplash.com/photo-1570126618953-d437176e8c79?w=200&q=80', FALSE, 'published'),

('INS Tarkash concludes counter-piracy patrol in Gulf of Aden escorting 40 vessels',
 'The frigate completed its deployment providing safe passage through the piracy-prone corridor.',
 'navy','patrol','','March 16, 2026',
 'https://images.unsplash.com/photo-1593508512255-86ab42a8e620?w=200&q=80', FALSE, 'published'),

-- ── airforce ──
('IAF inducts first Tejas Mk-1A squadron at Sulur Air Force Station, Coimbatore',
 'No. 18 Flying Bullets becomes the first fully operational Tejas Mk-1A squadron.',
 'airforce','tejas','Wg. Cdr. D. Nath (Retd.)','April 1, 2026',
 'https://images.unsplash.com/photo-1606761568499-6d2451b23c66?w=600&q=80', FALSE, 'published'),

('Astra Mk-2 beyond-visual-range missile completes all captive and live firing trials with IAF',
 'The Astra Mk-2 achieves a 110 km range, matching European and Chinese BVR missiles.',
 'airforce','astra','Kavitha Reddy','March 29, 2026',
 'https://images.unsplash.com/photo-1542621334-a254cf47733d?w=600&q=80', FALSE, 'published'),

('India shortlists Dassault Rafale Marine and F/A-18 Super Hornet for carrier-borne MRFA role',
 'The Navy will choose between two battle-tested jets for INS Vikrant''s fighter complement.',
 'airforce','mrfa','','March 27, 2026',
 'https://images.unsplash.com/photo-1504711434969-e33886168f5c?w=200&q=80', FALSE, 'published'),

('Exercise Tasman Saber sees IAF Su-30MKI operate from RAAF Base Darwin for first time',
 'Joint exercises with Australia deepened interoperability and demonstrated power-projection.',
 'airforce','exercise','','March 25, 2026',
 'https://images.unsplash.com/photo-1614064641938-3bbee52942c7?w=200&q=80', FALSE, 'published'),

('AMCA fifth-generation fighter programme enters detailed design phase at ADA Bengaluru',
 'India''s stealth fighter cleared the preliminary design review and advances to detailed engineering.',
 'airforce','amca','','March 23, 2026',
 'https://images.unsplash.com/photo-1570126618953-d437176e8c79?w=200&q=80', FALSE, 'published'),

('IAF activates advanced landing ground at Nyoma for high-altitude jet operations',
 'The Nyoma ALG in Ladakh is now operational for fighter jets, a strategic leap near the LAC.',
 'airforce','ladakh','','March 21, 2026',
 'https://images.unsplash.com/photo-1532375810709-75b1da00537c?w=200&q=80', FALSE, 'published'),

('C-295 transport aircraft production begins at Tata Advanced Systems plant in Vadodara',
 'India''s first military aircraft manufactured on home soil will equip IAF transport squadrons.',
 'airforce','c295','','March 19, 2026',
 'https://images.unsplash.com/photo-1580128660010-fd027e1e587a?w=200&q=80', FALSE, 'published'),

('Airborne Warning and Control System upgrade for existing fleet approved by defence ministry',
 'The upgraded AWACS will feature advanced radar, ESM and a new battle-management system.',
 'airforce','awacs','','March 17, 2026',
 'https://images.unsplash.com/photo-1593508512255-86ab42a8e620?w=200&q=80', FALSE, 'published');


-- ══════════════════════════════════════════════════════════════
-- World News table
-- ══════════════════════════════════════════════════════════════

CREATE TABLE IF NOT EXISTS world_news (
    id          SERIAL PRIMARY KEY,
    title       TEXT        NOT NULL,
    summary     TEXT        NOT NULL DEFAULT '',
    body        TEXT        NOT NULL DEFAULT '',      -- full article body (markdown supported)
    tag         TEXT        NOT NULL DEFAULT '',      -- e.g. 'geopolitics', 'conflict'
    pub_date    TEXT        NOT NULL,
    image_url   TEXT        NOT NULL DEFAULT '',
    is_trending     BOOLEAN     NOT NULL DEFAULT FALSE,  -- appears in Trending column (large card)
    is_trending_now BOOLEAN     NOT NULL DEFAULT FALSE,  -- shown in Trending Now sidebar (page-scoped)
    status      TEXT        NOT NULL DEFAULT 'published'
                    CHECK (status IN ('published','draft')),
    created_at  TIMESTAMPTZ DEFAULT NOW()
);

-- Seed data
INSERT INTO world_news (title, summary, pub_date, image_url, is_trending, status) VALUES

-- Trending (large cards, left column)
('G7 leaders agree on landmark AI governance framework at Tokyo summit',
 'G7 heads of state signed a binding framework establishing common standards for frontier AI development and deployment.',
 'April 2, 2026',
 'https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?w=600&q=80', TRUE, 'published'),

('Ukraine and Russia hold first direct ceasefire talks in three years in Istanbul',
 'Delegations from Kyiv and Moscow met face-to-face for the first time since 2022, with Turkey and the UN mediating.',
 'April 1, 2026',
 'https://images.unsplash.com/photo-1529107386315-e1a2ed48a620?w=600&q=80', TRUE, 'published'),

('South China Sea tensions rise as Philippines and China vessels clash near Scarborough Shoal',
 'A confrontation between Philippine coast guard ships and Chinese vessels has raised fears of a broader maritime incident.',
 'March 31, 2026',
 'https://images.unsplash.com/photo-1504711434969-e33886168f5c?w=600&q=80', TRUE, 'published'),

('NATO activates rapid deployment force in response to Baltic Sea incident',
 'The Alliance put its Very High Readiness Joint Task Force on alert following an underwater cable sabotage incident.',
 'March 30, 2026',
 'https://images.unsplash.com/photo-1542621334-a254cf47733d?w=600&q=80', TRUE, 'published'),

('UN Security Council passes resolution on humanitarian corridors in Sudan',
 'After weeks of negotiations, all five permanent members backed a resolution mandating safe passage for aid convoys.',
 'March 29, 2026',
 'https://images.unsplash.com/photo-1614064641938-3bbee52942c7?w=600&q=80', TRUE, 'published'),

('Taiwan Strait military exercises draw sharp response from Washington and Tokyo',
 'China conducted live-fire drills near the median line, prompting a joint statement from the US and Japanese defence ministers.',
 'March 28, 2026',
 'https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?w=600&q=80', TRUE, 'published'),

-- Latest (small cards, right column)
('Iran nuclear talks resume in Vienna amid new IAEA inspection demands',
 'Negotiators returned to the table as the IAEA pressed for expanded access to undeclared sites.',
 'April 2, 2026',
 'https://images.unsplash.com/photo-1606761568499-6d2451b23c66?w=200&q=80', FALSE, 'published'),

('EU imposes sweeping sanctions on North Korean arms dealers supplying Russia',
 'Brussels blacklisted 47 individuals and 12 entities linked to the transfer of artillery shells to Russian forces.',
 'April 2, 2026',
 'https://images.unsplash.com/photo-1521295121783-8a321d551ad2?w=200&q=80', FALSE, 'published'),

('Saudi Arabia and Israel sign historic Abraham Accords extension at White House',
 'The deal includes security guarantees, joint investment zones and a new air corridor between Tel Aviv and Riyadh.',
 'April 1, 2026',
 'https://images.unsplash.com/photo-1593508512255-86ab42a8e620?w=200&q=80', FALSE, 'published'),

('Myanmar junta loses control of Mandalay as resistance forces advance',
 'The People''s Defence Force seized key infrastructure in Myanmar''s second-largest city after weeks of fighting.',
 'March 31, 2026',
 'https://images.unsplash.com/photo-1532375810709-75b1da00537c?w=200&q=80', FALSE, 'published'),

('Japan unveils record defence budget for 2026 including new destroyer class',
 'Tokyo approved a ¥8.9 trillion defence budget, funding two Aegis destroyers and expanded missile stockpiles.',
 'March 30, 2026',
 'https://images.unsplash.com/photo-1570126618953-d437176e8c79?w=200&q=80', FALSE, 'published'),

('African Union summit endorses continental peacekeeping force for Sahel region',
 'AU leaders approved a 10,000-strong standby force to replace the departing French Barkhane mission.',
 'March 29, 2026',
 'https://images.unsplash.com/photo-1580128660010-fd027e1e587a?w=200&q=80', FALSE, 'published'),

('Pakistan and Afghanistan border clashes displace thousands in Khyber district',
 'Cross-border shelling between Pakistani and Taliban forces has forced over 40,000 civilians to flee.',
 'March 28, 2026',
 'https://images.unsplash.com/photo-1504711434969-e33886168f5c?w=200&q=80', FALSE, 'published'),

('UK parliament passes Cyber Security Act granting GCHQ expanded digital powers',
 'The landmark bill gives GCHQ authority to pre-emptively disrupt foreign state cyber operations targeting UK infrastructure.',
 'March 27, 2026',
 'https://images.unsplash.com/photo-1542621334-a254cf47733d?w=200&q=80', FALSE, 'published');


-- ============================================================
--  Step 4: Expert Voices
--  (Defence at a Glance removed — now static in IndianDef.html)
-- ============================================================

CREATE TABLE IF NOT EXISTS expert_voices (
    id         SERIAL PRIMARY KEY,
    name       TEXT        NOT NULL,
    role       TEXT        NOT NULL,
    quote      TEXT        NOT NULL,
    tag        TEXT        NOT NULL DEFAULT '',
    img_url    TEXT        NOT NULL DEFAULT '',
    sort_order INT         NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Seed the 3 default voices
INSERT INTO expert_voices (name, role, quote, tag, img_url, sort_order) VALUES
('Lt. Gen. (Retd.) P. Nair', 'Former VCOAS, Strategic Forces',
 'The MIRV capability fundamentally alters South Asia''s strategic calculus. India has signalled it can saturate any missile defence system — this is deterrence by denial in its purest form.',
 'Nuclear Strategy', '', 10),
('Capt. (Retd.) S. Iyer', 'Naval Analyst, IDSA Fellow',
 'India''s carrier-based aviation programme is 15 years behind schedule, but INS Vikrant is proving that the institutional knowledge has been preserved. The next carrier should come far faster.',
 'Naval Affairs', '', 20),
('Dr. A. Krishnan', 'Aerospace Analyst, CLAWS',
 'The Tejas Mk-1A''s delayed delivery is a supply chain problem, not a design failure. Once HAL crosses the 16-aircraft-per-year threshold, the IAF''s fighter gap will close rapidly through the 2030s.',
 'Air Power', '', 30)
ON CONFLICT DO NOTHING;
-- ── Migration: add is_indiandef_featured if upgrading existing DB ──────────────
ALTER TABLE indian_defence
  ADD COLUMN IF NOT EXISTS is_indiandef_featured BOOLEAN NOT NULL DEFAULT FALSE;

-- ── Contact form submissions ───────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS contact_submissions (
    id           SERIAL      PRIMARY KEY,
    name         TEXT        NOT NULL,
    email        TEXT        NOT NULL,
    organisation TEXT,
    subject      TEXT        NOT NULL DEFAULT 'General Enquiry',
    message      TEXT        NOT NULL,
    ip_address   TEXT,
    is_read      BOOLEAN     NOT NULL DEFAULT FALSE,
    created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_contact_created ON contact_submissions (created_at DESC);


-- ============================================================
--  Indexes for is_trending_now (added in V16)
-- ============================================================

CREATE INDEX IF NOT EXISTS idx_id_status_is_trending_now_category
  ON indian_defence (status, is_trending_now, category);

CREATE INDEX IF NOT EXISTS idx_wn_status_is_trending_now
  ON world_news (status, is_trending_now, created_at);

-- ── Migration guard: add is_trending_now if upgrading existing DB ──────────
ALTER TABLE indian_defence
  ADD COLUMN IF NOT EXISTS is_trending_now BOOLEAN NOT NULL DEFAULT FALSE;

ALTER TABLE world_news
  ADD COLUMN IF NOT EXISTS is_trending_now BOOLEAN NOT NULL DEFAULT FALSE;
