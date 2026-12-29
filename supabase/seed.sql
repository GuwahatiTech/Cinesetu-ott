-- CineSetu OTT — Stage 2 Idempotent Demo Seed Script
-- File: supabase/seed.sql
-- Status: PREPARED FOR MANUAL REVIEW (DO NOT AUTO-APPLY TO PRODUCTION)
--
-- Seeds:
--   1. All 12 genres from src/data/genres.ts
--   2. All 30 fictional DEMO movies from src/data/movies.ts
--   3. All movie_genres relations
--
-- Safety notes:
--   - Safe to re-run (uses ON CONFLICT ... DO UPDATE / DO NOTHING).
--   - Sets is_demo_content = true, video_url = NULL, trailer_url = NULL.
--   - Contains NO user accounts, NO passwords, and NO admin roles.

BEGIN;

-- ---------------------------------------------------------------------------
-- 1. Genres (12 rows)
-- ---------------------------------------------------------------------------
INSERT INTO public.genres (id, label, slug, description, accent_color, sort_order)
VALUES
  ('Action', 'Action', 'action', 'High-stakes chases, tactical thrillers, and visceral set pieces.', '#dc2626', 1),
  ('Adventure', 'Adventure', 'adventure', 'Journeys across rivers, mountain passes, and uncharted terrain.', '#d97706', 2),
  ('Comedy', 'Comedy', 'comedy', 'Sharp wit, warm family humour, and slice-of-life stories.', '#eab308', 3),
  ('Drama', 'Drama', 'drama', 'Intimate character studies and emotional regional storytelling.', '#a3a3a3', 4),
  ('Romance', 'Romance', 'romance', 'Tender love stories shaped by music, seasons, and memory.', '#e11d48', 5),
  ('Thriller', 'Thriller', 'thriller', 'Suspenseful mysteries and relentless psychological tension.', '#ef4444', 6),
  ('Horror', 'Horror', 'horror', 'Atmospheric folklore terror and late-night supernatural chills.', '#991b1b', 7),
  ('Mystery', 'Mystery', 'mystery', 'Whodunits, hidden archives, and quiet investigative puzzles.', '#6366f1', 8),
  ('Documentary', 'Documentary', 'documentary', 'Real landscapes, cultural traditions, and human portraits.', '#0ea5e9', 9),
  ('Animation', 'Animation', 'animation', 'Hand-crafted visual worlds for curious viewers of all ages.', '#14b8a6', 10),
  ('Family', 'Family', 'family', 'Heartwarming cinema designed for shared evening viewing.', '#22c55e', 11),
  ('Historical', 'Historical', 'historical', 'Period epics rooted in memory, architecture, and heritage.', '#b45309', 12)
ON CONFLICT (id) DO UPDATE SET
  label = EXCLUDED.label,
  slug = EXCLUDED.slug,
  description = EXCLUDED.description,
  accent_color = EXCLUDED.accent_color,
  sort_order = EXCLUDED.sort_order;

