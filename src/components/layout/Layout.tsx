import type { ReactNode } from 'react';
import { useApp } from '../../hooks/useAppContext';
import { Toast } from '../common/Toast';
import { QuickViewModal } from '../movies/QuickViewModal';
import { Navbar } from '../navigation/Navbar';
import { Footer } from './Footer';

interface LayoutProps {
  currentPath: string;
  onNavigate: (path: string) => void;
  hideFooter?: boolean;
  children: ReactNode;
}

export function Layout({ currentPath, onNavigate, hideFooter = false, children }: LayoutProps) {
  const { myListIds } = useApp();

  return (
    <div className="min-h-screen bg-[#090909] text-[#f5f5f5] flex flex-col">
      <Navbar
        currentPath={currentPath}
        onNavigate={onNavigate}
        myListCount={myListIds.length}
      />
      <main className="flex-1 min-w-0">{children}</main>
      {!hideFooter && <Footer onNavigate={onNavigate} />}
      <QuickViewModal onNavigate={onNavigate} />
      <Toast />
    </div>
  );
}
