/*
  # Seed Kitchen Cabinet Data

  ## Overview
  Inserts kitchen subcategories (Corpuri Inferioare, Corpuri Superioare, Coloane) 
  and all cabinet types from the product catalog.

  ## New Data

  ### Subcategories (under Bucătărie)
  - Corpuri Inferioare
  - Corpuri Superioare
  - Coloane

  ### Cabinet Types
  All cabinet types from the price list image with correct dimensions and prices.

  ## Notes
  - base_price = cabinet body price (without front)
  - front_width_mm and front_height_mm used for front door pricing
  - stock set to 99 (available)
*/

-- Insert subcategories for Bucătărie
INSERT INTO subcategories (category_id, name, slug, description, sort_order)
VALUES
  ('75f7ac0a-e2db-466f-bcf9-c0f4de06f70e', 'Corpuri Inferioare', 'corpuri-inferioare', 'Corpuri de mobilă montate la baza bucătăriei', 1),
  ('75f7ac0a-e2db-466f-bcf9-c0f4de06f70e', 'Corpuri Superioare', 'corpuri-superioare', 'Corpuri de mobilă montate pe perete', 2),
  ('75f7ac0a-e2db-466f-bcf9-c0f4de06f70e', 'Coloane', 'coloane', 'Coloane înalte pentru bucătărie', 3)
ON CONFLICT (category_id, slug) DO NOTHING;

-- =====================
-- CORP INFERIOR 1 USĂ - multiple widths
-- =====================
INSERT INTO cabinet_types (name, slug, description, category_id, subcategory_id, base_price, front_width_mm, front_height_mm, width_mm, height_mm, depth_mm, stock, featured)
SELECT
  t.name, t.slug, t.description,
  '75f7ac0a-e2db-466f-bcf9-c0f4de06f70e' AS category_id,
  s.id AS subcategory_id,
  t.base_price, t.front_width_mm, t.front_height_mm, t.width_mm, t.height_mm, t.depth_mm,
  99, false
FROM (VALUES
  ('Corp inferior 1 ușă 400mm', 'corp-inferior-1-usa-400', 'Corp inferior cu 1 ușă, lățime 400mm', 119.00, 396, 596, 400, 820, 560),
  ('Corp inferior 1 ușă 450mm', 'corp-inferior-1-usa-450', 'Corp inferior cu 1 ușă, lățime 450mm', 125.00, 446, 596, 450, 820, 560),
  ('Corp inferior 1 ușă 500mm', 'corp-inferior-1-usa-500', 'Corp inferior cu 1 ușă, lățime 500mm', 131.00, 496, 596, 500, 820, 560),
  ('Corp inferior 1 ușă 600mm', 'corp-inferior-1-usa-600', 'Corp inferior cu 1 ușă, lățime 600mm', 143.00, 596, 596, 600, 820, 560),
  ('Corp inferior 1 ușă 800mm', 'corp-inferior-1-usa-800', 'Corp inferior cu 1 ușă, lățime 800mm', 161.00, 796, 596, 800, 820, 560)
) AS t(name, slug, description, base_price, front_width_mm, front_height_mm, width_mm, height_mm, depth_mm)
JOIN subcategories s ON s.slug = 'corpuri-inferioare' AND s.category_id = '75f7ac0a-e2db-466f-bcf9-c0f4de06f70e'
ON CONFLICT (slug) DO NOTHING;

-- =====================
-- CORP INFERIOR 2 UȘI
-- =====================
INSERT INTO cabinet_types (name, slug, description, category_id, subcategory_id, base_price, front_width_mm, front_height_mm, width_mm, height_mm, depth_mm, stock, featured)
SELECT
  t.name, t.slug, t.description,
  '75f7ac0a-e2db-466f-bcf9-c0f4de06f70e',
  s.id,
  t.base_price, t.front_width_mm, t.front_height_mm, t.width_mm, t.height_mm, t.depth_mm,
  99, false
