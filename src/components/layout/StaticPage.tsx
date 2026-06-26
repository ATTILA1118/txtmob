import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import { NavigationState } from '../../lib/types';
import { ChevronLeft } from 'lucide-react';

interface StaticPageProps {
  slug: string;
  onNavigate: (state: NavigationState) => void;
}

interface Page {
  title: string;
  content: string;
  updated_at: string;
}

function renderMarkdown(text: string): string {
  return text
    // h2
    .replace(/^## (.+)$/gm, '<h2 class="text-xl font-bold text-stone-900 mt-8 mb-3">$1</h2>')
    // h3
    .replace(/^### (.+)$/gm, '<h3 class="text-base font-semibold text-stone-800 mt-6 mb-2">$1</h3>')
    // bold
    .replace(/\*\*(.+?)\*\*/g, '<strong class="font-semibold text-stone-900">$1</strong>')
    // inline code
    .replace(/`(.+?)`/g, '<code class="bg-stone-100 text-stone-700 px-1.5 py-0.5 rounded text-sm font-mono">$1</code>')
    // unordered list items
    .replace(/^- (.+)$/gm, '<li class="ml-4 list-disc text-stone-600">$1</li>')
    // wrap consecutive <li> in <ul>
    .replace(/(<li[^>]*>.*<\/li>\n?)+/gs, (match) => `<ul class="space-y-1.5 my-3">${match}</ul>`)
    // paragraphs (blank-line separated blocks not already wrapped in html)
    .split(/\n{2,}/)
    .map(block => {
      const trimmed = block.trim();
      if (!trimmed) return '';
      if (trimmed.startsWith('<')) return trimmed;
      return `<p class="text-stone-600 leading-relaxed">${trimmed.replace(/\n/g, '<br />')}</p>`;
    })
    .join('\n');
}

export default function StaticPage({ slug, onNavigate }: StaticPageProps) {
  const [page, setPage] = useState<Page | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    supabase
      .from('pages')
      .select('title, content, updated_at')
      .eq('slug', slug)
      .maybeSingle()
      .then(({ data }) => {
        setPage(data);
        setLoading(false);
      });
  }, [slug]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-stone-50">
        <div className="w-8 h-8 border-2 border-amber-600 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!page) {
    return (
      <div className="min-h-screen bg-stone-50 flex flex-col items-center justify-center gap-4">
        <p className="text-stone-500">Pagina nu a fost găsită.</p>
        <button
          onClick={() => onNavigate({ page: 'home' })}
          className="text-sm text-amber-600 hover:underline"
        >
          Înapoi acasă
        </button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-stone-50">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <button
          onClick={() => onNavigate({ page: 'home' })}
          className="flex items-center gap-1.5 text-sm text-stone-500 hover:text-amber-600 transition-colors mb-8"
        >
          <ChevronLeft size={16} /> Acasă
        </button>

        <h1 className="text-3xl font-bold text-stone-900 mb-8">{page.title}</h1>

        <div
          className="space-y-4"
          dangerouslySetInnerHTML={{ __html: renderMarkdown(page.content) }}
        />

        <p className="text-xs text-stone-400 mt-12 pt-6 border-t border-stone-200">
          Ultima actualizare:{' '}
          {new Date(page.updated_at).toLocaleDateString('ro-RO', {
            day: 'numeric', month: 'long', year: 'numeric',
          })}
        </p>
      </div>
    </div>
  );
}