-- ---------------------------------------------------------------------------
-- 2. Demo Movies (30 rows — 10 Assamese, 10 Hindi, 10 English)
-- ---------------------------------------------------------------------------
INSERT INTO public.movies (
  id, slug, title, description, language, language_label, sub_categories,
  release_year, duration_minutes, rating, age_rating, poster_url, backdrop_url,
  artwork_theme, access_type, is_featured, is_trending, is_latest,
  is_popular_in_assam, is_classic, is_award_winning, is_demo_content, is_published,
  cast_members, director, subtitles, audio_tracks, video_url, trailer_url
)
VALUES
  ('as-river-of-dawn', 'as-river-of-dawn', 'Luit at Dawn (DEMO)', 'An ageing ferryman on the Brahmaputra carries three strangers across the morning mist toward Majuli, each concealing a letter that could reshape an entire island village.', 'assamese'::public.language_code, 'Assamese', ARRAY['Feature Films', 'New Releases', 'Award-Winning']::text[], 2026, 134, 8.9, 'U/A 13+'::public.age_rating, '/src/assets/images/hero_brahmaputra_dawn_1798482938885.jpg', '/src/assets/images/hero_brahmaputra_dawn_1798482938885.jpg', '{"from":"#3b2412","via":"#19262a","to":"#090909","accent":"#f59e0b","objectPosition":"72% 60%","motif":"river"}'::jsonb, 'PREMIUM'::public.access_type, true, true, true, true, false, true, true, true, ARRAY['Ritupon Boruah', 'Niharika Das', 'Pronob Kalita', 'Ananya Hazarika']::text[], 'Bhaskarjyoti Saikia', ARRAY['English', 'Hindi', 'Assamese']::text[], ARRAY['Assamese 5.1', 'Assamese Stereo']::text[], NULL, NULL),
  ('as-lanterns-of-dibrugarh', 'as-lanterns-of-dibrugarh', 'Lanterns in the Tea Mist (DEMO)', 'Two childhood friends reunite at an Upper Assam tea estate during the monsoon, confronting family secrets left behind in an old wooden bungalow veranda.', 'assamese'::public.language_code, 'Assamese', ARRAY['Feature Films', 'New Releases', 'Independent']::text[], 2026, 118, 8.5, 'U'::public.age_rating, '/src/assets/images/assam_tea_twilight_1798482941113.jpg', '/src/assets/images/assam_tea_twilight_1798482941113.jpg', '{"from":"#102a22","via":"#162536","to":"#090909","accent":"#fbbf24","objectPosition":"76% 52%","motif":"lantern"}'::jsonb, 'FREE'::public.access_type, true, true, true, true, false, false, true, true, ARRAY['Gargi Goswami', 'Siddhartha Phukan', 'Mousumi Deka']::text[], 'Pallabi Mahanta', ARRAY['English', 'Assamese']::text[], ARRAY['Assamese Stereo']::text[], NULL, NULL),
  ('as-golden-barge', 'as-golden-barge', 'The Golden Barge (DEMO)', 'A restored fictional tribute to classic 1980s Brahmaputra storytelling, following a traveling theatre troupe sailing from Goalpara to Tezpur before the floods arrive.', 'assamese'::public.language_code, 'Assamese', ARRAY['Classics', 'Award-Winning']::text[], 1986, 142, 9.1, 'U'::public.age_rating, '', '/src/assets/images/hero_brahmaputra_dawn_1798482938885.jpg', '{"from":"#4a2c10","via":"#26180c","to":"#0d0d0d","accent":"#f59e0b","motif":"river"}'::jsonb, 'FREE'::public.access_type, false, false, false, true, true, true, true, true, ARRAY['Bikramjit Barman', 'Runumi Talukdar', 'Hemanta Sarma']::text[], 'Nagen Bora', ARRAY['English', 'Hindi']::text[], ARRAY['Assamese Mono (Restored Demo)']::text[], NULL, NULL),
  ('as-echoes-kaziranga', 'as-echoes-kaziranga', 'Echoes of Kaziranga (DEMO)', 'An intimate documentary portrait of wildlife trackers, forest rangers, and river communities preserving grasslands through changing monsoon seasons.', 'assamese'::public.language_code, 'Assamese', ARRAY['Independent', 'Award-Winning']::text[], 2025, 94, 8.7, 'U'::public.age_rating, '', '/src/assets/images/assam_tea_twilight_1798482941113.jpg', '{"from":"#123026","via":"#0d1f1b","to":"#090909","accent":"#34d399","motif":"horizon"}'::jsonb, 'FREE'::public.access_type, false, true, true, true, false, true, true, true, ARRAY['Debajit Rabha', 'Kangkan Chetia']::text[], 'Juri Baruah', ARRAY['English', 'Hindi', 'Assamese']::text[], ARRAY['Assamese Stereo', 'English Narration']::text[], NULL, NULL),
  ('as-monsoon-courtyard', 'as-monsoon-courtyard', 'Courtyard of Songs (DEMO)', 'Three generations of a Guwahati household prepare for their grandmother’s surprise Bihu homecoming, turning small misunderstandings into heartfelt comedy.', 'assamese'::public.language_code, 'Assamese', ARRAY['Family Entertainment', 'Feature Films']::text[], 2025, 122, 8.1, 'U'::public.age_rating, '', '/src/assets/images/assam_tea_twilight_1798482941113.jpg', '{"from":"#471b16","via":"#231312","to":"#0b0b0b","accent":"#fb923c","motif":"lantern"}'::jsonb, 'FREE'::public.access_type, false, true, true, true, false, false, true, true, ARRAY['Upasana Nath', 'Manas Pratim', 'Bina Choudhury']::text[], 'Raktim Gogoi', ARRAY['English', 'Assamese']::text[], ARRAY['Assamese 5.1']::text[], NULL, NULL),
  ('as-whispers-jorhat', 'as-whispers-jorhat', 'Whispers at Midnight Ghat (DEMO)', 'A skeptical journalist visiting a quiet riverside town uncovers folklore warnings surrounding an abandoned bamboo chapel that only echoes during dry winters.', 'assamese'::public.language_code, 'Assamese', ARRAY['New Releases', 'Independent']::text[], 2026, 109, 7.8, 'U/A 16+'::public.age_rating, '', '/src/assets/images/hero_brahmaputra_dawn_1798482938885.jpg', '{"from":"#2b0f13","via":"#120d12","to":"#090909","accent":"#ef4444","motif":"fog"}'::jsonb, 'PREMIUM'::public.access_type, false, true, true, true, false, false, true, true, ARRAY['Partha Hazarika', 'Dipti Konwar', 'Tridip Das']::text[], 'Arupjyoti Kalita', ARRAY['English', 'Hindi']::text[], ARRAY['Assamese 5.1']::text[], NULL, NULL),
  ('as-silk-loom', 'as-silk-loom', 'Threads of Sualkuchi (DEMO)', 'A young weaver refuses to sell her ancestral muga silk loom, turning a quiet village rivalry into an inspiring story of craft and sisterhood.', 'assamese'::public.language_code, 'Assamese', ARRAY['Classics', 'Family Entertainment', 'Award-Winning']::text[], 1997, 129, 8.8, 'U'::public.age_rating, '', '/src/assets/images/hero_brahmaputra_dawn_1798482938885.jpg', '{"from":"#3c2e12","via":"#1b1710","to":"#090909","accent":"#eab308","motif":"prism"}'::jsonb, 'FREE'::public.access_type, false, false, false, true, true, true, true, true, ARRAY['Purnima Devi', 'Kamal Lochan', 'Jhumki Borah']::text[], 'Pranabjyoti Deka', ARRAY['English']::text[], ARRAY['Assamese Mono (Restored Demo)']::text[], NULL, NULL),
  ('as-red-highway', 'as-red-highway', 'Highway 37 Crossing (DEMO)', 'When a courier truck breaks down between Nagaon and Kaziranga, a retired mechanic and a runaway musician race the night to recover a stolen archive.', 'assamese'::public.language_code, 'Assamese', ARRAY['Feature Films', 'New Releases']::text[], 2025, 131, 7.9, 'U/A 16+'::public.age_rating, '', '/src/assets/images/english_alpine_bridge_1798482940219.jpg', '{"from":"#1f1f29","via":"#2b1214","to":"#090909","accent":"#dc2626","motif":"noir"}'::jsonb, 'PREMIUM'::public.access_type, false, false, true, true, false, false, true, true, ARRAY['Diganta Sarma', 'Barsha Rani', 'Saurabh Gogoi']::text[], 'Nayanmoni Nath', ARRAY['English', 'Hindi']::text[], ARRAY['Assamese 5.1']::text[], NULL, NULL),
  ('as-paper-birds', 'as-paper-birds', 'Paper Birds Over Shillong (DEMO)', 'A hand-painted animated fable about two cousins chasing a migrating horn-bill across misty valleys and folk melodies of the Northeast.', 'assamese'::public.language_code, 'Assamese', ARRAY['Family Entertainment', 'Independent']::text[], 2024, 88, 8.4, 'U'::public.age_rating, '', '/src/assets/images/assam_tea_twilight_1798482941113.jpg', '{"from":"#142c3b","via":"#1b2030","to":"#090909","accent":"#38bdf8","motif":"horizon"}'::jsonb, 'FREE'::public.access_type, false, false, false, true, false, false, true, true, ARRAY['Voice: Tanvi Baruah', 'Voice: Arnav Kalita']::text[], 'Subhashini Roy', ARRAY['English', 'Hindi', 'Assamese']::text[], ARRAY['Assamese Stereo', 'English Stereo']::text[], NULL, NULL),
  ('as-winter-letters', 'as-winter-letters', 'Winter Letters to Goalpara (DEMO)', 'Set in 1974, a college librarian discovers decades of unsent postcards tucked inside poetry books, drawing her into an unforgettable cross-river mystery.', 'assamese'::public.language_code, 'Assamese', ARRAY['Classics', 'Award-Winning']::text[], 1992, 126, 8.6, 'U/A 13+'::public.age_rating, '', '/src/assets/images/hero_brahmaputra_dawn_1798482938885.jpg', '{"from":"#2b2029","via":"#18141a","to":"#090909","accent":"#e11d48","motif":"lantern"}'::jsonb, 'PREMIUM'::public.access_type, false, false, false, true, true, true, true, true, ARRAY['Malavika Bora', 'Pabitra Rabha']::text[], 'Hiren Medhi', ARRAY['English', 'Hindi']::text[], ARRAY['Assamese Mono (Restored Demo)']::text[], NULL, NULL),
  ('hi-rain-over-colaba', 'hi-rain-over-colaba', 'Rain Over Colaba (DEMO)', 'During the heaviest July downpour in a decade, a suspended detective tracks a vanished witness through neon-lit docks, jazz basements, and forgotten tram depots.', 'hindi'::public.language_code, 'Hindi', ARRAY['Bollywood', 'Independent']::text[], 2026, 138, 8.6, 'U/A 16+'::public.age_rating, '/src/assets/images/hindi_mumbai_noir_1798482940162.jpg', '/src/assets/images/hindi_mumbai_noir_1798482940162.jpg', '{"from":"#1e1b22","via":"#12151c","to":"#090909","accent":"#ef4444","objectPosition":"50% 45%","motif":"noir"}'::jsonb, 'PREMIUM'::public.access_type, true, true, true, false, false, false, true, true, ARRAY['Aarav Kulkarni', 'Meera Sengupta', 'Zafar Siddiqui', 'Rohan Verma']::text[], 'Vikramaditya Nair', ARRAY['English', 'Hindi']::text[], ARRAY['Hindi 5.1', 'Hindi Stereo']::text[], NULL, NULL),
  ('hi-fort-of-sand', 'hi-fort-of-sand', 'Fort of Amber Dust (DEMO)', 'In the twilight of a desert kingdom, a royal mapmaker and a rebel courier must protect a secret water treaty before dusk fractures the courtyard into war.', 'hindi'::public.language_code, 'Hindi', ARRAY['Bollywood']::text[], 2025, 156, 8.4, 'U/A 13+'::public.age_rating, '/src/assets/images/hindi_desert_epic_1798482940377.jpg', '/src/assets/images/hindi_desert_epic_1798482940377.jpg', '{"from":"#472512","via":"#25140d","to":"#090909","accent":"#d97706","objectPosition":"48% 55%","motif":"fort"}'::jsonb, 'PREMIUM'::public.access_type, true, true, true, false, false, false, true, true, ARRAY['Karanveer Rathore', 'Devika Joshi', 'Harshvardhan Gill']::text[], 'Anirudh Deshmukh', ARRAY['English', 'Hindi', 'Assamese']::text[], ARRAY['Hindi Atmos (Demo Spec)', 'Hindi Stereo']::text[], NULL, NULL),
  ('hi-old-delhi-tiffin', 'hi-old-delhi-tiffin', 'The Midnight Tiffin Club (DEMO)', 'Four eccentric night-shift workers in Old Delhi accidentally turn a rooftop spice experiment into the city’s most talked-about secret supper club.', 'hindi'::public.language_code, 'Hindi', ARRAY['Bollywood']::text[], 2025, 121, 8.0, 'U'::public.age_rating, '', '/src/assets/images/hindi_desert_epic_1798482940377.jpg', '{"from":"#422014","via":"#1d1411","to":"#090909","accent":"#f97316","motif":"lantern"}'::jsonb, 'FREE'::public.access_type, false, true, true, false, false, false, true, true, ARRAY['Sameer Arora', 'Kritika Mishra', 'Paresh Tiwari']::text[], 'Shalini Kapoor', ARRAY['English', 'Hindi']::text[], ARRAY['Hindi 5.1']::text[], NULL, NULL),
  ('hi-shimla-postbox', 'hi-shimla-postbox', 'Postbox No. 14 (DEMO)', 'A classic nostalgic romance between a railway telegraph clerk and a classical violinist trading letters across foggy Himalayan stations during the 1970s.', 'hindi'::public.language_code, 'Hindi', ARRAY['Classics']::text[], 1978, 144, 8.9, 'U'::public.age_rating, '', '/src/assets/images/english_alpine_bridge_1798482940219.jpg', '{"from":"#381622","via":"#1d1016","to":"#090909","accent":"#f43f5e","motif":"fog"}'::jsonb, 'FREE'::public.access_type, false, false, false, false, true, false, true, true, ARRAY['Rajeshwar Sen', 'Sadhana Kulkarni', 'Mohan Joshi']::text[], 'Hrishikesh Pandey', ARRAY['English']::text[], ARRAY['Hindi Mono (Restored Demo)']::text[], NULL, NULL),
  ('hi-varanasi-gully', 'hi-varanasi-gully', 'Glass Bangles of Kashi (DEMO)', 'An independent character drama following a teenage apprentice balancing her grandfather’s dying glassworks and her dream of entering architecture school.', 'hindi'::public.language_code, 'Hindi', ARRAY['Independent']::text[], 2024, 112, 8.3, 'U/A 13+'::public.age_rating, '', '/src/assets/images/hindi_desert_epic_1798482940377.jpg', '{"from":"#3b1d2e","via":"#17121b","to":"#090909","accent":"#fbbf24","motif":"prism"}'::jsonb, 'FREE'::public.access_type, false, false, false, false, false, false, true, true, ARRAY['Ishita Dubey', 'Manoj Tripathi']::text[], 'Nandita Rao', ARRAY['English', 'Hindi']::text[], ARRAY['Hindi Stereo']::text[], NULL, NULL),
  ('hi-banyan-house', 'hi-banyan-house', 'The Banyan House (DEMO)', 'Inherited during the monsoon, an ancestral haveli outside Pune forces a young family to decode wall murals tied to a century-old disappearance.', 'hindi'::public.language_code, 'Hindi', ARRAY['Bollywood', 'Independent']::text[], 2026, 119, 7.7, 'A'::public.age_rating, '', '/src/assets/images/hindi_mumbai_noir_1798482940162.jpg', '{"from":"#2d0c0e","via":"#140a0b","to":"#090909","accent":"#dc2626","motif":"fog"}'::jsonb, 'PREMIUM'::public.access_type, false, true, true, false, false, false, true, true, ARRAY['Raghav Mehra', 'Tanya Sharma', 'Sudhir Verma']::text[], 'Kunal Bhattacharya', ARRAY['English', 'Hindi']::text[], ARRAY['Hindi 5.1']::text[], NULL, NULL),
  ('hi-metro-run', 'hi-metro-run', 'Last Train from Dadar (DEMO)', 'Over one breathless night, a paramedic carrying a rare medical dossier navigates gridlocked Mumbai junctions pursued by rival fixers.', 'hindi'::public.language_code, 'Hindi', ARRAY['Bollywood']::text[], 2025, 128, 7.9, 'U/A 16+'::public.age_rating, '', '/src/assets/images/hindi_mumbai_noir_1798482940162.jpg', '{"from":"#2a1616","via":"#14131c","to":"#090909","accent":"#ef4444","motif":"noir"}'::jsonb, 'FREE'::public.access_type, false, true, true, false, false, false, true, true, ARRAY['Kabir Malhotra', 'Neha Awasthi', 'Suresh Shetty']::text[], 'Rohit Kulkarni', ARRAY['English', 'Hindi']::text[], ARRAY['Hindi 5.1']::text[], NULL, NULL),
  ('hi-black-and-white-stage', 'hi-black-and-white-stage', 'Stage Light 1969 (DEMO)', 'A celebrated fictional classic chronicling a fiercely independent playwright fighting censorship inside a bustling Bombay theatre company.', 'hindi'::public.language_code, 'Hindi', ARRAY['Classics']::text[], 1969, 136, 9.0, 'U/A 13+'::public.age_rating, '', '/src/assets/images/hindi_mumbai_noir_1798482940162.jpg', '{"from":"#2a2a2e","via":"#161618","to":"#090909","accent":"#d4d4d8","motif":"prism"}'::jsonb, 'PREMIUM'::public.access_type, false, false, false, false, true, false, true, true, ARRAY['Devendra Chaturvedi', 'Kamini Rao']::text[], 'Shyamal Sen', ARRAY['English']::text[], ARRAY['Hindi Mono (Restored Demo)']::text[], NULL, NULL),
  ('hi-monsoon-notes', 'hi-monsoon-notes', 'Chai & Raindrops (DEMO)', 'Two rival radio podcasters stuck at a hill-station bus stand during a landslide discover they have more in common than their playlists.', 'hindi'::public.language_code, 'Hindi', ARRAY['Bollywood']::text[], 2024, 114, 7.5, 'U'::public.age_rating, '', '/src/assets/images/assam_tea_twilight_1798482941113.jpg', '{"from":"#2b1b29","via":"#151821","to":"#090909","accent":"#fb7185","motif":"lantern"}'::jsonb, 'FREE'::public.access_type, false, false, false, false, false, false, true, true, ARRAY['Siddhant Joshi', 'Aditi Chatterjee']::text[], 'Farah Qureshi', ARRAY['English', 'Hindi']::text[], ARRAY['Hindi Stereo']::text[], NULL, NULL),
  ('hi-desert-songline', 'hi-desert-songline', 'Songlines of Thar (DEMO)', 'A richly photographed documentary tracing generations of folk string musicians walking across western Rajasthan’s changing dunes.', 'hindi'::public.language_code, 'Hindi', ARRAY['Independent']::text[], 2025, 96, 8.5, 'U'::public.age_rating, '', '/src/assets/images/hindi_desert_epic_1798482940377.jpg', '{"from":"#472c10","via":"#22180e","to":"#090909","accent":"#f59e0b","motif":"fort"}'::jsonb, 'PREMIUM'::public.access_type, false, false, true, false, false, false, true, true, ARRAY['Anwar Khan Ensemble']::text[], 'Meghna Bose', ARRAY['English', 'Hindi', 'Assamese']::text[], ARRAY['Hindi Stereo']::text[], NULL, NULL),
  ('en-meridian-station', 'en-meridian-station', 'Meridian Station (DEMO)', 'An isolated astronomer stationed on a North Atlantic sea cliff intercepts a repeating calibration signal that matches a ship missing since 1958.', 'english'::public.language_code, 'English', ARRAY['British', 'International']::text[], 2026, 141, 8.8, 'U/A 13+'::public.age_rating, '/src/assets/images/english_coastal_observatory_1798482942986.jpg', '/src/assets/images/english_coastal_observatory_1798482942986.jpg', '{"from":"#12202e","via":"#0e1620","to":"#090909","accent":"#60a5fa","objectPosition":"58% 45%","motif":"horizon"}'::jsonb, 'PREMIUM'::public.access_type, true, true, true, false, false, false, true, true, ARRAY['Claire Hargreaves', 'Daniel Okafor', 'Martin Lindqvist']::text[], 'Helena Cross', ARRAY['English', 'Hindi', 'Assamese']::text[], ARRAY['English 5.1', 'English Stereo']::text[], NULL, NULL),
  ('en-gorge-crossing', 'en-gorge-crossing', 'The Gorge Crossing (DEMO)', 'When an alpine avalanche seals both ends of a border pass, an envoy and a mountain rescue engineer must cross a failing steel span before first light.', 'english'::public.language_code, 'English', ARRAY['Hollywood']::text[], 2026, 127, 8.3, 'U/A 16+'::public.age_rating, '/src/assets/images/english_alpine_bridge_1798482940219.jpg', '/src/assets/images/english_alpine_bridge_1798482940219.jpg', '{"from":"#17232c","via":"#1d1414","to":"#090909","accent":"#dc2626","objectPosition":"68% 58%","motif":"fog"}'::jsonb, 'PREMIUM'::public.access_type, true, true, true, false, false, false, true, true, ARRAY['Marcus Reid', 'Sofia Alvarez', 'Thomas Weber']::text[], 'Grant Callahan', ARRAY['English', 'Hindi']::text[], ARRAY['English Atmos (Demo Spec)', 'English Stereo']::text[], NULL, NULL),
  ('en-harbour-bakery', 'en-harbour-bakery', 'Sundays at Harbour Bakery (DEMO)', 'An overworked architect returns to a rainy Scottish port town to sell her aunt’s corner bakery, only to fall for the rival town-council librarian.', 'english'::public.language_code, 'English', ARRAY['British']::text[], 2025, 108, 7.9, 'U'::public.age_rating, '', '/src/assets/images/english_coastal_observatory_1798482942986.jpg', '{"from":"#2b2219","via":"#171412","to":"#090909","accent":"#f59e0b","motif":"lantern"}'::jsonb, 'FREE'::public.access_type, false, true, true, false, false, false, true, true, ARRAY['Freya McAllister', 'Callum Scott', 'Niamh Byrne']::text[], 'Eleanor Wright', ARRAY['English', 'Hindi']::text[], ARRAY['English Stereo']::text[], NULL, NULL),
  ('en-quiet-attic', 'en-quiet-attic', 'Room Beneath the Eaves (DEMO)', 'Two audio restorers cataloging vintage vinyl recordings inside an English manor notice a recurring whispered voice pressed into the blank lead-out grooves.', 'english'::public.language_code, 'English', ARRAY['British', 'International']::text[], 2025, 102, 7.6, 'A'::public.age_rating, '', '/src/assets/images/english_coastal_observatory_1798482942986.jpg', '{"from":"#2a0f12","via":"#121015","to":"#090909","accent":"#ef4444","motif":"fog"}'::jsonb, 'PREMIUM'::public.access_type, false, false, true, false, false, false, true, true, ARRAY['Owen Bennett', 'Priya Patel']::text[], 'Simon Whitaker', ARRAY['English']::text[], ARRAY['English 5.1']::text[], NULL, NULL),
  ('en-clockwork-fox', 'en-clockwork-fox', 'The Clockwork Fox (DEMO)', 'An inventive animated tale following a young apprentice watchmaker and a brass mechanical fox hunting a lost comet map across floating rooftops.', 'english'::public.language_code, 'English', ARRAY['International', 'Hollywood']::text[], 2024, 97, 8.4, 'U'::public.age_rating, '', '/src/assets/images/english_alpine_bridge_1798482940219.jpg', '{"from":"#292116","via":"#13202a","to":"#090909","accent":"#38bdf8","motif":"prism"}'::jsonb, 'FREE'::public.access_type, false, true, false, false, false, false, true, true, ARRAY['Voice: Maya Lin', 'Voice: Hugh Mercer']::text[], 'Lucas Lind', ARRAY['English', 'Hindi', 'Assamese']::text[], ARRAY['English 5.1', 'English Stereo']::text[], NULL, NULL),
  ('en-glass-diplomat', 'en-glass-diplomat', 'The Glass Diplomat (DEMO)', 'Set in Cold War Vienna, a junior translator uncovers a quiet double-channel memo that could either stop a treaty collapse or end her career overnight.', 'english'::public.language_code, 'English', ARRAY['British', 'International']::text[], 2024, 132, 8.5, 'U/A 13+'::public.age_rating, '', '/src/assets/images/english_coastal_observatory_1798482942986.jpg', '{"from":"#232026","via":"#121216","to":"#090909","accent":"#e4e4e7","motif":"noir"}'::jsonb, 'PREMIUM'::public.access_type, false, false, false, false, false, false, true, true, ARRAY['Rebecca Shaw', 'Jonas Becker', 'Arthur Finch']::text[], 'Claire Dubois', ARRAY['English', 'Hindi']::text[], ARRAY['English 5.1']::text[], NULL, NULL),
  ('en-two-weeks-lisbon', 'en-two-weeks-lisbon', 'Detour in Lisbon (DEMO)', 'A comedy of missed ferries and borrowed scooters as two estranged siblings attempt to scatter their eccentric uncle’s vintage camera collection.', 'english'::public.language_code, 'English', ARRAY['International']::text[], 2023, 104, 7.4, 'U/A 13+'::public.age_rating, '', '/src/assets/images/hindi_desert_epic_1798482940377.jpg', '{"from":"#3d2a16","via":"#192226","to":"#090909","accent":"#fbbf24","motif":"horizon"}'::jsonb, 'FREE'::public.access_type, false, false, false, false, false, false, true, true, ARRAY['Benji Morales', 'Chloe Park']::text[], 'Mateo Silva', ARRAY['English']::text[], ARRAY['English Stereo']::text[], NULL, NULL),
  ('en-deep-fjord', 'en-deep-fjord', 'Beneath the Silent Fjord (DEMO)', 'An expansive documentary chronicling marine cartographers mapping ancient submerged river valleys along northern coastlines.', 'english'::public.language_code, 'English', ARRAY['International']::text[], 2025, 92, 8.6, 'U'::public.age_rating, '', '/src/assets/images/english_coastal_observatory_1798482942986.jpg', '{"from":"#0e2836","via":"#0a1620","to":"#090909","accent":"#22d3ee","motif":"river"}'::jsonb, 'FREE'::public.access_type, false, false, true, false, false, false, true, true, ARRAY['Dr. Astrid Solberg', 'Dr. Kenneth Ward']::text[], 'Soren Halvorsen', ARRAY['English', 'Hindi']::text[], ARRAY['English Stereo']::text[], NULL, NULL),
  ('en-harbor-heist', 'en-harbor-heist', 'Salt & Cipher (DEMO)', 'A sleek maritime action caper where a retired acoustic engineer is coerced into recovering an encrypted ledger aboard a fogbound research vessel.', 'english'::public.language_code, 'English', ARRAY['Hollywood']::text[], 2024, 124, 7.8, 'U/A 16+'::public.age_rating, '', '/src/assets/images/english_alpine_bridge_1798482940219.jpg', '{"from":"#1f1926","via":"#121218","to":"#090909","accent":"#dc2626","motif":"noir"}'::jsonb, 'PREMIUM'::public.access_type, false, true, false, false, false, false, true, true, ARRAY['Julian Vance', 'Lina Kovacs', 'Devon Brooks']::text[], 'Aaron Fletcher', ARRAY['English', 'Hindi']::text[], ARRAY['English 5.1']::text[], NULL, NULL),
  ('en-orchard-year', 'en-orchard-year', 'The Apple Orchard Year (DEMO)', 'A warm multi-generational family portrait capturing four changing seasons inside a hillside orchard fighting to remain independent.', 'english'::public.language_code, 'English', ARRAY['Hollywood', 'British']::text[], 2022, 116, 8.1, 'U'::public.age_rating, '', '/src/assets/images/assam_tea_twilight_1798482941113.jpg', '{"from":"#262b19","via":"#141712","to":"#090909","accent":"#86efac","motif":"horizon"}'::jsonb, 'FREE'::public.access_type, false, false, false, false, false, false, true, true, ARRAY['Hannah Greene', 'Edward Mills', 'Toby Grant']::text[], 'Rachel Turner', ARRAY['English', 'Hindi']::text[], ARRAY['English Stereo']::text[], NULL, NULL)
