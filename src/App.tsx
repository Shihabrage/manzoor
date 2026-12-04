import { useEffect } from 'react';
import { Drawers } from '@/components/Drawers';
import { Footer } from '@/components/Footer';
import { LiveChatWidget } from '@/components/LiveChatWidget';
import { Navbar } from '@/components/Navbar';
import { initAnalytics, trackPageView } from '@/lib/analytics';
import { captureAttribution } from '@/lib/attribution';
import { StoreProvider, useStore } from '@/lib/store-context';
import { AdminPage } from '@/pages/AdminPage';
import { CategoryPage } from '@/pages/CategoryPage';
import { CheckoutPage } from '@/pages/CheckoutPage';
import { HomePage } from '@/pages/HomePage';
import { MaisonPage } from '@/pages/MaisonPage';
import { ProductDetailPage } from '@/pages/ProductDetailPage';
import { TrackOrderPage } from '@/pages/TrackOrderPage';

function AppRoutes() {
  const { pathname } = useStore();
  const cleanPath = pathname.replace(/\/+$/, '') || '/';

  useEffect(() => {
    captureAttribution();
    initAnalytics();
  }, []);

  useEffect(() => {
    captureAttribution();
    trackPageView(cleanPath);
  }, [cleanPath]);

  if (cleanPath === '/admin') {
    return <AdminPage />;
  }

  let page = <HomePage />;

  if (cleanPath === '/checkout') {
    page = <CheckoutPage />;
  } else if (cleanPath === '/track-order') {
    page = <TrackOrderPage />;
  } else if (cleanPath === '/craft' || cleanPath === '/atelier') {
    page = <MaisonPage slug="craft" />;
  } else if (cleanPath === '/care') {
    page = <MaisonPage slug="care" />;
  } else if (cleanPath === '/shipping-returns') {
    page = <MaisonPage slug="shipping-returns" />;
  } else if (cleanPath === '/privacy') {
    page = <MaisonPage slug="privacy" />;
  } else if (cleanPath === '/product' || cleanPath === '/products') {
    page = <CategoryPage categorySlug="all" />;
  } else {
    const detailMatch = cleanPath.match(/^\/product\/([^/]+)\/([^/]+)$/);
    const categoryMatch = cleanPath.match(/^\/product\/([^/]+)$/);
    if (detailMatch) {
      page = (
        <ProductDetailPage
          categorySlug={decodeURIComponent(detailMatch[1])}
          productSlug={decodeURIComponent(detailMatch[2])}
        />
      );
    } else if (categoryMatch) {
      page = <CategoryPage categorySlug={decodeURIComponent(categoryMatch[1])} />;
    }
  }

  return (
    <div className="flex min-h-screen flex-col overflow-x-clip bg-[#062a22] text-[#f3eddf]">
      <Navbar />
      <main id="main-content" className="flex-1">
        {page}
      </main>
      <Footer />
      <Drawers />
      <LiveChatWidget />
    </div>
  );
}

export default function App() {
  return (
    <StoreProvider>
      <AppRoutes />
    </StoreProvider>
  );
}
