CREATE TABLE IF NOT EXISTS calculator_defaults (
  id          text PRIMARY KEY DEFAULT 'default',
  corp_material_id uuid REFERENCES materials(id) ON DELETE SET NULL,
  hdf_material_id  uuid REFERENCES materials(id) ON DELETE SET NULL,
  updated_at  timestamptz DEFAULT now()
);

INSERT INTO calculator_defaults (id) VALUES ('default') ON CONFLICT DO NOTHING;

ALTER TABLE calculator_defaults ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can select calculator_defaults"
  ON calculator_defaults FOR SELECT TO authenticated
  USING (public.is_admin());

CREATE POLICY "Admins can insert calculator_defaults"
  ON calculator_defaults FOR INSERT TO authenticated
  WITH CHECK (public.is_admin());

CREATE POLICY "Admins can update calculator_defaults"
  ON calculator_defaults FOR UPDATE TO authenticated
  USING (public.is_admin()) WITH CHECK (public.is_admin());
