import { useEffect, useState } from 'react';
import { Save, ChevronLeft, FileText } from 'lucide-react';
import { supabase } from '../../lib/supabase';

interface Page {
  id: string;
  slug: string;
  title: string;
  content: string;
  updated_at: string;
}

const PAGE_LABELS: Record<string, string> = {
  'despre-noi': 'Despre noi',
  'livrare': 'Livrare și montaj',
  'garantie': 'Garanție',
  'returnare': 'Returnare produse',
  'gdpr': 'Protecția datelor (GDPR)',
  'contact': 'Contact',
};

export default function PagesAdminPage() {
  const [pages, setPages] = useState<Page[]>([]);
  const [selected, setSelected] = useState<Page | null>(null);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    supabase
      .from('pages')
      .select('*')
      .order('slug')
      .then(({ data }) => {
        setPages(data || []);
        setLoading(false);
      });
  }, []);

  function select(page: Page) {
    setSelected(page);
    setTitle(page.title);
    setContent(page.content);
    setSaved(false);
  }

  function back() {
    setSelected(null);
    setSaved(false);
  }

  async function save() {
    if (!selected) return;
    setSaving(true);
    const { data, error } = await supabase
      .from('pages')
      .update({ title, content, updated_at: new Date().toISOString() })
      .eq('id', selected.id)
      .select()
      .single();
    setSaving(false);
    if (!error && data) {
      setPages(prev => prev.map(p => p.id === data.id ? data : p));
      setSelected(data);
      setSaved(true);
      setTimeout(() => setSaved(false), 2500);
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-2 border-amber-600 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (selected) {
    return (
      <div className="max-w-4xl mx-auto">
        <div className="flex items-center gap-3 mb-6">
          <button
            onClick={back}
            className="flex items-center gap-1.5 text-sm text-stone-500 hover:text-stone-900 transition-colors"
          >
            <ChevronLeft size={16} /> Înapoi
          </button>
          <span className="text-stone-300">/</span>
          <h2 className="text-stone-900 font-semibold text-sm">{PAGE_LABELS[selected.slug] || selected.slug}</h2>
        </div>

        <div className="bg-white rounded-2xl border border-stone-100 p-6 space-y-5">
          <div>
            <label className="block text-xs font-semibold text-stone-500 uppercase tracking-wider mb-1.5">
              Titlu pagină
            </label>
            <input
              value={title}
              onChange={e => setTitle(e.target.value)}
              className="w-full border border-stone-200 rounded-xl px-4 py-3 text-stone-900 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-transparent"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-stone-500 uppercase tracking-wider mb-1.5">
              Conținut
            </label>
            <p className="text-xs text-stone-400 mb-2">
              Poți folosi Markdown: <code className="bg-stone-100 px-1 rounded">## Titlu</code>, <code className="bg-stone-100 px-1 rounded">**bold**</code>, <code className="bg-stone-100 px-1 rounded">- element listă</code>
            </p>
            <textarea
              value={content}
              onChange={e => setContent(e.target.value)}
              rows={22}
              className="w-full border border-stone-200 rounded-xl px-4 py-3 text-stone-900 text-sm font-mono leading-relaxed focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-transparent resize-y"
            />
          </div>

          <div className="flex items-center justify-between pt-2">
            <p className="text-xs text-stone-400">
              Ultima modificare:{' '}
              {new Date(selected.updated_at).toLocaleDateString('ro-RO', {
                day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit',
              })}
            </p>
            <button
              onClick={save}
              disabled={saving}
              className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold transition-all ${
                saved
                  ? 'bg-green-600 text-white'
                  : 'bg-amber-600 hover:bg-amber-500 text-white'
              } disabled:opacity-60`}
            >
              <Save size={15} />
              {saving ? 'Se salvează...' : saved ? 'Salvat!' : 'Salvează'}
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto">
      <div className="mb-8">
        <h2 className="text-2xl font-bold text-stone-900">Pagini de conținut</h2>
        <p className="text-stone-500 text-sm mt-1">Editează textele afișate pe paginile statice ale site-ului.</p>
      </div>

      <div className="space-y-3">
        {pages.map(page => (
          <button
            key={page.id}
            onClick={() => select(page)}
            className="w-full flex items-center gap-4 bg-white border border-stone-100 rounded-2xl px-5 py-4 hover:border-amber-300 hover:shadow-sm transition-all text-left group"
          >
            <div className="w-10 h-10 rounded-xl bg-amber-50 flex items-center justify-center shrink-0">
              <FileText size={18} className="text-amber-600" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="font-semibold text-stone-900 text-sm">{page.title}</p>
              <p className="text-xs text-stone-400 mt-0.5">
                /{page.slug} · Modificat:{' '}
                {new Date(page.updated_at).toLocaleDateString('ro-RO', {
                  day: 'numeric', month: 'short', year: 'numeric',
                })}
              </p>
            </div>
            <ChevronLeft size={16} className="text-stone-300 group-hover:text-amber-500 rotate-180 transition-colors shrink-0" />
          </button>
        ))}
      </div>
    </div>
  );
}
