const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL as string;

function isSupabaseStorageUrl(url: string): boolean {
  return url.includes('/storage/v1/object/public/');
}

export function getResizedImageUrl(url: string, width: number, height?: number): string {
  if (!url || !isSupabaseStorageUrl(url)) return url;
  const h = height ?? width;
  const base = url.split('?')[0];
  return `${base}?width=${width}&height=${h}&resize=cover&quality=75`;
}

export function getSwatchUrl(url: string): string {
  return getResizedImageUrl(url, 96, 96);
}

export function getThumbnailUrl(url: string): string {
  return getResizedImageUrl(url, 128, 128);
}

export function getMediumUrl(url: string): string {
  return getResizedImageUrl(url, 400, 400);
}
