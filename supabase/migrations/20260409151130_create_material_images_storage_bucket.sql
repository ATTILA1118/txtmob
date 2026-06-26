/*
  # Create material-images Storage Bucket

  Creates a public Supabase Storage bucket for material swatch images.

  ## Details
  - Bucket name: material-images
  - Public access: yes (images are displayed publicly in the frontend)
  - File size limit: 2MB per file
  - Allowed MIME types: image/png, image/jpeg, image/webp

  ## Security
  - Authenticated users (admins) can upload/delete images
  - Anyone can read/view images (public bucket)
*/

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'material-images',
  'material-images',
  true,
  2097152,
  ARRAY['image/png', 'image/jpeg', 'image/webp', 'image/jpg']
)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "Public can view material images"
  ON storage.objects FOR SELECT
  TO public
  USING (bucket_id = 'material-images');

CREATE POLICY "Authenticated users can upload material images"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (bucket_id = 'material-images');

CREATE POLICY "Authenticated users can update material images"
  ON storage.objects FOR UPDATE
  TO authenticated
  USING (bucket_id = 'material-images')
  WITH CHECK (bucket_id = 'material-images');

CREATE POLICY "Authenticated users can delete material images"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (bucket_id = 'material-images');
