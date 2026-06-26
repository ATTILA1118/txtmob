ALTER TABLE body_configs_v2
  ADD COLUMN IF NOT EXISTS calc_manual_inputs JSONB;