ON CONFLICT (id) DO UPDATE SET
  slug = EXCLUDED.slug,
  title = EXCLUDED.title,
  description = EXCLUDED.description,
  language = EXCLUDED.language,
  language_label = EXCLUDED.language_label,
  sub_categories = EXCLUDED.sub_categories,
  release_year = EXCLUDED.release_year,
  duration_minutes = EXCLUDED.duration_minutes,
  rating = EXCLUDED.rating,
  age_rating = EXCLUDED.age_rating,
  poster_url = EXCLUDED.poster_url,
  backdrop_url = EXCLUDED.backdrop_url,
  artwork_theme = EXCLUDED.artwork_theme,
  access_type = EXCLUDED.access_type,
  is_featured = EXCLUDED.is_featured,
  is_trending = EXCLUDED.is_trending,
  is_latest = EXCLUDED.is_latest,
  is_popular_in_assam = EXCLUDED.is_popular_in_assam,
  is_classic = EXCLUDED.is_classic,
  is_award_winning = EXCLUDED.is_award_winning,
  is_demo_content = EXCLUDED.is_demo_content,
  is_published = EXCLUDED.is_published,
  cast_members = EXCLUDED.cast_members,
  director = EXCLUDED.director,
  subtitles = EXCLUDED.subtitles,
  audio_tracks = EXCLUDED.audio_tracks,
  video_url = NULL,
  trailer_url = NULL;

