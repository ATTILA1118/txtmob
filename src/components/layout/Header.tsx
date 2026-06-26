import { useState, useEffect, useRef } from 'react';
import { ShoppingCart, Menu, X, ChevronDown, Home, Package, User, LogIn, LayoutDashboard, Box } from 'lucide-react';
import { useCart } from '../../context/CartContext';
import { useAuth } from '../../context/AuthContext';
import AuthModal from '../auth/AuthModal';
import { NavigationState } from '../../lib/types';

interface HeaderProps {
  nav: NavigationState;
  onNavigate: (state: NavigationState) => void;
}

export default function Header({ nav, onNavigate }: HeaderProps) {
  const { totalItems, openCart } = useCart();
  const { user, profile, signOut } = useAuth();
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [categoriesOpen, setCategoriesOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const categoriesCloseTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const userMenuCloseTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [authModal, setAuthModal] = useState<'login' | 'register' | null>(null);

  const categories = [
    { name: 'Bucătărie', slug: 'bucatarie' },
    { name: 'Dressing', slug: 'dressing' },
    { name: 'Birou', slug: 'birou' },
  ];

  useEffect(() => {
    const handler = () => setScrolled(window.scrollY > 20);
    window.addEventListener('scroll', handler);
    return () => window.removeEventListener('scroll', handler);
  }, []);

  const isHome = nav.page === 'home';
  const solidBg = scrolled || !isHome;
  const isAdminPage = nav.page.startsWith('admin');

  if (isAdminPage) return null;

  const handleSignOut = async () => {
    await signOut();
    setUserMenuOpen(false);
    onNavigate({ page: 'home' });
  };

  return (
    <>
      <header className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${solidBg ? 'bg-white shadow-sm' : 'bg-transparent'}`}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16 lg:h-20">
            <button
              onClick={() => onNavigate({ page: 'home' })}
              className="flex items-center"
            >
              <img
                src="/logo_TXT.jpg"
                alt="TXT MOB"
                className={`h-10 lg:h-12 w-auto transition-all duration-300 ${
                  solidBg
                    ? 'mix-blend-multiply opacity-90'
                    : 'invert brightness-200 sepia saturate-[3] hue-rotate-[5deg]'
                }`}
              />
            </button>

            <nav className="hidden lg:flex items-center gap-8">
              <button
                onClick={() => onNavigate({ page: 'home' })}
                className={`text-sm font-medium transition-colors hover:text-amber-600 ${solidBg ? 'text-stone-700' : 'text-white/90 hover:text-white'}`}
              >
                Acasă
              </button>
              <button
                onClick={() => onNavigate({ page: 'cabinets' })}
                className={`text-sm font-medium transition-colors hover:text-amber-600 ${solidBg ? 'text-stone-700' : 'text-white/90 hover:text-white'}`}
              >
                Corpuri Modulare
              </button>
              <div
                className="relative"
                onMouseEnter={() => { if (categoriesCloseTimer.current) clearTimeout(categoriesCloseTimer.current); setCategoriesOpen(true); }}
                onMouseLeave={() => { categoriesCloseTimer.current = setTimeout(() => setCategoriesOpen(false), 150); }}
              >
                <button
                  onClick={() => onNavigate({ page: 'products' })}
                  className={`flex items-center gap-1 text-sm font-medium transition-colors hover:text-amber-600 ${solidBg ? 'text-stone-700' : 'text-white/90 hover:text-white'}`}
                >
                  Promoții <ChevronDown size={14} className={`transition-transform ${categoriesOpen ? 'rotate-180' : ''}`} />
                </button>
                {categoriesOpen && (
                  <div className="absolute top-full left-1/2 -translate-x-1/2 pt-2 w-48 z-50">
                  <div className="bg-white rounded-xl shadow-xl border border-stone-100 py-2">
                    <button
                      onClick={() => { onNavigate({ page: 'products' }); setCategoriesOpen(false); }}
                      className="w-full text-left px-4 py-2 text-sm text-stone-600 hover:bg-stone-50 hover:text-amber-600 transition-colors font-medium"
                    >
                      Toate produsele
                    </button>
                    <div className="border-t border-stone-100 my-1" />
                    {categories.map(c => (
                      <button
                        key={c.slug}
                        onClick={() => { onNavigate({ page: 'products', categorySlug: c.slug }); setCategoriesOpen(false); }}
                        className="w-full text-left px-4 py-2 text-sm text-stone-600 hover:bg-stone-50 hover:text-amber-600 transition-colors"
                      >
                        {c.name}
                      </button>
                    ))}
                  </div>
                  </div>
                )}
              </div>
            </nav>

            <div className="flex items-center gap-2">
              <button
                onClick={openCart}
                className={`relative p-2 rounded-full transition-colors ${solidBg ? 'text-stone-700 hover:bg-stone-100' : 'text-white hover:bg-white/20'}`}
              >
                <ShoppingCart size={22} />
                {totalItems > 0 && (
                  <span className="absolute -top-1 -right-1 w-5 h-5 bg-amber-600 text-white text-xs rounded-full flex items-center justify-center font-medium">
                    {totalItems > 9 ? '9+' : totalItems}
                  </span>
                )}
              </button>

              {user ? (
                <div
                className="relative hidden lg:block"
                onMouseEnter={() => { if (userMenuCloseTimer.current) clearTimeout(userMenuCloseTimer.current); setUserMenuOpen(true); }}
                onMouseLeave={() => { userMenuCloseTimer.current = setTimeout(() => setUserMenuOpen(false), 150); }}
              >
                  <button className={`flex items-center gap-2 px-3 py-2 rounded-full transition-colors ${solidBg ? 'text-stone-700 hover:bg-stone-100' : 'text-white hover:bg-white/20'}`}>
                    <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold ${solidBg ? 'bg-amber-100 text-amber-700' : 'bg-amber-600 text-white'}`}>
                      {(profile?.full_name || user.email || 'U').charAt(0).toUpperCase()}
                    </div>
                    <ChevronDown size={13} className={`transition-transform ${userMenuOpen ? 'rotate-180' : ''}`} />
                  </button>
                  {userMenuOpen && (
                    <div className="absolute top-full right-0 pt-2 w-48 z-50">
                    <div className="bg-white rounded-xl shadow-xl border border-stone-100 py-2">
                      <div className="px-4 py-2 border-b border-stone-100 mb-1">
                        <p className="text-sm font-semibold text-stone-900 truncate">{profile?.full_name || 'Utilizator'}</p>
                        <p className="text-xs text-stone-500 truncate">{user.email}</p>
                      </div>
                      <button
                        onClick={() => { onNavigate({ page: 'profile' }); setUserMenuOpen(false); }}
                        className="w-full text-left px-4 py-2 text-sm text-stone-600 hover:bg-stone-50 hover:text-amber-600 transition-colors flex items-center gap-2"
                      >
                        <User size={14} /> Contul meu
                      </button>
                      {profile?.role === 'admin' && (
                        <button
                          onClick={() => { onNavigate({ page: 'admin' }); setUserMenuOpen(false); }}
                          className="w-full text-left px-4 py-2 text-sm text-stone-600 hover:bg-stone-50 hover:text-amber-600 transition-colors flex items-center gap-2"
                        >
                          <LayoutDashboard size={14} /> Panou Admin
                        </button>
                      )}
                      <div className="border-t border-stone-100 my-1" />
                      <button
                        onClick={handleSignOut}
                        className="w-full text-left px-4 py-2 text-sm text-red-600 hover:bg-red-50 transition-colors"
                      >
                        Deconectare
                      </button>
                    </div>
                    </div>
                  )}
                </div>
              ) : (
                <button
                  onClick={() => setAuthModal('login')}
                  className={`hidden lg:flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium transition-colors ${
                    solidBg ? 'bg-stone-900 text-white hover:bg-stone-800' : 'bg-white/10 border border-white/30 text-white hover:bg-white/20'
                  }`}
                >
                  <LogIn size={15} /> Autentificare
                </button>
              )}

              <button
                onClick={() => setMobileOpen(!mobileOpen)}
                className={`lg:hidden p-2 rounded-full transition-colors ${solidBg ? 'text-stone-700 hover:bg-stone-100' : 'text-white hover:bg-white/20'}`}
              >
                {mobileOpen ? <X size={22} /> : <Menu size={22} />}
              </button>
            </div>
          </div>
        </div>

        {mobileOpen && (
          <div className="lg:hidden bg-white border-t border-stone-100 shadow-lg">
            <div className="px-4 py-4 space-y-1">
              <button
                onClick={() => { onNavigate({ page: 'home' }); setMobileOpen(false); }}
                className="flex items-center gap-2 w-full text-left px-3 py-2.5 text-stone-700 hover:bg-stone-50 rounded-lg text-sm font-medium"
              >
                <Home size={16} /> Acasă
              </button>
              <button
                onClick={() => { onNavigate({ page: 'cabinets' }); setMobileOpen(false); }}
                className="flex items-center gap-2 w-full text-left px-3 py-2.5 text-stone-700 hover:bg-stone-50 rounded-lg text-sm font-medium"
              >
                <Box size={16} /> Corpuri Modulare
              </button>
              <button
                onClick={() => { onNavigate({ page: 'products' }); setMobileOpen(false); }}
                className="flex items-center gap-2 w-full text-left px-3 py-2.5 text-stone-700 hover:bg-stone-50 rounded-lg text-sm font-medium"
              >
                <Package size={16} /> Toate produsele
              </button>
              <div className="border-t border-stone-100 my-2" />
              {categories.map(c => (
                <button
                  key={c.slug}
                  onClick={() => { onNavigate({ page: 'products', categorySlug: c.slug }); setMobileOpen(false); }}
                  className="w-full text-left px-3 py-2.5 text-stone-600 hover:bg-stone-50 rounded-lg text-sm pl-8"
                >
                  {c.name}
                </button>
              ))}
              <div className="border-t border-stone-100 my-2" />
              {user ? (
                <>
                  <button
                    onClick={() => { onNavigate({ page: 'profile' }); setMobileOpen(false); }}
                    className="flex items-center gap-2 w-full text-left px-3 py-2.5 text-stone-700 hover:bg-stone-50 rounded-lg text-sm font-medium"
                  >
                    <User size={16} /> Contul meu
                  </button>
                  {profile?.role === 'admin' && (
                    <button
                      onClick={() => { onNavigate({ page: 'admin' }); setMobileOpen(false); }}
                      className="flex items-center gap-2 w-full text-left px-3 py-2.5 text-stone-700 hover:bg-stone-50 rounded-lg text-sm font-medium"
                    >
                      <LayoutDashboard size={16} /> Panou Admin
                    </button>
                  )}
                  <button
                    onClick={handleSignOut}
                    className="w-full text-left px-3 py-2.5 text-red-600 hover:bg-red-50 rounded-lg text-sm"
                  >
                    Deconectare
                  </button>
                </>
              ) : (
                <button
                  onClick={() => { setAuthModal('login'); setMobileOpen(false); }}
                  className="flex items-center gap-2 w-full text-left px-3 py-2.5 text-stone-700 hover:bg-stone-50 rounded-lg text-sm font-medium"
                >
                  <LogIn size={16} /> Autentificare
                </button>
              )}
            </div>
          </div>
        )}
      </header>

      {authModal && <AuthModal onClose={() => setAuthModal(null)} defaultMode={authModal} />}
    </>
  );
}
