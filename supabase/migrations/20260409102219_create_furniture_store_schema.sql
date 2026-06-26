/*
  # Furniture Store Schema

  ## Overview
  Initial schema for the online furniture store (magazin online de corpuri de mobila).

  ## New Tables

  ### 1. categories
  - `id` (uuid, primary key)
  - `name` (text) - category name in Romanian
  - `slug` (text, unique) - URL-friendly identifier
  - `description` (text) - short description
  - `image_url` (text) - category cover image
  - `created_at` (timestamp)

  ### 2. products
  - `id` (uuid, primary key)
  - `name` (text) - product name
  - `slug` (text, unique) - URL-friendly identifier
  - `description` (text) - full product description
  - `short_description` (text) - brief summary
  - `price` (numeric) - price in RON
  - `original_price` (numeric, nullable) - original price for discount display
  - `category_id` (uuid, FK to categories)
  - `image_url` (text) - main product image
  - `gallery` (text[]) - additional images
  - `material` (text) - material description
  - `color` (text) - color name
  - `dimensions` (jsonb) - width, height, depth in cm
  - `stock` (integer) - available units
  - `featured` (boolean) - show on homepage
  - `rating` (numeric) - average rating 0-5
  - `reviews_count` (integer)
  - `created_at` (timestamp)

  ## Security
  - RLS enabled on all tables
  - Public read access for products and categories (e-commerce requirement)
*/

CREATE TABLE IF NOT EXISTS categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  slug text UNIQUE NOT NULL,
  description text DEFAULT '',
  image_url text DEFAULT '',
  created_at timestamptz DEFAULT now()
);

ALTER TABLE categories ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view categories"
  ON categories FOR SELECT
  TO anon, authenticated
  USING (true);

CREATE TABLE IF NOT EXISTS products (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  slug text UNIQUE NOT NULL,
  description text DEFAULT '',
  short_description text DEFAULT '',
  price numeric(10, 2) NOT NULL DEFAULT 0,
  original_price numeric(10, 2),
  category_id uuid REFERENCES categories(id) ON DELETE SET NULL,
  image_url text DEFAULT '',
  gallery text[] DEFAULT '{}',
  material text DEFAULT '',
  color text DEFAULT '',
  dimensions jsonb DEFAULT '{}',
  stock integer NOT NULL DEFAULT 0,
  featured boolean NOT NULL DEFAULT false,
  rating numeric(3, 2) DEFAULT 0,
  reviews_count integer DEFAULT 0,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE products ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view products"
  ON products FOR SELECT
  TO anon, authenticated
  USING (true);

CREATE INDEX IF NOT EXISTS products_category_id_idx ON products(category_id);
CREATE INDEX IF NOT EXISTS products_featured_idx ON products(featured);
CREATE INDEX IF NOT EXISTS products_slug_idx ON products(slug);