-- ---------------------------------------------------------------------------
-- 3. Movie <-> Genre Relations
-- ---------------------------------------------------------------------------
INSERT INTO public.movie_genres (movie_id, genre_id)
VALUES
  ('as-river-of-dawn', 'Drama'),
  ('as-river-of-dawn', 'Adventure'),
  ('as-lanterns-of-dibrugarh', 'Romance'),
  ('as-lanterns-of-dibrugarh', 'Drama'),
  ('as-golden-barge', 'Historical'),
  ('as-golden-barge', 'Drama'),
  ('as-echoes-kaziranga', 'Documentary'),
  ('as-echoes-kaziranga', 'Adventure'),
  ('as-monsoon-courtyard', 'Comedy'),
  ('as-monsoon-courtyard', 'Family'),
  ('as-whispers-jorhat', 'Horror'),
  ('as-whispers-jorhat', 'Mystery'),
  ('as-silk-loom', 'Drama'),
  ('as-silk-loom', 'Family'),
  ('as-red-highway', 'Action'),
  ('as-red-highway', 'Thriller'),
  ('as-paper-birds', 'Animation'),
  ('as-paper-birds', 'Family'),
  ('as-paper-birds', 'Adventure'),
  ('as-winter-letters', 'Mystery'),
  ('as-winter-letters', 'Romance'),
  ('hi-rain-over-colaba', 'Thriller'),
  ('hi-rain-over-colaba', 'Mystery'),
  ('hi-fort-of-sand', 'Historical'),
  ('hi-fort-of-sand', 'Action'),
  ('hi-fort-of-sand', 'Drama'),
  ('hi-old-delhi-tiffin', 'Comedy'),
  ('hi-old-delhi-tiffin', 'Family'),
  ('hi-shimla-postbox', 'Romance'),
  ('hi-shimla-postbox', 'Drama'),
  ('hi-varanasi-gully', 'Drama'),
  ('hi-banyan-house', 'Horror'),
  ('hi-banyan-house', 'Thriller'),
  ('hi-metro-run', 'Action'),
  ('hi-metro-run', 'Adventure'),
  ('hi-black-and-white-stage', 'Drama'),
  ('hi-black-and-white-stage', 'Historical'),
  ('hi-monsoon-notes', 'Romance'),
  ('hi-monsoon-notes', 'Comedy'),
  ('hi-desert-songline', 'Documentary'),
  ('hi-desert-songline', 'Historical'),
  ('en-meridian-station', 'Mystery'),
  ('en-meridian-station', 'Thriller'),
  ('en-meridian-station', 'Drama'),
  ('en-gorge-crossing', 'Action'),
  ('en-gorge-crossing', 'Adventure'),
  ('en-gorge-crossing', 'Thriller'),
  ('en-harbour-bakery', 'Romance'),
  ('en-harbour-bakery', 'Comedy'),
  ('en-quiet-attic', 'Horror'),
  ('en-quiet-attic', 'Mystery'),
  ('en-clockwork-fox', 'Animation'),
  ('en-clockwork-fox', 'Family'),
  ('en-clockwork-fox', 'Adventure'),
  ('en-glass-diplomat', 'Historical'),
  ('en-glass-diplomat', 'Thriller'),
  ('en-two-weeks-lisbon', 'Comedy'),
  ('en-two-weeks-lisbon', 'Drama'),
  ('en-deep-fjord', 'Documentary'),
  ('en-harbor-heist', 'Action'),
  ('en-harbor-heist', 'Mystery'),
  ('en-orchard-year', 'Family'),
  ('en-orchard-year', 'Drama')
ON CONFLICT (movie_id, genre_id) DO NOTHING;

COMMIT;
