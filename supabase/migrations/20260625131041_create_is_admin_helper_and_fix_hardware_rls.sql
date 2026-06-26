-- Create a SECURITY DEFINER function for admin check.
-- This avoids the "RLS on profiles" subquery chain that can fail in edge cases
-- when an RLS policy on one table queries another RLS-protected table.
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin'
  );
$$;

-- Re-create body_config_v2_hardware policies using the helper
DROP POLICY IF EXISTS "Admins can select body hardware" ON body_config_v2_hardware;
DROP POLICY IF EXISTS "Admins can insert body hardware" ON body_config_v2_hardware;
DROP POLICY IF EXISTS "Admins can update body hardware" ON body_config_v2_hardware;
DROP POLICY IF EXISTS "Admins can delete body hardware" ON body_config_v2_hardware;

CREATE POLICY "Admins can select body hardware"
  ON body_config_v2_hardware FOR SELECT
  TO authenticated
  USING (public.is_admin());

CREATE POLICY "Admins can insert body hardware"
  ON body_config_v2_hardware FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin());

CREATE POLICY "Admins can update body hardware"
  ON body_config_v2_hardware FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY "Admins can delete body hardware"
  ON body_config_v2_hardware FOR DELETE
  TO authenticated
  USING (public.is_admin());

-- Apply the same fix to body_configs_v2 policies for consistency
DROP POLICY IF EXISTS "Admins can select body_configs_v2" ON body_configs_v2;
DROP POLICY IF EXISTS "Admins can insert body_configs_v2" ON body_configs_v2;
DROP POLICY IF EXISTS "Admins can update body_configs_v2" ON body_configs_v2;
DROP POLICY IF EXISTS "Admins can delete body_configs_v2" ON body_configs_v2;
DROP POLICY IF EXISTS "Authenticated users can view published body_configs_v2" ON body_configs_v2;

CREATE POLICY "Admins can select body_configs_v2"
  ON body_configs_v2 FOR SELECT
  TO authenticated
  USING (public.is_admin());

CREATE POLICY "Admins can insert body_configs_v2"
  ON body_configs_v2 FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin());

CREATE POLICY "Admins can update body_configs_v2"
  ON body_configs_v2 FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY "Admins can delete body_configs_v2"
  ON body_configs_v2 FOR DELETE
  TO authenticated
  USING (public.is_admin());

CREATE POLICY "Authenticated users can view published body_configs_v2"
  ON body_configs_v2 FOR SELECT
  TO authenticated
  USING (published = true OR public.is_admin());
