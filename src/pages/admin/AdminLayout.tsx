import { ReactNode, useState } from 'react';
import { LayoutDashboard, Package, ShoppingBag, Menu, LogOut, ChevronRight, Wrench, Layers, Tag, Settings2, LayoutList, FileText, SlidersHorizontal, BadgeDollarSign, Scissors } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { NavigationState, Page } from '../../lib/types';

interface AdminLayoutProps {
  children: ReactNode;
  currentPage: Page;
  onNavigate: (state: NavigationState) => void;
}

const NAV_GROUPS = [
  {
    label: 'General',
    items: [
      { page: 'admin' as Page, icon: LayoutDashboard, label: 'Dashboard' },
      { page: 'admin-orders' as Page, icon: ShoppingBag, label: 'Comenzi' },
    ],
  },
  {
    label: 'Corpuri Modulare',
    items: [
      { page: 'admin-bodies' as Page, icon: LayoutList, label: 'Corpuri' },
      { page: 'admin-body-configurator' as Page, icon: Settings2, label: 'Configurator' },
      { page: 'admin-subcategories' as Page, icon: Layers, label: 'Subcategorii' },
      { page: 'admin-materials' as Page, icon: Tag, label: 'Materiale' },
      { page: 'admin-hardware' as Page, icon: Wrench, label: 'Feronerii' },
      { page: 'admin-edgebands' as Page, icon: Scissors, label: 'Canturi' },
      { page: 'admin-price-calculator' as Page, icon: BadgeDollarSign, label: 'Manopere' },
    ],
  },
  {
    label: 'Catalog General',
    items: [
      { page: 'admin-products' as Page, icon: Package, label: 'Produse' },
    ],
  },
  {
    label: 'Site',
    items: [
      { page: 'admin-pages' as Page, icon: FileText, label: 'Pagini conținut' },
      { page: 'admin-settings' as Page, icon: SlidersHorizontal, label: 'Setări site' },
    ],
  },
];

const ALL_ITEMS = NAV_GROUPS.flatMap(g => g.items);

export default function AdminLayout({ children, currentPage, onNavigate }: AdminLayoutProps) {
  const { profile, signOut } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const handleSignOut = async () => {
    await signOut();
    onNavigate({ page: 'home' });
  };

  const currentLabel = ALL_ITEMS.find(i => i.page === currentPage || currentPage.startsWith(i.page + '-edit'))?.label || 'Admin';

  return (
    <div className="min-h-screen bg-stone-50 flex">
      <aside className={`fixed inset-y-0 left-0 z-40 w-64 bg-stone-900 flex flex-col transition-transform duration-300 ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'} lg:translate-x-0 lg:static lg:flex`}>
        <div className="p-6 border-b border-stone-800">
          <div className="text-xl font-bold text-white">
            MOBILA<span className="text-amber-400">RO</span>
          </div>
          <p className="text-xs text-stone-400 mt-1">Panou administrare</p>
        </div>

        <nav className="flex-1 p-4 overflow-y-auto space-y-5">
          {NAV_GROUPS.map(group => (
            <div key={group.label}>
              <p className="text-xs font-semibold text-stone-600 uppercase tracking-wider px-4 mb-2">{group.label}</p>
              <div className="space-y-0.5">
                {group.items.map(item => {
                  const Icon = item.icon;
                  const active = currentPage === item.page || currentPage === (item.page + '-edit') || (item.page === 'admin-cabinets' && currentPage === 'admin-cabinet-edit') || (item.page === 'admin-products' && currentPage === 'admin-product-edit') || (item.page === 'admin-bodies' && currentPage === 'admin-body-configurator');
                  return (
                    <button
                      key={item.page}
                      onClick={() => { onNavigate({ page: item.page }); setSidebarOpen(false); }}
                      className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                        active ? 'bg-amber-600 text-white' : 'text-stone-400 hover:bg-stone-800 hover:text-white'
                      }`}
                    >
                      <Icon size={16} />
                      {item.label}
                      {active && <ChevronRight size={13} className="ml-auto" />}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        <div className="p-4 border-t border-stone-800">
          <div className="flex items-center gap-3 px-4 py-3 mb-2">
            <div className="w-8 h-8 rounded-full bg-amber-600 flex items-center justify-center text-white text-sm font-bold">
              {profile?.full_name?.charAt(0).toUpperCase() || 'A'}
            </div>
            <div className="min-w-0">
              <p className="text-sm font-medium text-white truncate">{profile?.full_name || 'Admin'}</p>
              <p className="text-xs text-stone-400">Administrator</p>
            </div>
          </div>
          <button
            onClick={handleSignOut}
            className="w-full flex items-center gap-2 px-4 py-2.5 text-stone-400 hover:bg-stone-800 hover:text-red-400 rounded-xl text-sm transition-colors"
          >
            <LogOut size={16} /> Deconectare
          </button>
        </div>
      </aside>

      {sidebarOpen && (
        <div className="fixed inset-0 bg-black/50 z-30 lg:hidden" onClick={() => setSidebarOpen(false)} />
      )}

      <div className="flex-1 flex flex-col min-w-0">
        <header className="bg-white border-b border-stone-100 px-4 sm:px-8 py-4 flex items-center gap-4">
          <button
            onClick={() => setSidebarOpen(true)}
            className="lg:hidden p-2 rounded-lg hover:bg-stone-100 text-stone-600 transition-colors"
          >
            <Menu size={20} />
          </button>
          <h1 className="text-stone-900 font-semibold text-lg">{currentLabel}</h1>
          <button
            onClick={() => onNavigate({ page: 'home' })}
            className="ml-auto text-xs text-stone-500 hover:text-amber-600 transition-colors"
          >
            ← Înapoi la magazin
          </button>
        </header>
        <main className="flex-1 p-4 sm:p-8 overflow-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
