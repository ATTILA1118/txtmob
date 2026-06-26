import { useState } from 'react';
import { CartProvider } from './context/CartContext';
import { AuthProvider } from './context/AuthContext';
import { MaterialPreferenceProvider } from './context/MaterialPreferenceContext';
import Header from './components/layout/Header';
import Footer from './components/layout/Footer';
import StaticPage from './components/layout/StaticPage';
import CartDrawer from './components/cart/CartDrawer';
import AuthModal from './components/auth/AuthModal';
import HomePage from './pages/HomePage';
import ProductsPage from './pages/ProductsPage';
import ProductDetailPage from './pages/ProductDetailPage';
import CabinetsPage from './pages/CabinetsPage';
import CabinetDetailPage from './pages/CabinetDetailPage';
import CheckoutPage from './pages/CheckoutPage';
import OrderConfirmationPage from './pages/OrderConfirmationPage';
import ProfilePage from './pages/ProfilePage';
import AdminLayout from './pages/admin/AdminLayout';
import DashboardPage from './pages/admin/DashboardPage';
import ProductsAdminPage from './pages/admin/ProductsAdminPage';
import ProductEditPage from './pages/admin/ProductEditPage';
import OrdersAdminPage from './pages/admin/OrdersAdminPage';
import CabinetsAdminPage from './pages/admin/CabinetsAdminPage';
import CabinetEditPage from './pages/admin/CabinetEditPage';
import MaterialsAdminPage from './pages/admin/MaterialsAdminPage';
import HardwareAdminPage from './pages/admin/HardwareAdminPage';
import EdgebandsAdminPage from './pages/admin/EdgebandsAdminPage';
import SubcategoriesAdminPage from './pages/admin/SubcategoriesAdminPage';
import BodyConfiguratorPage from './pages/admin/BodyConfiguratorPage';
import BodiesAdminPage from './pages/admin/BodiesAdminPage';
import PagesAdminPage from './pages/admin/PagesAdminPage';
import SiteSettingsAdminPage from './pages/admin/SiteSettingsAdminPage';
import PriceCalculatorAdminPage from './pages/admin/PriceCalculatorAdminPage';
import { NavigationState } from './lib/types';

function AppContent() {
  const [nav, setNav] = useState<NavigationState>(() => {
    try {
      const saved = sessionStorage.getItem('nav');
      return saved ? JSON.parse(saved) : { page: 'home' };
    } catch {
      return { page: 'home' };
    }
  });
  const [authModalOpen, setAuthModalOpen] = useState(false);

  const handleNavigate = (state: NavigationState) => {
    setNav(state);
    try {
      sessionStorage.setItem('nav', JSON.stringify(state));
    } catch {}
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const isAdminPage = nav.page.startsWith('admin');

  const show = (page: string) => ({ style: { display: nav.page === page ? undefined : 'none' } });

  if (isAdminPage) {
    const isEditProduct = nav.page === 'admin-product-edit';
    const isEditCabinet = nav.page === 'admin-cabinet-edit';

    return (
      <AdminLayout currentPage={nav.page} onNavigate={handleNavigate}>
        <div {...show('admin')}><DashboardPage onNavigate={handleNavigate} /></div>
        <div {...show('admin-orders')}><OrdersAdminPage /></div>
        <div {...show('admin-materials')}><MaterialsAdminPage /></div>
        <div {...show('admin-hardware')}><HardwareAdminPage /></div>
        <div {...show('admin-edgebands')}><EdgebandsAdminPage /></div>
        <div {...show('admin-subcategories')}><SubcategoriesAdminPage /></div>
        <div {...show('admin-bodies')}><BodiesAdminPage onNavigate={handleNavigate} /></div>
        <div {...show('admin-body-configurator')}><BodyConfiguratorPage initialBodyId={nav.adminBodyId} onBack={() => handleNavigate({ page: 'admin-bodies' })} /></div>
        <div {...show('admin-products')}><ProductsAdminPage onNavigate={handleNavigate} /></div>
        <div {...show('admin-cabinets')}><CabinetsAdminPage onNavigate={handleNavigate} /></div>
        <div {...show('admin-pages')}><PagesAdminPage /></div>
        <div {...show('admin-settings')}><SiteSettingsAdminPage /></div>
        <div {...show('admin-price-calculator')}><PriceCalculatorAdminPage /></div>
        {isEditProduct && (
          <ProductEditPage key={nav.adminProductId} productId={nav.adminProductId} onNavigate={handleNavigate} />
        )}
        {isEditCabinet && (
          <CabinetEditPage key={nav.adminCabinetId} cabinetId={nav.adminCabinetId} onNavigate={handleNavigate} />
        )}
      </AdminLayout>
    );
  }

  return (
    <div className="min-h-screen flex flex-col">
      <Header nav={nav} onNavigate={handleNavigate} />
      <div className="flex-1">
        <div {...show('home')}><HomePage onNavigate={handleNavigate} /></div>
        <div {...show('products')}>
          <ProductsPage onNavigate={handleNavigate} initialCategory={nav.categorySlug} />
        </div>
        <div {...show('profile')}><ProfilePage onNavigate={handleNavigate} /></div>
        <div {...show('checkout')}><CheckoutPage onNavigate={handleNavigate} /></div>
        {nav.page === 'product-detail' && nav.productSlug && (
          <ProductDetailPage key={nav.productSlug} productSlug={nav.productSlug} onNavigate={handleNavigate} />
        )}
        {nav.page === 'cabinets' && (
          <CabinetsPage onNavigate={handleNavigate} initialCategory={nav.categorySlug} initialSubcategory={nav.subcategorySlug} />
        )}
        {nav.page === 'cabinet-detail' && nav.cabinetSlug && (
          <CabinetDetailPage key={nav.cabinetSlug} cabinetSlug={nav.cabinetSlug} onNavigate={handleNavigate} />
        )}
        {nav.page === 'order-confirmation' && nav.orderId && (
          <OrderConfirmationPage orderId={nav.orderId} onNavigate={handleNavigate} />
        )}
        {nav.page === 'page-view' && nav.pageSlug && (
          <StaticPage key={nav.pageSlug} slug={nav.pageSlug} onNavigate={handleNavigate} />
        )}
      </div>
      <Footer onNavigate={handleNavigate} />
      <CartDrawer onNavigate={handleNavigate} onAuthRequired={() => setAuthModalOpen(true)} />
      {authModalOpen && <AuthModal onClose={() => setAuthModalOpen(false)} defaultMode="login" />}
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <CartProvider>
        <MaterialPreferenceProvider>
          <AppContent />
        </MaterialPreferenceProvider>
      </CartProvider>
    </AuthProvider>
  );
}
