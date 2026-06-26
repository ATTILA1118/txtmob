/*
  # Add per-side back inset fields to body_configs_v2

  Adds four optional columns to body_configs_v2 that define how much the HDF
  back panel is inset from each edge of the cabinet (in addition to the global
  back_gap_mm). This allows the back panel to stop short on specific sides,
  for example when the top portion of a cabinet is open.

  1. New Columns
    - `back_inset_top_mm`    (numeric, default 0) — retragere HDF de sus
    - `back_inset_bottom_mm` (numeric, default 0) — retragere HDF de jos
    - `back_inset_left_mm`   (numeric, default 0) — retragere HDF din stânga
    - `back_inset_right_mm`  (numeric, default 0) — retragere HDF din dreapta

  All default to 0 so existing rows are unaffected.
*/

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'body_configs_v2' AND column_name = 'back_inset_top_mm'
  ) THEN
    ALTER TABLE body_configs_v2 ADD COLUMN back_inset_top_mm numeric NOT NULL DEFAULT 0;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'body_configs_v2' AND column_name = 'back_inset_bottom_mm'
  ) THEN
    ALTER TABLE body_configs_v2 ADD COLUMN back_inset_bottom_mm numeric NOT NULL DEFAULT 0;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'body_configs_v2' AND column_name = 'back_inset_left_mm'
  ) THEN
    ALTER TABLE body_configs_v2 ADD COLUMN back_inset_left_mm numeric NOT NULL DEFAULT 0;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'body_configs_v2' AND column_name = 'back_inset_right_mm'
  ) THEN
    ALTER TABLE body_configs_v2 ADD COLUMN back_inset_right_mm numeric NOT NULL DEFAULT 0;
  END IF;
END $$;
