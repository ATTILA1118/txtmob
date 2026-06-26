import { useEffect, useState } from 'react';
import { Save } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { invalidateSiteSettingsCache } from '../../lib/useSiteSettings';

interface Setting {
  key: string;
  label: string;
  value: string;
  group: string;
}

const GROUP_LABELS: Record<string, string> = {
  contact: 'Contact',
  general: 'General & Brand',
  hero: 'Pagina principală – Hero',
  promo: 'Pagina principală – Secțiunea avantaje',
};

const GROUP_ORDER = ['general', 'contact', 'hero', 'promo'];

export default function SiteSettingsAdminPage() {
  const [settings, setSettings] = useState<Setting[]>([]);
  const [draft, setDraft] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savedKeys, setSavedKeys] = useState<Set<string>>(new Set());

  useEffect(() => {
    supabase
      .from('site_settings')
      .select('key, label, value, group')
      .order('group')
      .then(({ data }) => {
        const rows = data || [];
        setSettings(rows);
        const d: Record<string, string> = {};
        for (const r of rows) d[r.key] = r.value;
        setDraft(d);
        setLoading(false);
      });
  }, []);

  function changed(key: string) {
    return draft[key] !== (settings.find(s => s.key === key)?.value ?? '');
  }

  const dirtyKeys = settings.filter(s => changed(s.key)).map(s => s.key);

  async function saveAll() {
    if (dirtyKeys.length === 0) return;
    setSaving(true);
    const now = new Date().toISOString();
    await Promise.all(
      dirtyKeys.map(key =>
        supabase
          .from('site_settings')
          .update({ value: draft[key], updated_at: now })
          .eq('key', key)
      )
    );
    setSettings(prev =>
      prev.map(s => dirtyKeys.includes(s.key) ? { ...s, value: draft[s.key] } : s)
    );
    invalidateSiteSettingsCache();
    setSavedKeys(new Set(dirtyKeys));
    setTimeout(() => setSavedKeys(new Set()), 2500);
    setSaving(false);
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-2 border-amber-600 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  const byGroup = GROUP_ORDER.map(g => ({
    group: g,
    label: GROUP_LABELS[g] || g,
    items: settings.filter(s => s.group === g),
  })).filter(g => g.items.length > 0);

  const isTextarea = (key: string) =>
    ['hero_title_2', 'hero_subtitle', 'promo_body', 'brand_tagline',
     'promo_feat_1_desc', 'promo_feat_2_desc', 'promo_feat_3_desc'].includes(key);

  return (
    <div className="max-w-3xl mx-auto">
      <div className="flex items-start justify-between mb-8">
        <div>
          <h2 className="text-2xl font-bold text-stone-900">Setări site</h2>
          <p className="text-stone-500 text-sm mt-1">Texte și informații afișate pe site.</p>
        </div>
        <button
          onClick={saveAll}
          disabled={saving || dirtyKeys.length === 0}
          className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold transition-all ${
            savedKeys.size > 0
              ? 'bg-green-600 text-white'
              : dirtyKeys.length > 0
              ? 'bg-amber-600 hover:bg-amber-500 text-white'
              : 'bg-stone-100 text-stone-400 cursor-not-allowed'
          }`}
        >
          <Save size={15} />
          {saving ? 'Se salvează...' : savedKeys.size > 0 ? 'Salvat!' : `Salvează${dirtyKeys.length > 0 ? ` (${dirtyKeys.length})` : ''}`}
        </button>
      </div>

      <div className="space-y-8">
        {byGroup.map(({ group, label, items }) => (
          <div key={group} className="bg-white rounded-2xl border border-stone-100 overflow-hidden">
            <div className="px-6 py-4 border-b border-stone-100 bg-stone-50">
              <h3 className="text-sm font-bold text-stone-700 uppercase tracking-wider">{label}</h3>
            </div>
            <div className="divide-y divide-stone-50">
              {items.map(s => (
                <div key={s.key} className="px-6 py-4">
                  <label className="block text-xs font-semibold text-stone-500 mb-1.5">
                    {s.label}
                    {changed(s.key) && (
                      <span className="ml-2 text-amber-600 font-normal">• modificat</span>
                    )}
                  </label>
                  {isTextarea(s.key) ? (
                    <textarea
                      rows={3}
                      value={draft[s.key] ?? ''}
                      onChange={e => setDraft(prev => ({ ...prev, [s.key]: e.target.value }))}
                      className="w-full border border-stone-200 rounded-xl px-3 py-2.5 text-stone-900 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-transparent resize-y"
                    />
                  ) : (
                    <input
                      type="text"
                      value={draft[s.key] ?? ''}
                      onChange={e => setDraft(prev => ({ ...prev, [s.key]: e.target.value }))}
                      className="w-full border border-stone-200 rounded-xl px-3 py-2.5 text-stone-900 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-transparent"
                    />
                  )}
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      {dirtyKeys.length > 0 && (
        <div className="sticky bottom-6 mt-6 flex justify-end">
          <button
            onClick={saveAll}
            disabled={saving}
            className="flex items-center gap-2 px-6 py-3 rounded-xl text-sm font-semibold bg-amber-600 hover:bg-amber-500 text-white shadow-lg shadow-amber-900/20 transition-all"
          >
            <Save size={15} />
            {saving ? 'Se salvează...' : `Salvează modificările (${dirtyKeys.length})`}
          </button>
        </div>
      )}
    </div>
  );
}