FROM (VALUES
  ('Corp inferior 2 uși 600mm', 'corp-inferior-2-usi-600', 'Corp inferior cu 2 uși, lățime 600mm', 155.00, 596, 596, 600, 820, 560),
  ('Corp inferior 2 uși 800mm', 'corp-inferior-2-usi-800', 'Corp inferior cu 2 uși, lățime 800mm', 173.00, 796, 596, 800, 820, 560),
  ('Corp inferior 2 uși 1000mm', 'corp-inferior-2-usi-1000', 'Corp inferior cu 2 uși, lățime 1000mm', 191.00, 996, 596, 1000, 820, 560),
  ('Corp inferior 2 uși 1200mm', 'corp-inferior-2-usi-1200', 'Corp inferior cu 2 uși, lățime 1200mm', 209.00, 1196, 596, 1200, 820, 560)
) AS t(name, slug, description, base_price, front_width_mm, front_height_mm, width_mm, height_mm, depth_mm)
JOIN subcategories s ON s.slug = 'corpuri-inferioare' AND s.category_id = '75f7ac0a-e2db-466f-bcf9-c0f4de06f70e'
ON CONFLICT (slug) DO NOTHING;

-- =====================
-- CORP INFERIOR 3 UȘI
-- =====================
INSERT INTO cabinet_types (name, slug, description, category_id, subcategory_id, base_price, front_width_mm, front_height_mm, width_mm, height_mm, depth_mm, stock, featured)
SELECT
  t.name, t.slug, t.description,
  '75f7ac0a-e2db-466f-bcf9-c0f4de06f70e',
  s.id,
  t.base_price, t.front_width_mm, t.front_height_mm, t.width_mm, t.height_mm, t.depth_mm,
  99, false
FROM (VALUES
  ('Corp inferior 3 uși 900mm', 'corp-inferior-3-usi-900', 'Corp inferior cu 3 uși, lățime 900mm', 191.00, 896, 596, 900, 820, 560),
  ('Corp inferior 3 uși 1200mm', 'corp-inferior-3-usi-1200', 'Corp inferior cu 3 uși, lățime 1200mm', 221.00, 1196, 596, 1200, 820, 560)
) AS t(name, slug, description, base_price, front_width_mm, front_height_mm, width_mm, height_mm, depth_mm)
JOIN subcategories s ON s.slug = 'corpuri-inferioare' AND s.category_id = '75f7ac0a-e2db-466f-bcf9-c0f4de06f70e'
ON CONFLICT (slug) DO NOTHING;

-- =====================
-- CORP INFERIOR 4 UȘI
-- =====================
INSERT INTO cabinet_types (name, slug, description, category_id, subcategory_id, base_price, front_width_mm, front_height_mm, width_mm, height_mm, depth_mm, stock, featured)
SELECT
  t.name, t.slug, t.description,
  '75f7ac0a-e2db-466f-bcf9-c0f4de06f70e',
  s.id,
  t.base_price, t.front_width_mm, t.front_height_mm, t.width_mm, t.height_mm, t.depth_mm,
  99, false
FROM (VALUES
  ('Corp inferior 4 uși 1600mm', 'corp-inferior-4-usi-1600', 'Corp inferior cu 4 uși, lățime 1600mm', 263.00, 1596, 596, 1600, 820, 560),
  ('Corp inferior 4 uși 2000mm', 'corp-inferior-4-usi-2000', 'Corp inferior cu 4 uși, lățime 2000mm', 299.00, 1996, 596, 2000, 820, 560)
) AS t(name, slug, description, base_price, front_width_mm, front_height_mm, width_mm, height_mm, depth_mm)
JOIN subcategories s ON s.slug = 'corpuri-inferioare' AND s.category_id = '75f7ac0a-e2db-466f-bcf9-c0f4de06f70e'
ON CONFLICT (slug) DO NOTHING;

-- =====================
-- CORP INFERIOR UNGHI
-- =====================
INSERT INTO cabinet_types (name, slug, description, category_id, subcategory_id, base_price, front_width_mm, front_height_mm, width_mm, height_mm, depth_mm, stock, featured)
SELECT
  'Corp inferior unghi 900mm', 'corp-inferior-unghi-900', 'Corp inferior de colț, 900x900mm',
  '75f7ac0a-e2db-466f-bcf9-c0f4de06f70e',
  s.id,
  209.00, 0, 0, 900, 820, 560,
  99, false
