/*
  # Refactor drawer elements in body_configs_v2

  ## Summary
  The drawer system has been redesigned from scratch. Previously, drawers were
  stored as a nested array inside a "drawer_zone" element within interior_elements.
  Now, each drawer box is an independent element of type "drawer" in interior_elements.

  ## Changes
  - Remove all interior elements of type "drawer_zone" from body_configs_v2
    (they contain stale/broken data from the old system)
  - The new "drawer" element type uses three new fields:
    - drawer_front_type: 'applied' | 'inset'
    - drawer_side_height_mm: number (height of the side panel = box height)
    - drawer_distance_from_below_mm: number (gap from obstacle below)

  ## Notes
  - No data loss: structural elements (shelves, dividers, back panels) are preserved
  - Drawers must be re-configured using the new drag & drop interface
*/

UPDATE body_configs_v2
SET interior_elements = (
  SELECT jsonb_agg(el)
  FROM jsonb_array_elements(interior_elements) AS el
  WHERE el->>'type' != 'drawer_zone'
)
WHERE interior_elements IS NOT NULL
  AND EXISTS (
    SELECT 1 FROM jsonb_array_elements(interior_elements) AS el
    WHERE el->>'type' = 'drawer_zone'
  );
