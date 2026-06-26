/*
  # Create hardware-images Storage Bucket

  Creates a public Supabase Storage bucket for hardware item images (feronerii).

  ## Details
  - Bucket name: hardware-images
  - Public access: yes (images displayed publicly in the frontend)
  - File size limit: 2MB per file
  - Allowed MIME types: image/png, image/jpeg, image/webp, image/jpg

  ## Security
  - Authenticated users (admins) can upload/update/delete images
  - Anyone can read/view images (public bucket)
*/

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'hardware-images',
  'hardware-images',
  true,
  2097152,
  ARRAY['image/png', 'image/jpeg', 'image/webp', 'image/jpg']
)
ON CONFLICT (id) DO NOTHING;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'storage' AND tablename = 'objects'
    AND policyname = 'Public can view hardware images'
  ) THEN
    CREATE POLICY "Public can view hardware images"
      ON storage.objects FOR SELECT
      TO public
      USING (bucket_id = 'hardware-images');
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'storage' AND tablename = 'objects'
    AND policyname = 'Authenticated users can upload hardware images'
  ) THEN
    CREATE POLICY "Authenticated users can upload hardware images"
      ON storage.objects FOR INSERT
      TO authenticated
      WITH CHECK (bucket_id = 'hardware-images');
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'storage' AND tablename = 'objects'
    AND policyname = 'Authenticated users can update hardware images'
  ) THEN
    CREATE POLICY "Authenticated users can update hardware images"
      ON storage.objects FOR UPDATE
      TO authenticated
      USING (bucket_id = 'hardware-images')
      WITH CHECK (bucket_id = 'hardware-images');
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'storage' AND tablename = 'objects'
    AND policyname = 'Authenticated users can delete hardware images'
  ) THEN
    CREATE POLICY "Authenticated users can delete hardware images"
      ON storage.objects FOR DELETE
      TO authenticated
      USING (bucket_id = 'hardware-images');
  END IF;
END $$;