FROM subcategories s WHERE s.slug = 'corpuri-inferioare' AND s.category_id = '75f7ac0a-e2db-466f-bcf9-c0f4de06f70e'
ON CONFLICT (slug) DO NOTHING;

-- =====================
-- CORP INFERIOR CU SERTAR (soft close)
-- =====================
INSERT INTO cabinet_types (name, slug, description, category_id, subcategory_id, base_price, front_width_mm, front_height_mm, width_mm, height_mm, depth_mm, stock, featured)
SELECT
  t.name, t.slug, t.description,
  '75f7ac0a-e2db-466f-bcf9-c0f4de06f70e',
  s.id,
  t.base_price, t.front_width_mm, t.front_height_mm, t.width_mm, t.height_mm, t.depth_mm,
  99, false
FROM (VALUES
  ('Corp inferior cu sertar 400mm', 'corp-inferior-sertar-400', 'Corp inferior cu sertar soft-close, lățime 400mm', 189.00, 396, 180, 400, 820, 560),
  ('Corp inferior cu sertar 450mm', 'corp-inferior-sertar-450', 'Corp inferior cu sertar soft-close, lățime 450mm', 195.00, 446, 180, 450, 820, 560),
  ('Corp inferior cu sertar 500mm', 'corp-inferior-sertar-500', 'Corp inferior cu sertar soft-close, lățime 500mm', 201.00, 496, 180, 500, 820, 560),
  ('Corp inferior cu sertar 600mm', 'corp-inferior-sertar-600', 'Corp inferior cu sertar soft-close, lățime 600mm', 213.00, 596, 180, 600, 820, 560),
  ('Corp inferior cu sertar 800mm', 'corp-inferior-sertar-800', 'Corp inferior cu sertar soft-close, lățime 800mm', 231.00, 796, 180, 800, 820, 560)
) AS t(name, slug, description, base_price, front_width_mm, front_height_mm, width_mm, height_mm, depth_mm)
JOIN subcategories s ON s.slug = 'corpuri-inferioare' AND s.category_id = '75f7ac0a-e2db-466f-bcf9-c0f4de06f70e'
ON CONFLICT (slug) DO NOTHING;

-- =====================
-- CORP INFERIOR CU DOSAR
-- =====================
INSERT INTO cabinet_types (name, slug, description, category_id, subcategory_id, base_price, front_width_mm, front_height_mm, width_mm, height_mm, depth_mm, stock, featured)
SELECT
  t.name, t.slug, t.description,
  '75f7ac0a-e2db-466f-bcf9-c0f4de06f70e',
  s.id,
  t.base_price, t.front_width_mm, t.front_height_mm, t.width_mm, t.height_mm, t.depth_mm,
  99, false
FROM (VALUES
  ('Corp inferior cu dosar 600mm', 'corp-inferior-dosar-600', 'Corp inferior cu sertar dosar, lățime 600mm', 245.00, 596, 596, 600, 820, 560),
  ('Corp inferior cu dosar 800mm', 'corp-inferior-dosar-800', 'Corp inferior cu sertar dosar, lățime 800mm', 269.00, 796, 596, 800, 820, 560)
) AS t(name, slug, description, base_price, front_width_mm, front_height_mm, width_mm, height_mm, depth_mm)
JOIN subcategories s ON s.slug = 'corpuri-inferioare' AND s.category_id = '75f7ac0a-e2db-466f-bcf9-c0f4de06f70e'
ON CONFLICT (slug) DO NOTHING;

-- =====================
-- CORP INFERIOR CU CHIUVETĂ
-- =====================
INSERT INTO cabinet_types (name, slug, description, category_id, subcategory_id, base_price, front_width_mm, front_height_mm, width_mm, height_mm, depth_mm, stock, featured)
SELECT
  t.name, t.slug, t.description,
  '75f7ac0a-e2db-466f-bcf9-c0f4de06f70e',
  s.id,
  t.base_price, t.front_width_mm, t.front_height_mm, t.width_mm, t.height_mm, t.depth_mm,
  99, false
