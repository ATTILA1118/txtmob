import { useEffect, useState } from 'react';
import { supabase } from './supabase';

type Settings = Record<string, string>;

let cache: Settings | null = null;
let pending: Promise<Settings> | null = null;

async function fetchSettings(): Promise<Settings> {
  if (cache) return cache;
  if (pending) return pending;
  pending = supabase
    .from('site_settings')
    .select('key, value')
    .then(({ data }) => {
      const map: Settings = {};
      for (const row of data || []) map[row.key] = row.value;
      cache = map;
      pending = null;
      return map;
    });
  return pending;
}

export function invalidateSiteSettingsCache() {
  cache = null;
}

export function useSiteSettings() {
  const [settings, setSettings] = useState<Settings>(cache ?? {});
  const [loading, setLoading] = useState(!cache);

  useEffect(() => {
    if (cache) { setSettings(cache); setLoading(false); return; }
    fetchSettings().then(s => { setSettings(s); setLoading(false); });
  }, []);

  function get(key: string, fallback = ''): string {
    return settings[key] ?? fallback;
  }

  return { settings, loading, get };
}
