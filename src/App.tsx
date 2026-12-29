/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { AdminRouteGuard } from './components/auth/AdminRouteGuard';
import { Layout } from './components/layout/Layout';
import { AppProvider } from './hooks/useAppContext';
import { useHashRouter } from './hooks/useHashRouter';
import { AssamesePage } from './pages/Assamese/AssamesePage';
import { EnglishPage } from './pages/English/EnglishPage';
import { FreeMoviesPage } from './pages/FreeMovies/FreeMoviesPage';
import { GenresPage } from './pages/Genres/GenresPage';
import { HindiPage } from './pages/Hindi/HindiPage';
import { HomePage } from './pages/Home/HomePage';
import { ForgotPasswordPage } from './pages/Login/ForgotPasswordPage';
import { LoginPage } from './pages/Login/LoginPage';
import { MovieDetailsPage } from './pages/MovieDetails/MovieDetailsPage';
import { MoviesPage } from './pages/Movies/MoviesPage';
import { MyListPage } from './pages/MyList/MyListPage';
import { PlayerPage } from './pages/Player/PlayerPage';
import { PremiumPage } from './pages/Premium/PremiumPage';
import { PricingPage } from './pages/Pricing/PricingPage';
import { ProfilePage } from './pages/Profile/ProfilePage';
import { RegisterPage } from './pages/Register/RegisterPage';
import { SearchPage } from './pages/Search/SearchPage';

function AppRoutes() {
  const { route, navigate } = useHashRouter();
  const { pathname, segments, params } = route;

  let page = <HomePage onNavigate={navigate} />;

  if (pathname === '/' || pathname === '') {
    page = <HomePage onNavigate={navigate} />;
  } else if (pathname === '/movies') {
    page = <MoviesPage onNavigate={navigate} />;
  } else if (pathname === '/english') {
    page = <EnglishPage onNavigate={navigate} />;
  } else if (pathname === '/hindi') {
    page = <HindiPage onNavigate={navigate} />;
  } else if (pathname === '/assamese') {
    page = <AssamesePage onNavigate={navigate} />;
  } else if (pathname === '/genres') {
    page = <GenresPage onNavigate={navigate} />;
  } else if (pathname === '/free') {
    page = <FreeMoviesPage onNavigate={navigate} />;
  } else if (pathname === '/premium') {
    page = <PremiumPage onNavigate={navigate} />;
  } else if (pathname === '/search') {
    page = <SearchPage initialQuery={params.get('q') ?? ''} onNavigate={navigate} />;
  } else if (pathname === '/my-list') {
    page = <MyListPage onNavigate={navigate} />;
  } else if (pathname === '/pricing') {
    page = <PricingPage onNavigate={navigate} />;
  } else if (pathname === '/login') {
    page = (
      <LoginPage
        onNavigate={navigate}
        nextPath={params.get('next')}
        noticeReason={params.get('reason')}
      />
    );
  } else if (pathname === '/register') {
    page = <RegisterPage onNavigate={navigate} />;
  } else if (pathname === '/forgot-password') {
    page = <ForgotPasswordPage onNavigate={navigate} />;
  } else if (pathname === '/profile') {
    page = <ProfilePage onNavigate={navigate} />;
  } else if (pathname === '/admin') {
    page = <AdminRouteGuard onNavigate={navigate} />;
  } else if (segments[0] === 'movie' && segments[1]) {
    page = <MovieDetailsPage movieId={segments[1]} onNavigate={navigate} />;
  } else if (segments[0] === 'watch' && segments[1]) {
    page = <PlayerPage movieId={segments[1]} onNavigate={navigate} />;
  } else {
    // Graceful fallback to Home for unknown hashes
    page = <HomePage onNavigate={navigate} />;
  }

  return (
    <Layout currentPath={pathname} onNavigate={navigate}>
      {page}
    </Layout>
  );
}

export default function App() {
  return (
    <AppProvider>
      <AppRoutes />
    </AppProvider>
  );
}
