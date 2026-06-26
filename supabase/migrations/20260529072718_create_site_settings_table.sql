/*
  # Create site_settings table

  ## Summary
  Adds a key/value store for all editable site-wide settings: contact info,
  texts on the home page (Hero, Promo section), social media links, company name etc.

  ## New Tables
  - `site_settings`
    - `key` (text, PK) — unique identifier e.g. "contact_phone"
    - `label` (text) — human-readable label shown in admin
    - `value` (text) — the current value
    - `group` (text) — grouping for admin UI (contact / hero / promo / general)
    - `updated_at` (timestamptz)

  ## Security
  - RLS enabled
  - Public SELECT (anyone can read settings)
  - Admins only can UPDATE (no INSERT/DELETE — keys are fixed in DB)
*/

CREATE TABLE IF NOT EXISTS site_settings (
  key text PRIMARY KEY,
  label text NOT NULL DEFAULT '',
  value text NOT NULL DEFAULT '',
  "group" text NOT NULL DEFAULT 'general',
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE site_settings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can read site settings"
  ON site_settings FOR SELECT
  TO public
  USING (true);

CREATE POLICY "Admins can update site settings"
  ON site_settings FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'admin'
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'admin'
    )
  );
