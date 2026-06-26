/*
  # Modular Furniture Store - Extended Schema

  ## Overview
  This migration extends the existing schema to support modular furniture cabinets
  (corpuri modulare) for kitchen, dressing, and office categories. It introduces:

  ## New Tables

  ### 1. subcategories
  - Sub-groupings within main categories (e.g., "Corpuri suspendate", "Corpuri inferioare" under Bucătărie)
  - Linked to a parent category

  ### 2. materials
  - PAL/MDF boards used for cabinet body (corp) and fronts (uși)
  - Each material has a code, name, color/decor name, type (corp/front/both), price per m2
  - Image/swatch URL for visual selection

  ### 3. hardware_items (feronerii și accesorii)
  - Hinges, drawer runners, handles, etc.
  - Each has a name, code, price per unit

  ### 4. cabinet_types (tipuri de corpuri)
  - Defines a type of modular cabinet (e.g., "Corp suspendat 40cm", "Corp inferior cu sertar")
  - Has: name, slug, category_id, subcategory_id, description, image_url
  - Base price for cabinet body (without front)
  - Front dimensions (width x height in mm) used to calculate front cost
  - Has a featured flag

  ### 5. cabinet_hardware (pivot: which hardware belongs to which cabinet type)
  - Links cabinet_types to hardware_items with quantity

  ## Modified Tables

  ### products
  - Kept as-is for backward compatibility; cabinet_types is the new primary product entity
  - We add a nullable cabinet_type_id foreign key to allow linking

  ## Notes
  - materials.type = 'corp' → only used for cabinet body color selection
  - materials.type = 'front' → only used for front color selection
  - materials.type = 'both' → can be used for either
  - Front price = materials.price_per_m2 * (front_width_mm * front_height_mm / 1_000_000)
  - Total product price = base_price + front_price (if front selected)
*/

-- =====================
-- SUBCATEGORIES
-- =====================
CREATE TABLE IF NOT EXISTS subcategories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  category_id uuid NOT NULL REFERENCES categories(id) ON DELETE CASCADE,
  name text NOT NULL,
  slug text NOT NULL,
  description text DEFAULT '',
  sort_order integer DEFAULT 0,
  created_at timestamptz DEFAULT now(),
  UNIQUE(category_id, slug)
);

ALTER TABLE subcategories ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view subcategories"
  ON subcategories FOR SELECT
  TO anon, authenticated
  USING (true);

CREATE POLICY "Admins can insert subcategories"
  ON subcategories FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (SELECT 1 FROM profiles WHERE profiles.id = auth.uid() AND profiles.role = 'admin')
  );

CREATE POLICY "Admins can update subcategories"
  ON subcategories FOR UPDATE
  TO authenticated
  USING (EXISTS (SELECT 1 FROM profiles WHERE profiles.id = auth.uid() AND profiles.role = 'admin'))
  WITH CHECK (EXISTS (SELECT 1 FROM profiles WHERE profiles.id = auth.uid() AND profiles.role = 'admin'));

CREATE POLICY "Admins can delete subcategories"
  ON subcategories FOR DELETE
  TO authenticated
  USING (EXISTS (SELECT 1 FROM profiles WHERE profiles.id = auth.uid() AND profiles.role = 'admin'));

CREATE INDEX IF NOT EXISTS subcategories_category_id_idx ON subcategories(category_id);

