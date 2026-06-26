/*
  # Create body_configs_v2 table

  New configurator V2 stores the full JSON config for each cabinet body.

  1. New Tables
    - `body_configs_v2`
      - `id` (uuid, primary key)
      - `name` (text)
      - `code` (text)
      - `dims` (jsonb) - width/height/depth/thickness
      - `gaps` (jsonb) - front gaps (top/bottom/left/right/middle)
      - `top` (jsonb) - top panel config
      - `bottom` (jsonb) - bottom panel config
      - `lateral_left` (jsonb) - left lateral config
      - `lateral_right` (jsonb) - right lateral config
      - `front_zones` (jsonb[]) - front zone tree
      - `interior_elements` (jsonb[]) - interior structural elements
      - `has_back` (boolean)
      - `back_thickness_mm` (numeric)
      - `notes` (text)
      - `created_at` (timestamptz)

  2. Security
    - Enable RLS
    - Admins (role = 'admin') can do all operations
    - No public read (configurator is admin-only)
*/

CREATE TABLE IF NOT EXISTS body_configs_v2 (
  id                uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name              text NOT NULL DEFAULT '',
  code              text NOT NULL DEFAULT '',
  dims              jsonb NOT NULL DEFAULT '{}',
  gaps              jsonb NOT NULL DEFAULT '{}',
  top               jsonb NOT NULL DEFAULT '{}',
  bottom            jsonb NOT NULL DEFAULT '{}',
  lateral_left      jsonb NOT NULL DEFAULT '{}',
  lateral_right     jsonb NOT NULL DEFAULT '{}',
  front_zones       jsonb NOT NULL DEFAULT '[]',
  interior_elements jsonb NOT NULL DEFAULT '[]',
  has_back          boolean NOT NULL DEFAULT true,
  back_thickness_mm numeric NOT NULL DEFAULT 3,
  notes             text NOT NULL DEFAULT '',
  created_at        timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE body_configs_v2 ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can select body_configs_v2"
  ON body_configs_v2 FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid() AND profiles.role = 'admin'
    )
  );

CREATE POLICY "Admins can insert body_configs_v2"
  ON body_configs_v2 FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid() AND profiles.role = 'admin'
    )
  );

CREATE POLICY "Admins can update body_configs_v2"
  ON body_configs_v2 FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid() AND profiles.role = 'admin'
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid() AND profiles.role = 'admin'
    )
  );

CREATE POLICY "Admins can delete body_configs_v2"
  ON body_configs_v2 FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid() AND profiles.role = 'admin'
    )
  );
