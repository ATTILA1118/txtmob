ALTER TABLE body_configs_v2
  ADD COLUMN IF NOT EXISTS calc_corp_material_id  UUID REFERENCES materials(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS calc_hdf_material_id   UUID REFERENCES materials(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS calc_front_material_id UUID REFERENCES materials(id) ON DELETE SET NULL;
