/*
  # Add cabinet_pieces table

  ## Summary
  Adds a table to store individual structural pieces (panels) for each cabinet type.
  This enables a free-form cabinet configurator where each piece (lateral, fund, capac,
  legatura, polita, etc.) is stored individually with its dimensions and type.

  ## New Tables
  - `cabinet_pieces`
    - `id` (uuid, primary key)
    - `cabinet_type_id` (uuid, FK → cabinet_types)
    - `piece_index` (int) - display order
    - `piece_type` (text) - 'laterala_s', 'laterala_d', 'fund', 'capac', 'legatura_o',
                            'legatura_v', 'polita', 'spate', 'sertar_corp', 'custom'
    - `label` (text) - custom label / name for the piece
    - `width_mm` (numeric) - latime piesa
    - `height_mm` (numeric) - inaltime piesa
    - `qty` (int) - quantity (default 1)
    - `material_override` (text) - optional: 'corp', 'spate', 'blum' etc.
    - `note` (text) - optional note
    - `created_at` (timestamptz)

  ## Security
  - RLS enabled
  - Admin-only write, authenticated read
*/

CREATE TABLE IF NOT EXISTS cabinet_pieces (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  cabinet_type_id uuid NOT NULL REFERENCES cabinet_types(id) ON DELETE CASCADE,
  piece_index integer NOT NULL DEFAULT 0,
  piece_type text NOT NULL DEFAULT 'custom',
  label text NOT NULL DEFAULT '',
  width_mm numeric NOT NULL DEFAULT 0,
  height_mm numeric NOT NULL DEFAULT 0,
  qty integer NOT NULL DEFAULT 1,
  material_override text NOT NULL DEFAULT 'corp',
  note text NOT NULL DEFAULT '',
  created_at timestamptz DEFAULT now()
);

ALTER TABLE cabinet_pieces ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can read cabinet pieces"
  ON cabinet_pieces FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Admins can insert cabinet pieces"
  ON cabinet_pieces FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid() AND profiles.role = 'admin'
    )
  );

CREATE POLICY "Admins can update cabinet pieces"
  ON cabinet_pieces FOR UPDATE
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

CREATE POLICY "Admins can delete cabinet pieces"
  ON cabinet_pieces FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid() AND profiles.role = 'admin'
    )
  );

CREATE INDEX IF NOT EXISTS cabinet_pieces_cabinet_type_id_idx ON cabinet_pieces(cabinet_type_id);
