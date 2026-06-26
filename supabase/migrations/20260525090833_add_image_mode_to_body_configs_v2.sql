/*
  # Add image_mode to body_configs_v2

  ## Summary
  Adds an `image_mode` column to body_configs_v2 so admins can choose
  whether the shop card displays the auto-generated SVG sketch or
  a manually uploaded photo.

  ## Changes
  - `body_configs_v2.image_mode` (text, default 'sketch')
    Allowed values: 'sketch' | 'photo'
    - 'sketch' → always show the SVG technical drawing
    - 'photo'  → show preview_image_url (falls back to sketch if empty)
*/

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'body_configs_v2' AND column_name = 'image_mode'
  ) THEN
    ALTER TABLE body_configs_v2 ADD COLUMN image_mode text NOT NULL DEFAULT 'sketch';
  END IF;
END $$;
