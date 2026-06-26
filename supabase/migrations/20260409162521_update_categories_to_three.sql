/*
  # Update categories to only 3 types

  ## Summary
  Remove unused categories (Baie, Dormitor, Hol, Living) and add Dressing category.
  Keep only: Bucătărie, Dressing, Birou.

  ## Changes
  - Reassign products from removed categories to NULL (category_id becomes null)
  - Delete subcategories linked to removed categories
  - Delete categories: Baie, Dormitor, Hol, Living
  - Insert new category: Dressing

  ## Notes
  - Products linked to removed categories will have category_id set to NULL to avoid FK violations
  - cabinet_types linked to removed categories will also be set to NULL
*/

UPDATE products
SET category_id = NULL
WHERE category_id IN (
  SELECT id FROM categories WHERE slug IN ('baie', 'dormitor', 'hol', 'living')
);

UPDATE cabinet_types
SET category_id = NULL
WHERE category_id IN (
  SELECT id FROM categories WHERE slug IN ('baie', 'dormitor', 'hol', 'living')
);

DELETE FROM subcategories
WHERE category_id IN (
  SELECT id FROM categories WHERE slug IN ('baie', 'dormitor', 'hol', 'living')
);

DELETE FROM categories WHERE slug IN ('baie', 'dormitor', 'hol', 'living');

INSERT INTO categories (name, slug, description)
VALUES ('Dressing', 'dressing', '')
ON CONFLICT (slug) DO NOTHING;