FROM (VALUES
  ('Corp inferior chiuvetă 600mm', 'corp-inferior-chiuveta-600', 'Corp inferior pentru chiuvetă cu 2 uși, lățime 600mm', 155.00, 596, 596, 600, 820, 560),
  ('Corp inferior chiuvetă 800mm', 'corp-inferior-chiuveta-800', 'Corp inferior pentru chiuvetă cu 2 uși, lățime 800mm', 173.00, 796, 596, 800, 820, 560),
  ('Corp inferior chiuvetă 1000mm', 'corp-inferior-chiuveta-1000', 'Corp inferior pentru chiuvetă cu 2 uși, lățime 1000mm', 191.00, 996, 596, 1000, 820, 560)
) AS t(name, slug, description, base_price, front_width_mm, front_height_mm, width_mm, height_mm, depth_mm)
JOIN subcategories s ON s.slug = 'corpuri-inferioare' AND s.category_id = '75f7ac0a-e2db-466f-bcf9-c0f4de06f70e'
ON CONFLICT (slug) DO NOTHING;

-- =====================
-- CORP INFERIOR CU 5 SERTARE
-- =====================
INSERT INTO cabinet_types (name, slug, description, category_id, subcategory_id, base_price, front_width_mm, front_height_mm, width_mm, height_mm, depth_mm, stock, featured)
SELECT
  t.name, t.slug, t.description,
  '75f7ac0a-e2db-466f-bcf9-c0f4de06f70e',
  s.id,
  t.base_price, t.front_width_mm, t.front_height_mm, t.width_mm, t.height_mm, t.depth_mm,
  99, false
FROM (VALUES
  ('Corp inferior 5 sertare 400mm', 'corp-inferior-5-sertare-400', 'Corp inferior cu 5 sertare soft-close, lățime 400mm', 319.00, 396, 596, 400, 820, 560),
  ('Corp inferior 5 sertare 500mm', 'corp-inferior-5-sertare-500', 'Corp inferior cu 5 sertare soft-close, lățime 500mm', 339.00, 496, 596, 500, 820, 560),
  ('Corp inferior 5 sertare 600mm', 'corp-inferior-5-sertare-600', 'Corp inferior cu 5 sertare soft-close, lățime 600mm', 359.00, 596, 596, 600, 820, 560)
) AS t(name, slug, description, base_price, front_width_mm, front_height_mm, width_mm, height_mm, depth_mm)
JOIN subcategories s ON s.slug = 'corpuri-inferioare' AND s.category_id = '75f7ac0a-e2db-466f-bcf9-c0f4de06f70e'
ON CONFLICT (slug) DO NOTHING;

-- =====================
-- CORP INFERIOR FRONT SOC (fără front)
-- =====================
INSERT INTO cabinet_types (name, slug, description, category_id, subcategory_id, base_price, front_width_mm, front_height_mm, width_mm, height_mm, depth_mm, stock, featured)
SELECT
  t.name, t.slug, t.description,
  '75f7ac0a-e2db-466f-bcf9-c0f4de06f70e',
  s.id,
  t.base_price, t.front_width_mm, t.front_height_mm, t.width_mm, t.height_mm, t.depth_mm,
  99, false
FROM (VALUES
  ('Corp inferior Front Șoc 400mm', 'corp-inferior-front-soc-400', 'Corp inferior cu front șoc, lățime 400mm', 95.00, 0, 0, 400, 820, 560),
  ('Corp inferior Front Șoc 600mm', 'corp-inferior-front-soc-600', 'Corp inferior cu front șoc, lățime 600mm', 109.00, 0, 0, 600, 820, 560),
  ('Corp inferior Front Șoc 800mm', 'corp-inferior-front-soc-800', 'Corp inferior cu front șoc, lățime 800mm', 125.00, 0, 0, 800, 820, 560)
) AS t(name, slug, description, base_price, front_width_mm, front_height_mm, width_mm, height_mm, depth_mm)
JOIN subcategories s ON s.slug = 'corpuri-inferioare' AND s.category_id = '75f7ac0a-e2db-466f-bcf9-c0f4de06f70e'
ON CONFLICT (slug) DO NOTHING;

