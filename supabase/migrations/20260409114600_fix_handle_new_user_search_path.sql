/*
  # Fix handle_new_user trigger search_path

  The trigger function was failing with "Database error saving new user" because
  it lacked an explicit search_path, causing it to not find the public.profiles table.
  Adding SET search_path = public fixes this.
*/

CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  admin_exists boolean;
BEGIN
  SELECT EXISTS (SELECT 1 FROM profiles WHERE role = 'admin') INTO admin_exists;

  INSERT INTO profiles (id, full_name, role)
  VALUES (
    new.id,
    COALESCE(new.raw_user_meta_data->>'full_name', ''),
    CASE WHEN admin_exists THEN 'customer' ELSE 'admin' END
  )
  ON CONFLICT (id) DO NOTHING;

  RETURN new;
END;
$$;
