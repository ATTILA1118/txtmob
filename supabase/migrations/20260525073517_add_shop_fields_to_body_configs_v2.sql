/*
  # Add shop fields to body_configs_v2

  This migration turns body_configs_v2 into the single source of truth for the
  cabinet shop. It adds all fields needed to publish a cabinet to the shop, set
  its category/subcategory, price, preview image, and description.

  ## Changes to body_configs_v2
  - `published`           — whether this config is visible in the shop
  - `category_id`         — FK to categories (nullable)
  - `subcategory_id`      — FK to subcategories (nullable)
  - `slug`                — URL-friendly identifier (unique, nullable until set)
  - `description`         — rich text description for the shop page
  - `base_price`          — manual base price (RON); price calculation from pieces TBD
  - `preview_image_url`   — screenshot or uploaded image for shop listing
  - `front_area`          — jsonb: FrontArea offsets (already part of BodyV2Config, stored here for DB queries)
  - `back_gap_mm`         — already in BodyV2Config but was missing from table definition
  - `stock`               — available stock count

  ## New RLS policy
  - Public (anon + authenticated) can SELECT rows where published = true
    (shop visitors don't need to log in to browse cabinets)
  - Existing admin-only policies remain for INSERT / UPDATE / DELETE
*/

-- Add shop columns
ALTER TABLE body_configs_v2
  ADD COLUMN IF NOT EXISTS published          boolean      NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS category_id        uuid         REFERENCES categories(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS subcategory_id     uuid         REFERENCES subcategories(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS slug               text         UNIQUE,
  ADD COLUMN IF NOT EXISTS description        text         NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS base_price         numeric      NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS preview_image_url  text         NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS front_area         jsonb        NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS back_gap_mm        numeric      NOT NULL DEFAULT 3,
  ADD COLUMN IF NOT EXISTS stock              integer      NOT NULL DEFAULT 0;

-- Public read policy: anyone can see published cabinets
CREATE POLICY "Public can view published body_configs_v2"
  ON body_configs_v2 FOR SELECT
  TO anon
  USING (published = true);

-- Also allow authenticated non-admin users to see published cabinets
CREATE POLICY "Authenticated users can view published body_configs_v2"
  ON body_configs_v2 FOR SELECT
  TO authenticated
  USING (
    published = true
    OR EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid() AND profiles.role = 'admin'
    )
  );

-- Index for shop queries
CREATE INDEX IF NOT EXISTS body_configs_v2_published_idx ON body_configs_v2 (published);
CREATE INDEX IF NOT EXISTS body_configs_v2_category_idx  ON body_configs_v2 (category_id);
CREATE INDEX IF NOT EXISTS body_configs_v2_slug_idx      ON body_configs_v2 (slug);