-- =====================
-- MATERIALS
-- =====================
CREATE TABLE IF NOT EXISTS materials (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL,
  name text NOT NULL,
  color_name text NOT NULL DEFAULT '',
  type text NOT NULL DEFAULT 'both' CHECK (type IN ('corp', 'front', 'both')),
  price_per_m2 numeric(10,2) NOT NULL DEFAULT 0,
  image_url text DEFAULT '',
  in_stock boolean NOT NULL DEFAULT true,
  sort_order integer DEFAULT 0,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE materials ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view materials"
  ON materials FOR SELECT
  TO anon, authenticated
  USING (true);

CREATE POLICY "Admins can insert materials"
  ON materials FOR INSERT
  TO authenticated
  WITH CHECK (EXISTS (SELECT 1 FROM profiles WHERE profiles.id = auth.uid() AND profiles.role = 'admin'));

CREATE POLICY "Admins can update materials"
  ON materials FOR UPDATE
  TO authenticated
  USING (EXISTS (SELECT 1 FROM profiles WHERE profiles.id = auth.uid() AND profiles.role = 'admin'))
  WITH CHECK (EXISTS (SELECT 1 FROM profiles WHERE profiles.id = auth.uid() AND profiles.role = 'admin'));

CREATE POLICY "Admins can delete materials"
  ON materials FOR DELETE
  TO authenticated
  USING (EXISTS (SELECT 1 FROM profiles WHERE profiles.id = auth.uid() AND profiles.role = 'admin'));

-- =====================
-- HARDWARE ITEMS
-- =====================
CREATE TABLE IF NOT EXISTS hardware_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL,
  name text NOT NULL,
  description text DEFAULT '',
  price numeric(10,2) NOT NULL DEFAULT 0,
  unit text NOT NULL DEFAULT 'buc',
  image_url text DEFAULT '',
  in_stock boolean NOT NULL DEFAULT true,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE hardware_items ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view hardware_items"
  ON hardware_items FOR SELECT
  TO anon, authenticated
  USING (true);

CREATE POLICY "Admins can insert hardware_items"
  ON hardware_items FOR INSERT
  TO authenticated
  WITH CHECK (EXISTS (SELECT 1 FROM profiles WHERE profiles.id = auth.uid() AND profiles.role = 'admin'));

CREATE POLICY "Admins can update hardware_items"
  ON hardware_items FOR UPDATE
  TO authenticated
  USING (EXISTS (SELECT 1 FROM profiles WHERE profiles.id = auth.uid() AND profiles.role = 'admin'))
  WITH CHECK (EXISTS (SELECT 1 FROM profiles WHERE profiles.id = auth.uid() AND profiles.role = 'admin'));

CREATE POLICY "Admins can delete hardware_items"
  ON hardware_items FOR DELETE
  TO authenticated
  USING (EXISTS (SELECT 1 FROM profiles WHERE profiles.id = auth.uid() AND profiles.role = 'admin'));

-- =====================
-- CABINET TYPES
-- =====================
CREATE TABLE IF NOT EXISTS cabinet_types (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  slug text UNIQUE NOT NULL,
  description text DEFAULT '',
  category_id uuid REFERENCES categories(id) ON DELETE SET NULL,
  subcategory_id uuid REFERENCES subcategories(id) ON DELETE SET NULL,
  base_price numeric(10,2) NOT NULL DEFAULT 0,
  front_width_mm integer NOT NULL DEFAULT 0,
  front_height_mm integer NOT NULL DEFAULT 0,
  width_mm integer NOT NULL DEFAULT 0,
  height_mm integer NOT NULL DEFAULT 0,
  depth_mm integer NOT NULL DEFAULT 0,
  image_url text DEFAULT '',
  gallery text[] DEFAULT '{}',
  featured boolean NOT NULL DEFAULT false,
  stock integer NOT NULL DEFAULT 0,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE cabinet_types ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view cabinet_types"
  ON cabinet_types FOR SELECT
  TO anon, authenticated
  USING (true);

CREATE POLICY "Admins can insert cabinet_types"
  ON cabinet_types FOR INSERT
  TO authenticated
  WITH CHECK (EXISTS (SELECT 1 FROM profiles WHERE profiles.id = auth.uid() AND profiles.role = 'admin'));

CREATE POLICY "Admins can update cabinet_types"
  ON cabinet_types FOR UPDATE
  TO authenticated
  USING (EXISTS (SELECT 1 FROM profiles WHERE profiles.id = auth.uid() AND profiles.role = 'admin'))
  WITH CHECK (EXISTS (SELECT 1 FROM profiles WHERE profiles.id = auth.uid() AND profiles.role = 'admin'));

CREATE POLICY "Admins can delete cabinet_types"
  ON cabinet_types FOR DELETE
  TO authenticated
  USING (EXISTS (SELECT 1 FROM profiles WHERE profiles.id = auth.uid() AND profiles.role = 'admin'));

CREATE INDEX IF NOT EXISTS cabinet_types_category_id_idx ON cabinet_types(category_id);
CREATE INDEX IF NOT EXISTS cabinet_types_subcategory_id_idx ON cabinet_types(subcategory_id);
CREATE INDEX IF NOT EXISTS cabinet_types_slug_idx ON cabinet_types(slug);
CREATE INDEX IF NOT EXISTS cabinet_types_featured_idx ON cabinet_types(featured);

-- =====================
-- CABINET HARDWARE PIVOT
-- =====================
CREATE TABLE IF NOT EXISTS cabinet_hardware (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  cabinet_type_id uuid NOT NULL REFERENCES cabinet_types(id) ON DELETE CASCADE,
  hardware_item_id uuid NOT NULL REFERENCES hardware_items(id) ON DELETE CASCADE,
  quantity integer NOT NULL DEFAULT 1,
  UNIQUE(cabinet_type_id, hardware_item_id)
);

ALTER TABLE cabinet_hardware ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view cabinet_hardware"
  ON cabinet_hardware FOR SELECT
  TO anon, authenticated
  USING (true);

CREATE POLICY "Admins can manage cabinet_hardware"
  ON cabinet_hardware FOR INSERT
  TO authenticated
  WITH CHECK (EXISTS (SELECT 1 FROM profiles WHERE profiles.id = auth.uid() AND profiles.role = 'admin'));

CREATE POLICY "Admins can update cabinet_hardware"
  ON cabinet_hardware FOR UPDATE
  TO authenticated
  USING (EXISTS (SELECT 1 FROM profiles WHERE profiles.id = auth.uid() AND profiles.role = 'admin'))
  WITH CHECK (EXISTS (SELECT 1 FROM profiles WHERE profiles.id = auth.uid() AND profiles.role = 'admin'));

CREATE POLICY "Admins can delete cabinet_hardware"
  ON cabinet_hardware FOR DELETE
  TO authenticated
  USING (EXISTS (SELECT 1 FROM profiles WHERE profiles.id = auth.uid() AND profiles.role = 'admin'));

CREATE INDEX IF NOT EXISTS cabinet_hardware_cabinet_type_id_idx ON cabinet_hardware(cabinet_type_id);
