/*
  # Add cabinet_fronts table for multiple fronts per cabinet

  ## Summary
  Cabinets can have multiple fronts (doors/drawers). Previously only one front
  was supported via front_width_mm and front_height_mm columns on cabinet_types.
  This migration adds a new table to support up to 4 fronts per cabinet.

  ## New Tables
  - `cabinet_fronts`
    - `id` (uuid, primary key)
    - `cabinet_type_id` (uuid, FK to cabinet_types)
    - `front_index` (integer 0-3, order of front)
    - `width_mm` (integer, front width in mm)
    - `height_mm` (integer, front height in mm)
    - `label` (text, optional label e.g. "Sertar 1", "Usa stanga")
    - `created_at` (timestamptz)

  ## Security
  - RLS enabled on cabinet_fronts
  - Public read access (same as cabinet_types)
  - Admin-only write access
*/

CREATE TABLE IF NOT EXISTS cabinet_fronts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  cabinet_type_id uuid NOT NULL REFERENCES cabinet_types(id) ON DELETE CASCADE,
  front_index integer NOT NULL DEFAULT 0,
  width_mm integer NOT NULL DEFAULT 0,
  height_mm integer NOT NULL DEFAULT 0,
  label text NOT NULL DEFAULT '',
  created_at timestamptz DEFAULT now(),
  CONSTRAINT cabinet_fronts_index_check CHECK (front_index >= 0 AND front_index <= 9),
  CONSTRAINT cabinet_fronts_unique_index UNIQUE (cabinet_type_id, front_index)
);

ALTER TABLE cabinet_fronts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can read cabinet fronts"
  ON cabinet_fronts FOR SELECT
  TO public
  USING (true);

CREATE POLICY "Admins can insert cabinet fronts"
  ON cabinet_fronts FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'admin'
    )
  );

CREATE POLICY "Admins can update cabinet fronts"
  ON cabinet_fronts FOR UPDATE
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

CREATE POLICY "Admins can delete cabinet fronts"
  ON cabinet_fronts FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'admin'
    )
  );

CREATE INDEX IF NOT EXISTS cabinet_fronts_cabinet_type_id_idx ON cabinet_fronts(cabinet_type_id);
