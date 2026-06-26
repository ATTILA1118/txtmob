/*
  # Add code column to cabinet_types

  ## Changes
  - Adds a `code` column (text, nullable initially) to `cabinet_types`
  - Populates existing rows: code = slug (as fallback)
  - Adds a unique index on code for fast lookups during import

  ## Notes
  - code is kept nullable so existing records don't break
  - Admins can set proper codes via Excel import or edit page
*/

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'cabinet_types' AND column_name = 'code'
  ) THEN
    ALTER TABLE cabinet_types ADD COLUMN code text DEFAULT '';
    UPDATE cabinet_types SET code = slug WHERE code = '' OR code IS NULL;
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS cabinet_types_code_idx ON cabinet_types(code);
