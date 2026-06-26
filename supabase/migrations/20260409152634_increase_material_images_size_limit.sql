/*
  # Increase material-images bucket file size limit

  Increases the maximum file size per image from 2MB to 10MB to accommodate
  larger swatch images.
*/

UPDATE storage.buckets
SET file_size_limit = 10485760
WHERE id = 'material-images';
