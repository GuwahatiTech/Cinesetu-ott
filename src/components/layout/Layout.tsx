import type { ReactNode } from 'react';
import { useApp } from '../../hooks/useAppContext';
import { CatalogueErrorBanner } from '../common/CatalogueErrorBanner';
import { Toast } from '../common/Toast';
import { QuickViewModal } from '../movies/QuickViewModal';
import { Navbar } from '../navigation/Navbar';
import { Footer } from './Footer';

const NON_CATALOG_ROUTES = new Set(['/login', '/register', '/forgot-password', '/pricing', '/profile']);

interface LayoutProps {
  currentPath: string;
  onNavigate: (path: string) => void;
  hideFooter?: boolean;
  children: ReactNode;
}

export function Layout({ currentPath, onNavigate, hideFooter = false, children }: LayoutProps) {
  const {
    myListIds,
    isSupabaseConfigured,
    catalogError,
    catalogLoading,
    movies,
    refreshCatalog,
  } = useApp();

  const isAdminRoute = currentPath === '/admin';
  const showFullPageError =
    isSupabaseConfigured &&
    Boolean(catalogError) &&
    !isAdminRoute &&
    !NON_CATALOG_ROUTES.has(currentPath) &&
    movies.length === 0;
  const showInlineErrorBanner =
    isSupabaseConfigured &&
    Boolean(catalogError) &&
    !isAdminRoute &&
    !showFullPageError;

  return (
    <div className="min-h-screen bg-[#090909] text-[#f5f5f5] flex flex-col">
      <Navbar
        currentPath={currentPath}
        onNavigate={onNavigate}
        myListCount={myListIds.length}
      />
      <main className="flex-1 min-w-0">
        {showInlineErrorBanner && catalogError && (
          <CatalogueErrorBanner
            message={catalogError}
            loading={catalogLoading}
            onRetry={() => void refreshCatalog()}
          />
        )}
        {showFullPageError && catalogError ? (
          <CatalogueErrorBanner
            fullPage
            message={catalogError}
            loading={catalogLoading}
            onRetry={() => void refreshCatalog()}
          />
        ) : (
          children
        )}
      </main>
      {!hideFooter && <Footer onNavigate={onNavigate} />}
      <QuickViewModal onNavigate={onNavigate} />
      <Toast />
    </div>
  );
}
