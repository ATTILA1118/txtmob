/*
  # Add Body Configurator Table

  ## Summary
  Creates a table to store parametric cabinet body configurations.
  Each record stores all construction parameters needed to auto-calculate the cutting list.

  ## New Tables

  ### `body_configs`
  Stores a named parametric body configuration with all construction parameters:

  **Identity**
  - `id` - UUID primary key
  - `name` - descriptive name (e.g. "Corp inferior 600x720x560")
  - `code` - short code (e.g. "CI-600")
  - `body_type` - enum: 'inferior' | 'superior' | 'chiuveta' | 'cuptor' | 'custom'

  **Dimensions (mm)**
  - `width_mm` - overall width
  - `height_mm` - overall height
  - `depth_mm` - overall depth
  - `material_thickness_mm` - PAL thickness (default 18)
  - `back_thickness_mm` - HDF back thickness (default 2.5)
  - `strip_width_mm` - fasie/legatura width (default 100)

  **Construction options**
  - `bottom_placement` - 'exterior' (inferior) | 'interior' (superior)
  - `top_type` - 'fasii' (2 strips) | 'capac' (full panel) | 'fasii_v' (vertical strips - chiuveta)
  - `has_back` - whether HDF back panel is present
  - `back_material` - 'hdf' | 'pal' | 'none'
  - `back_pal_height_mm` - height of PAL back portion (for cuptor type)
  - `shelf_count` - number of adjustable shelves (0 = none)
  - `drawer_count` - number of drawer boxes
  - `front_strip_width_mm` - front vertical strip width for chiuveta (default 100)
  - `back_strip_width_mm` - back vertical strip width for chiuveta (default 200)

  **Meta**
  - `notes` - optional notes
  - `created_at` - timestamp

  ## Security
  - RLS enabled
  - Authenticated users can read
  - Only admins (role = 'admin') can insert/update/delete
*/

CREATE TABLE IF NOT EXISTS body_configs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL DEFAULT '',
  code text NOT NULL DEFAULT '',
  body_type text NOT NULL DEFAULT 'inferior' CHECK (body_type IN ('inferior', 'superior', 'chiuveta', 'cuptor', 'custom')),

  -- dimensions
  width_mm integer NOT NULL DEFAULT 600,
  height_mm integer NOT NULL DEFAULT 720,
  depth_mm integer NOT NULL DEFAULT 560,
  material_thickness_mm integer NOT NULL DEFAULT 18,
  back_thickness_mm numeric(4,1) NOT NULL DEFAULT 2.5,
  strip_width_mm integer NOT NULL DEFAULT 100,

  -- construction
  bottom_placement text NOT NULL DEFAULT 'exterior' CHECK (bottom_placement IN ('exterior', 'interior')),
  top_type text NOT NULL DEFAULT 'fasii' CHECK (top_type IN ('fasii', 'capac', 'fasii_v')),
  has_back boolean NOT NULL DEFAULT true,
  back_material text NOT NULL DEFAULT 'hdf' CHECK (back_material IN ('hdf', 'pal', 'none')),
  back_pal_height_mm integer NOT NULL DEFAULT 0,
  shelf_count integer NOT NULL DEFAULT 0,
  drawer_count integer NOT NULL DEFAULT 0,
  front_strip_width_mm integer NOT NULL DEFAULT 100,
  back_strip_width_mm integer NOT NULL DEFAULT 200,

  notes text NOT NULL DEFAULT '',
  created_at timestamptz DEFAULT now()
);

ALTER TABLE body_configs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can read body configs"
  ON body_configs FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Admins can insert body configs"
  ON body_configs FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles WHERE profiles.id = auth.uid() AND profiles.role = 'admin'
    )
  );

CREATE POLICY "Admins can update body configs"
  ON body_configs FOR UPDATE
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

CREATE POLICY "Admins can delete body configs"
  ON body_configs FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles WHERE profiles.id = auth.uid() AND profiles.role = 'admin'
    )
  );