-- =====================
-- CORP SUPERIOR 1 USĂ
-- =====================
INSERT INTO cabinet_types (name, slug, description, category_id, subcategory_id, base_price, front_width_mm, front_height_mm, width_mm, height_mm, depth_mm, stock, featured)
SELECT
  t.name, t.slug, t.description,
  '75f7ac0a-e2db-466f-bcf9-c0f4de06f70e',
  s.id,
  t.base_price, t.front_width_mm, t.front_height_mm, t.width_mm, t.height_mm, t.depth_mm,
  99, false
FROM (VALUES
  ('Corp superior 1 ușă 300mm', 'corp-superior-1-usa-300', 'Corp superior cu 1 ușă, lățime 300mm', 89.00, 296, 346, 300, 350, 320),
  ('Corp superior 1 ușă 400mm', 'corp-superior-1-usa-400', 'Corp superior cu 1 ușă, lățime 400mm', 95.00, 396, 346, 400, 350, 320),
  ('Corp superior 1 ușă 450mm', 'corp-superior-1-usa-450', 'Corp superior cu 1 ușă, lățime 450mm', 99.00, 446, 346, 450, 350, 320),
  ('Corp superior 1 ușă 500mm', 'corp-superior-1-usa-500', 'Corp superior cu 1 ușă, lățime 500mm', 103.00, 496, 346, 500, 350, 320),
  ('Corp superior 1 ușă 600mm', 'corp-superior-1-usa-600', 'Corp superior cu 1 ușă, lățime 600mm', 111.00, 596, 346, 600, 350, 320),
  ('Corp superior 1 ușă 800mm', 'corp-superior-1-usa-800', 'Corp superior cu 1 ușă, lățime 800mm', 125.00, 796, 346, 800, 350, 320)
) AS t(name, slug, description, base_price, front_width_mm, front_height_mm, width_mm, height_mm, depth_mm)
JOIN subcategories s ON s.slug = 'corpuri-superioare' AND s.category_id = '75f7ac0a-e2db-466f-bcf9-c0f4de06f70e'
ON CONFLICT (slug) DO NOTHING;

-- =====================
-- CORP SUPERIOR 2 UȘI
-- =====================
INSERT INTO cabinet_types (name, slug, description, category_id, subcategory_id, base_price, front_width_mm, front_height_mm, width_mm, height_mm, depth_mm, stock, featured)
SELECT
  t.name, t.slug, t.description,
  '75f7ac0a-e2db-466f-bcf9-c0f4de06f70e',
  s.id,
  t.base_price, t.front_width_mm, t.front_height_mm, t.width_mm, t.height_mm, t.depth_mm,
  99, false
FROM (VALUES
  ('Corp superior 2 uși 600mm', 'corp-superior-2-usi-600', 'Corp superior cu 2 uși, lățime 600mm', 119.00, 596, 346, 600, 350, 320),
  ('Corp superior 2 uși 800mm', 'corp-superior-2-usi-800', 'Corp superior cu 2 uși, lățime 800mm', 135.00, 796, 346, 800, 350, 320),
  ('Corp superior 2 uși 1000mm', 'corp-superior-2-usi-1000', 'Corp superior cu 2 uși, lățime 1000mm', 151.00, 996, 346, 1000, 350, 320),
  ('Corp superior 2 uși 1200mm', 'corp-superior-2-usi-1200', 'Corp superior cu 2 uși, lățime 1200mm', 167.00, 1196, 346, 1200, 350, 320)
) AS t(name, slug, description, base_price, front_width_mm, front_height_mm, width_mm, height_mm, depth_mm)
JOIN subcategories s ON s.slug = 'corpuri-superioare' AND s.category_id = '75f7ac0a-e2db-466f-bcf9-c0f4de06f70e'
ON CONFLICT (slug) DO NOTHING;

-- =====================
-- CORP SUPERIOR 3 UȘI
-- =====================
INSERT INTO cabinet_types (name, slug, description, category_id, subcategory_id, base_price, front_width_mm, front_height_mm, width_mm, height_mm, depth_mm, stock, featured)
SELECT
  t.name, t.slug, t.description,
  '75f7ac0a-e2db-466f-bcf9-c0f4de06f70e',
  s.id,
  t.base_price, t.front_width_mm, t.front_height_mm, t.width_mm, t.height_mm, t.depth_mm,
  99, false
