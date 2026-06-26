/*
  # Create product-images storage bucket

  ## Summary
  Creates a new public storage bucket for product and cabinet images.

  ## Details
  1. New Bucket
    - Name: `product-images`
    - Public: YES (images accessible without authentication)
    - File size limit: 5MB per file
    - Allowed MIME types: image/png, image/jpeg, image/webp, image/jpg

  2. Security Policies
    - Anyone can view (SELECT) images from this bucket
    - Only authenticated users can upload (INSERT) images
    - Only authenticated users can update images
    - Only authenticated users can delete images

  ## Notes
  - This bucket is used for cabinet_types.image_url, cabinet_types.gallery[], products.image_url, products.gallery[]
  - Images are organized in subfolders: cabinets/ and products/
*/

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'product-images',
  'product-images',
  true,
  5242880,
  ARRAY['image/png', 'image/jpeg', 'image/webp', 'image/jpg']
)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "Public can view product images"
  ON storage.objects FOR SELECT
  TO public
  USING (bucket_id = 'product-images');

CREATE POLICY "Authenticated users can upload product images"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (bucket_id = 'product-images');

CREATE POLICY "Authenticated users can update product images"
  ON storage.objects FOR UPDATE
  TO authenticated
  USING (bucket_id = 'product-images')
  WITH CHECK (bucket_id = 'product-images');

CREATE POLICY "Authenticated users can delete product images"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (bucket_id = 'product-images');
