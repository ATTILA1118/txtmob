/*
  # Price Calculator Settings

  ## Summary
  Adds all configuration needed for the selling price calculator.

  ## New Tables

  ### `edgeband_prices`
  Stores the 4 edgeband price categories:
  - corp_uni     — cant 0.8mm, culoare UNI (PAL fără fibră)
  - corp_decor   — cant 0.8mm, Decor (PAL cu fibră)
  - front_uni    — cant 2mm, culoare UNI
  - front_decor  — cant 2mm, Decor

  ### `price_calculator_settings`
  Single-row table (key/value) storing:
  - Labor rates for corp and front (debitare, cantuire, cnc, asamblare, altele)
  - Markup percentages for corp and front

  ## Security
  - RLS enabled on both tables
  - Public SELECT (needed for price display on site)
  - Admin-only UPDATE/INSERT
*/

-- Edgeband prices table
CREATE TABLE IF NOT EXISTS edgeband_prices (
  id text PRIMARY KEY,   -- corp_uni | corp_decor | front_uni | front_decor
  label text NOT NULL DEFAULT '',
  thickness_mm numeric(4,2) NOT NULL DEFAULT 0.8,
  price_per_ml numeric(10,4) NOT NULL DEFAULT 0,
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE edgeband_prices ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can read edgeband prices"
  ON edgeband_prices FOR SELECT TO public USING (true);

CREATE POLICY "Admins can update edgeband prices"
  ON edgeband_prices FOR UPDATE TO authenticated
  USING (EXISTS (SELECT 1 FROM profiles WHERE profiles.id = auth.uid() AND profiles.role = 'admin'))
  WITH CHECK (EXISTS (SELECT 1 FROM profiles WHERE profiles.id = auth.uid() AND profiles.role = 'admin'));

-- Seed 4 edgeband types
INSERT INTO edgeband_prices (id, label, thickness_mm, price_per_ml) VALUES
  ('corp_uni',   'Cant Corp UNI (0.8mm)',    0.8, 0),
  ('corp_decor', 'Cant Corp Decor (0.8mm)',  0.8, 0),
  ('front_uni',  'Cant Front UNI (2mm)',     2.0, 0),
  ('front_decor','Cant Front Decor (2mm)',   2.0, 0)
ON CONFLICT (id) DO NOTHING;

-- Price calculator settings (key / numeric value)
CREATE TABLE IF NOT EXISTS price_calculator_settings (
  key text PRIMARY KEY,
  label text NOT NULL DEFAULT '',
  value numeric(12,4) NOT NULL DEFAULT 0,
  "group" text NOT NULL DEFAULT 'corp',
  sort_order int NOT NULL DEFAULT 0,
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE price_calculator_settings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can read price calculator settings"
  ON price_calculator_settings FOR SELECT TO public USING (true);

CREATE POLICY "Admins can update price calculator settings"
  ON price_calculator_settings FOR UPDATE TO authenticated
  USING (EXISTS (SELECT 1 FROM profiles WHERE profiles.id = auth.uid() AND profiles.role = 'admin'))
  WITH CHECK (EXISTS (SELECT 1 FROM profiles WHERE profiles.id = auth.uid() AND profiles.role = 'admin'));

-- Seed default settings
INSERT INTO price_calculator_settings (key, label, value, "group", sort_order) VALUES
  -- Corp labor (per ml / per hole)
  ('corp_labor_debitare_ml',    'Corp – A. Debitare (RON/ml cant)',   0, 'corp_labor', 1),
  ('corp_labor_cantuire_ml',    'Corp – B. Cantuire (RON/ml cant)',   0, 'corp_labor', 2),
  ('corp_labor_cnc_gaura',      'Corp – C. Găurire CNC (RON/gaură)', 0, 'corp_labor', 3),
  ('corp_labor_asamblare',      'Corp – D. Asamblare (RON fix)',      0, 'corp_labor', 4),
  ('corp_labor_altele',         'Corp – E. Alte manopere (RON fix)',  0, 'corp_labor', 5),
  -- Corp markup
  ('corp_adaos_percent',        'Corp – Adaos % (pe materiale corp)', 0, 'corp_adaos', 6),
  -- Front labor
  ('front_labor_debitare_ml',   'Front – A. Debitare (RON/ml cant)', 0, 'front_labor', 7),
  ('front_labor_cantuire_ml',   'Front – B. Cantuire (RON/ml cant)', 0, 'front_labor', 8),
  ('front_labor_cnc_gaura',     'Front – C. Găurire CNC (RON/gaură)',0, 'front_labor', 9),
  ('front_labor_altele',        'Front – D. Alte manopere (RON fix)', 0, 'front_labor', 10),
  -- Front markup
  ('front_adaos_percent',       'Front – Adaos % (pe materiale front)', 0, 'front_adaos', 11)
ON CONFLICT (key) DO NOTHING;
