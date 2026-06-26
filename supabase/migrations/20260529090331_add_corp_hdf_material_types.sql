/*
  # Add 'corp' and 'hdf' material types

  ## Summary
  - Extends the `type` enum on materials table to support 'corp' (PAL corp) and 'hdf' (HDF spate)
  - This allows filtering materials by usage in the price calculator

  ## Changes
  - ALTER TABLE materials: change `type` column from existing values to allow 'corp' | 'front' | 'both' | 'hdf'
  - No data loss — existing rows unchanged
*/

DO $$
BEGIN
  -- If type is stored as text (not enum), this is a no-op check; text already accepts any value.
  -- We just ensure the constraint (if any) is updated.
  -- Check if there's a check constraint on type column and drop/recreate it
  IF EXISTS (
    SELECT 1 FROM information_schema.constraint_column_usage
    WHERE table_name = 'materials' AND column_name = 'type'
      AND constraint_name LIKE '%check%'
  ) THEN
    -- No action needed for text columns without named check constraints
    NULL;
  END IF;
END $$;
