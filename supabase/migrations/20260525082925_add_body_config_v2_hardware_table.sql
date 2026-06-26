/*
  # Add hardware association to body_configs_v2

  ## Summary
  Creates a junction table linking body configurations (body_configs_v2) to
  hardware items (hardware_items), with a quantity per item.

  ## New Tables
  - `body_config_v2_hardware`
    - `id` (uuid, primary key)
    - `body_config_id` (uuid, FK → body_configs_v2.id, cascade delete)
    - `hardware_item_id` (uuid, FK → hardware_items.id, cascade delete)
    - `quantity` (integer, default 1) — how many units of this hardware per body
    - `note` (text) — optional installation note
    - `created_at` (timestamptz)

  ## Security
  - RLS enabled
  - Admins (via profiles.role = 'admin') can read/write all rows
  - No public access
*/

CREATE TABLE IF NOT EXISTS body_config_v2_hardware (
  id               uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  body_config_id   uuid NOT NULL REFERENCES body_configs_v2(id) ON DELETE CASCADE,
  hardware_item_id uuid NOT NULL REFERENCES hardware_items(id) ON DELETE CASCADE,
  quantity         integer NOT NULL DEFAULT 1 CHECK (quantity > 0),
  note             text NOT NULL DEFAULT '',
  created_at       timestamptz DEFAULT now()
);

ALTER TABLE body_config_v2_hardware ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can select body hardware"
  ON body_config_v2_hardware FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles WHERE profiles.id = auth.uid() AND profiles.role = 'admin'
    )
  );

CREATE POLICY "Admins can insert body hardware"
  ON body_config_v2_hardware FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles WHERE profiles.id = auth.uid() AND profiles.role = 'admin'
    )
  );

CREATE POLICY "Admins can update body hardware"
  ON body_config_v2_hardware FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles WHERE profiles.id = auth.uid() AND profiles.role = 'admin'
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles WHERE profiles.id = auth.uid() AND profiles.role = 'admin'
    )
  );

CREATE POLICY "Admins can delete body hardware"
  ON body_config_v2_hardware FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles WHERE profiles.id = auth.uid() AND profiles.role = 'admin'
    )
  );

CREATE INDEX IF NOT EXISTS idx_body_config_v2_hardware_body ON body_config_v2_hardware(body_config_id);