FROM (VALUES
  ('Corp superior 3 uși 900mm', 'corp-superior-3-usi-900', 'Corp superior cu 3 uși, lățime 900mm', 155.00, 896, 346, 900, 350, 320),
  ('Corp superior 3 uși 1200mm', 'corp-superior-3-usi-1200', 'Corp superior cu 3 uși, lățime 1200mm', 179.00, 1196, 346, 1200, 350, 320),
  ('Corp superior 3 uși 1500mm', 'corp-superior-3-usi-1500', 'Corp superior cu 3 uși, lățime 1500mm', 203.00, 1496, 346, 1500, 350, 320)
) AS t(name, slug, description, base_price, front_width_mm, front_height_mm, width_mm, height_mm, depth_mm)
JOIN subcategories s ON s.slug = 'corpuri-superioare' AND s.category_id = '75f7ac0a-e2db-466f-bcf9-c0f4de06f70e'
ON CONFLICT (slug) DO NOTHING;

-- =====================
-- CORP SUPERIOR UNGHI
-- =====================
INSERT INTO cabinet_types (name, slug, description, category_id, subcategory_id, base_price, front_width_mm, front_height_mm, width_mm, height_mm, depth_mm, stock, featured)
SELECT
  'Corp superior unghi 600mm', 'corp-superior-unghi-600', 'Corp superior de colț, 600x600mm',
  '75f7ac0a-e2db-466f-bcf9-c0f4de06f70e',
  s.id,
  155.00, 0, 0, 600, 350, 320,
  99, false
FROM subcategories s WHERE s.slug = 'corpuri-superioare' AND s.category_id = '75f7ac0a-e2db-466f-bcf9-c0f4de06f70e'
ON CONFLICT (slug) DO NOTHING;

-- =====================
-- CORP SUPERIOR FRONT SOC
-- =====================
INSERT INTO cabinet_types (name, slug, description, category_id, subcategory_id, base_price, front_width_mm, front_height_mm, width_mm, height_mm, depth_mm, stock, featured)
SELECT
  t.name, t.slug, t.description,
  '75f7ac0a-e2db-466f-bcf9-c0f4de06f70e',
  s.id,
  t.base_price, t.front_width_mm, t.front_height_mm, t.width_mm, t.height_mm, t.depth_mm,
  99, false
FROM (VALUES
  ('Corp superior Front Șoc 400mm', 'corp-superior-front-soc-400', 'Corp superior cu front șoc, lățime 400mm', 69.00, 0, 0, 400, 350, 320),
  ('Corp superior Front Șoc 600mm', 'corp-superior-front-soc-600', 'Corp superior cu front șoc, lățime 600mm', 79.00, 0, 0, 600, 350, 320),
  ('Corp superior Front Șoc 800mm', 'corp-superior-front-soc-800', 'Corp superior cu front șoc, lățime 800mm', 91.00, 0, 0, 800, 350, 320)
) AS t(name, slug, description, base_price, front_width_mm, front_height_mm, width_mm, height_mm, depth_mm)
JOIN subcategories s ON s.slug = 'corpuri-superioare' AND s.category_id = '75f7ac0a-e2db-466f-bcf9-c0f4de06f70e'
ON CONFLICT (slug) DO NOTHING;

-- =====================
-- COLOANA INFERIOARĂ
-- =====================
INSERT INTO cabinet_types (name, slug, description, category_id, subcategory_id, base_price, front_width_mm, front_height_mm, width_mm, height_mm, depth_mm, stock, featured)
SELECT
  t.name, t.slug, t.description,
  '75f7ac0a-e2db-466f-bcf9-c0f4de06f70e',
  s.id,
  t.base_price, t.front_width_mm, t.front_height_mm, t.width_mm, t.height_mm, t.depth_mm,
  99, false
