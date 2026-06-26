/*
  # Create pages table for editable site content

  ## Summary
  Adds a `pages` table to store editable static content pages (Despre noi, Livrare,
  Garanție, Returnare, GDPR, Contact etc.). Each page has a fixed slug used to
  look it up, a title, and a body stored as plain text / markdown.

  ## New Tables
  - `pages`
    - `id` (uuid, PK)
    - `slug` (text, unique) — identifier used in code (e.g. "despre-noi")
    - `title` (text) — displayed page heading
    - `content` (text) — full page body (markdown/plain text)
    - `updated_at` (timestamptz) — last edit timestamp

  ## Security
  - RLS enabled
  - Public SELECT (anyone can read published pages)
  - Admins (role = 'admin' via profiles) can INSERT / UPDATE
*/

CREATE TABLE IF NOT EXISTS pages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text UNIQUE NOT NULL,
  title text NOT NULL DEFAULT '',
  content text NOT NULL DEFAULT '',
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE pages ENABLE ROW LEVEL SECURITY;

-- Anyone can read pages
CREATE POLICY "Anyone can read pages"
  ON pages FOR SELECT
  TO public
  USING (true);

-- Only admins can insert pages
CREATE POLICY "Admins can insert pages"
  ON pages FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'admin'
    )
  );

-- Only admins can update pages
CREATE POLICY "Admins can update pages"
  ON pages FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'admin'
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'admin'
    )
  );
