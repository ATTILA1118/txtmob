/*
  # Fix materials_type_check constraint to include 'hdf'

  The check constraint on materials.type was missing 'hdf', causing inserts
  to fail when selecting HDF as material type. This migration drops the old
  constraint and replaces it with one that includes all four valid values.
*/

ALTER TABLE materials DROP CONSTRAINT IF EXISTS materials_type_check;

ALTER TABLE materials ADD CONSTRAINT materials_type_check
  CHECK (type = ANY (ARRAY['corp'::text, 'front'::text, 'both'::text, 'hdf'::text]));
