ALTER TABLE body_configs_v2
  ADD COLUMN IF NOT EXISTS back_setback_mm    numeric NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS grain_invert_corp  boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS grain_invert_front boolean NOT NULL DEFAULT false;