FROM (VALUES
  ('Coloană inferioară 300mm', 'coloana-inferioara-300', 'Coloană inferioară înaltă, lățime 300mm', 239.00, 296, 1446, 300, 2150, 560),
  ('Coloană inferioară 600mm', 'coloana-inferioara-600', 'Coloană inferioară înaltă, lățime 600mm', 289.00, 596, 1446, 600, 2150, 560)
) AS t(name, slug, description, base_price, front_width_mm, front_height_mm, width_mm, height_mm, depth_mm)
JOIN subcategories s ON s.slug = 'coloane' AND s.category_id = '75f7ac0a-e2db-466f-bcf9-c0f4de06f70e'
ON CONFLICT (slug) DO NOTHING;

-- =====================
-- COLOANA SUPERIOARĂ
-- =====================
INSERT INTO cabinet_types (name, slug, description, category_id, subcategory_id, base_price, front_width_mm, front_height_mm, width_mm, height_mm, depth_mm, stock, featured)
SELECT
  t.name, t.slug, t.description,
  '75f7ac0a-e2db-466f-bcf9-c0f4de06f70e',
  s.id,
  t.base_price, t.front_width_mm, t.front_height_mm, t.width_mm, t.height_mm, t.depth_mm,
  99, false
FROM (VALUES
  ('Coloană superioară 300mm', 'coloana-superioara-300', 'Coloană superioară înaltă, lățime 300mm', 199.00, 296, 696, 300, 2150, 320),
  ('Coloană superioară 600mm', 'coloana-superioara-600', 'Coloană superioară înaltă, lățime 600mm', 249.00, 596, 696, 600, 2150, 320)
) AS t(name, slug, description, base_price, front_width_mm, front_height_mm, width_mm, height_mm, depth_mm)
JOIN subcategories s ON s.slug = 'coloane' AND s.category_id = '75f7ac0a-e2db-466f-bcf9-c0f4de06f70e'
ON CONFLICT (slug) DO NOTHING;

-- =====================
-- DULAP FULL SUPERIOR
-- =====================
INSERT INTO cabinet_types (name, slug, description, category_id, subcategory_id, base_price, front_width_mm, front_height_mm, width_mm, height_mm, depth_mm, stock, featured)
SELECT
  t.name, t.slug, t.description,
  '75f7ac0a-e2db-466f-bcf9-c0f4de06f70e',
  s.id,
  t.base_price, t.front_width_mm, t.front_height_mm, t.width_mm, t.height_mm, t.depth_mm,
  99, false
FROM (VALUES
  ('Dulap full superior 600mm', 'dulap-full-superior-600', 'Dulap înalt de la podea la tavan, lățime 600mm', 389.00, 596, 2096, 600, 2150, 560),
  ('Dulap full superior 900mm', 'dulap-full-superior-900', 'Dulap înalt de la podea la tavan, lățime 900mm', 449.00, 896, 2096, 900, 2150, 560)
) AS t(name, slug, description, base_price, front_width_mm, front_height_mm, width_mm, height_mm, depth_mm)
JOIN subcategories s ON s.slug = 'coloane' AND s.category_id = '75f7ac0a-e2db-466f-bcf9-c0f4de06f70e'
ON CONFLICT (slug) DO NOTHING;

-- =====================
-- FRONT DULAP SUPERIOR (panou filler)
-- =====================
INSERT INTO cabinet_types (name, slug, description, category_id, subcategory_id, base_price, front_width_mm, front_height_mm, width_mm, height_mm, depth_mm, stock, featured)
SELECT
  t.name, t.slug, t.description,
  '75f7ac0a-e2db-466f-bcf9-c0f4de06f70e',
  s.id,
  t.base_price, t.front_width_mm, t.front_height_mm, t.width_mm, t.height_mm, t.depth_mm,
  99, false
FROM (VALUES
  ('Front dulap superior 600mm', 'front-dulap-superior-600', 'Panou front dulap superior, lățime 600mm', 49.00, 596, 350, 600, 350, 20),
  ('Front dulap superior 900mm', 'front-dulap-superior-900', 'Panou front dulap superior, lățime 900mm', 59.00, 896, 350, 900, 350, 20)
) AS t(name, slug, description, base_price, front_width_mm, front_height_mm, width_mm, height_mm, depth_mm)
JOIN subcategories s ON s.slug = 'corpuri-superioare' AND s.category_id = '75f7ac0a-e2db-466f-bcf9-c0f4de06f70e'
ON CONFLICT (slug) DO NOTHING;
