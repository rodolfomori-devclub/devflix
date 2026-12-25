// src/App.jsx (updated with optimized loading)
import { BrowserRouter as Router, Routes, Route, Link, Navigate, Outlet, useMatch, useParams } from 'react-router-dom';
import { lazy, Suspense } from 'react';
import { preload } from 'react-dom';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import Loading from './components/Loading';
import ErrorPageStandalone from './pages/ErrorPageStandalone';
import ErrorRouteHandler from './pages/ErrorRouteHandler';

// Lazy loaded components
const Series = lazy(() => import('./series/Series'));
const Home = lazy(() => import('./pages/Home'));
const Materiais = lazy(() => import('./pages/Materiais'));
const Cronograma = lazy(() => import('./pages/Cronograma'));
const Aquecimento = lazy(() => import('./pages/Aquecimento'));
const OAuthCallback = lazy(() => import('./pages/OAuthCallback'));
import CountdownBanner from './components/CountdownBanner';

// Admin components - lazy loaded
const AdminLayout = lazy(() => import('./admin/components/AdminLayout'));
const AdminHome = lazy(() => import('./admin/pages/AdminHome'));
const AdminMaterials = lazy(() => import('./admin/pages/AdminMaterials'));
const AdminImages = lazy(() => import('./admin/pages/AdminImages'));
const AdminHeaderSettings = lazy(() => import('./admin/pages/AdminHeaderSettings'));
const AdminHeaderButtons = lazy(() => import('./admin/pages/AdminHeaderButtons'));
const AdminSettings = lazy(() => import('./admin/pages/AdminSettings'));
const AdminInitialBanner = lazy(() => import('./admin/pages/AdminInitialBanner'));
const AdminSchedule = lazy(() => import('./admin/pages/AdminSchedule'));
const AdminCronograma = lazy(() => import('./admin/pages/AdminCronograma'));
const AdminAboutCourse = lazy(() => import('./admin/pages/AdminAboutCourse'));
const AdminTexts = lazy(() => import('./admin/pages/AdminTexts'));
const AdminPolls = lazy(() => import('./admin/pages/AdminPolls'));
const BannerPreview = lazy(() => import('./admin/pages/BannerPreview'));
const ProtectedRoute = lazy(() => import('./admin/components/ProtectedRoute'));

// Context Providers
import { AdminProvider } from './admin/contexts/AdminContext';
import { DevflixProvider, useDevflix } from './contexts/DevflixContext';
import { AuthProvider, useAuth } from './contexts/AuthContext';
// NOTA: SchedulerChecker foi removido do frontend público.
// O desbloqueio de materiais/banners agendados é feito no DevflixContext
// no momento do render, sem escrever no Firebase (evita que visitantes
// com relógio adiantado desbloqueem conteúdo cedo para todo mundo).

// Simplified Aula Page Component
const AulaPage = ({ match }) => {
  return (
    <div className="pt-24 pb-16 min-h-screen bg-netflix-black">
      <div className="container-custom">
        <h1 className="text-4xl font-bold mb-8">Aula {match.params.id}</h1>
        <div className="aspect-video w-full max-w-4xl mx-auto bg-netflix-dark rounded-lg flex items-center justify-center">
          <p className="text-xl text-gray-400">Vídeo da Aula {match.params.id}</p>
        </div>
      </div>
    </div>
  );
};

function EditionLayout({ preview = false }) {
  const { path } = useParams();
  return (
    <DevflixProvider key={preview ? 'previa/' + path : path} preview={preview}>
      <EditionContent preview={preview} />
    </DevflixProvider>
  );
}

function EditionContent({ preview }) {
  const { currentDevflix, isLoading } = useDevflix();
  const home = useMatch(preview ? '/previa/:path' : '/:path');
  if (isLoading && !currentDevflix) {
    if (home) preload('/series/lineup.webp', { as: 'image', fetchPriority: 'high' });
    return <Loading />;
  }
  return (
    <Suspense fallback={<Loading />}>
      {currentDevflix?.theme === 'series-2027' ? (
        <Series>{!home && <Outlet />}</Series>
      ) : (
        <>
          <CountdownBanner />
          <Navbar />
          <main className="flex-grow"><Outlet /></main>
          <Footer />
        </>
      )}
    </Suspense>
  );
}

function Entry() {
  const { currentUser } = useAuth();
  if (currentUser) return <Navigate to="/admin/dev" replace />;
  return (
    <main className="min-h-screen flex flex-col items-center justify-center gap-6 px-6 text-center">
      <h1 className="text-4xl font-bold"><span className="text-netflix-red">DEV</span>FLIX</h1>
      <p>Para assistir às aulas, abra o link enviado para a sua turma.</p>
      <Link className="btn-primary" to="/admin/dev">Acessar painel</Link>
    </main>
  );
}

function App() {
  return (
    <Router>
      <AuthProvider>
          {/* Scheduler removido do público - unlock é feito no render via DevflixContext */}
          
            <Routes>
              <Route path="/" element={<Entry />} />
              
              {/* Dynamic error route handler */}
              <Route path="/error" element={<ErrorRouteHandler />} />
              
              {/* OAuth Callback Route */}
              <Route path="/callback" element={
                <Suspense fallback={<Loading />}>
                  <OAuthCallback />
                </Suspense>
              } />
              
              {/* O atalho do painel deve ter precedência sobre /:path. */}
              <Route path="/admin" element={<Navigate to="/admin/dev" replace />} />
              <Route element={
                <Suspense fallback={<Loading />}>
                  <ProtectedRoute />
                </Suspense>
              }>
                <Route path="/admin/dev" element={
                  <Suspense fallback={<Loading />}>
                    <AdminProvider><AdminLayout /></AdminProvider>
                  </Suspense>
                }>
                  <Route index element={
                    <Suspense fallback={<div className="h-screen bg-netflix-black flex items-center justify-center">
                      <div className="animate-spin h-8 w-8 border-t-2 border-b-2 border-netflix-red rounded-full"></div>
                    </div>}>
                      <AdminHome />
                    </Suspense>
                  } />
                  <Route path="materials" element={
                    <Suspense fallback={<div className="h-screen bg-netflix-black flex items-center justify-center">
                      <div className="animate-spin h-8 w-8 border-t-2 border-b-2 border-netflix-red rounded-full"></div>
                    </div>}>
                      <AdminMaterials />
                    </Suspense>
                  } />
                  <Route path="images" element={
                    <Suspense fallback={<div className="h-screen bg-netflix-black flex items-center justify-center">
                      <div className="animate-spin h-8 w-8 border-t-2 border-b-2 border-netflix-red rounded-full"></div>
                    </div>}>
                      <AdminImages />
                    </Suspense>
                  } />
                  <Route path="header" element={
                    <Suspense fallback={<div className="h-screen bg-netflix-black flex items-center justify-center">
                      <div className="animate-spin h-8 w-8 border-t-2 border-b-2 border-netflix-red rounded-full"></div>
                    </div>}>
                      <AdminHeaderSettings />
                    </Suspense>
                  } />
                  <Route path="header-buttons" element={
                    <Suspense fallback={<div className="h-screen bg-netflix-black flex items-center justify-center">
                      <div className="animate-spin h-8 w-8 border-t-2 border-b-2 border-netflix-red rounded-full"></div>
                    </div>}>
                      <AdminHeaderButtons />
                    </Suspense>
                  } />
                  <Route path="settings" element={
                    <Suspense fallback={<div className="h-screen bg-netflix-black flex items-center justify-center">
                      <div className="animate-spin h-8 w-8 border-t-2 border-b-2 border-netflix-red rounded-full"></div>
                    </div>}>
                      <AdminSettings />
                    </Suspense>
                  } />
                  <Route path="initial-banner" element={
                    <Suspense fallback={<div className="h-screen bg-netflix-black flex items-center justify-center">
                      <div className="animate-spin h-8 w-8 border-t-2 border-b-2 border-netflix-red rounded-full"></div>
                    </div>}>
                      <AdminInitialBanner />
                    </Suspense>
                  } />
                  <Route path="banner-preview" element={
                    <Suspense fallback={<div className="h-screen bg-netflix-black flex items-center justify-center">
                      <div className="animate-spin h-8 w-8 border-t-2 border-b-2 border-netflix-red rounded-full"></div>
                    </div>}>
                      <BannerPreview />
                    </Suspense>
                  } />
                  <Route path="schedule" element={
                    <Suspense fallback={<div className="h-screen bg-netflix-black flex items-center justify-center">
                      <div className="animate-spin h-8 w-8 border-t-2 border-b-2 border-netflix-red rounded-full"></div>
                    </div>}>
                      <AdminSchedule />
                    </Suspense>
                  } />
                  <Route path="cronograma" element={
                    <Suspense fallback={<div className="h-screen bg-netflix-black flex items-center justify-center">
                      <div className="animate-spin h-8 w-8 border-t-2 border-b-2 border-netflix-red rounded-full"></div>
                    </div>}>
                      <AdminCronograma />
                    </Suspense>
                  } />
                  <Route path="about-course" element={
                    <Suspense fallback={<div className="h-screen bg-netflix-black flex items-center justify-center">
                      <div className="animate-spin h-8 w-8 border-t-2 border-b-2 border-netflix-red rounded-full"></div>
                    </div>}>
                      <AdminAboutCourse />
                    </Suspense>
                  } />
                  <Route path="texts" element={
                    <Suspense fallback={<div className="h-screen bg-netflix-black flex items-center justify-center">
                      <div className="animate-spin h-8 w-8 border-t-2 border-b-2 border-netflix-red rounded-full"></div>
                    </div>}>
                      <AdminTexts />
                    </Suspense>
                  } />
                  <Route path="polls" element={
                    <Suspense fallback={<div className="h-screen bg-netflix-black flex items-center justify-center">
                      <div className="animate-spin h-8 w-8 border-t-2 border-b-2 border-netflix-red rounded-full"></div>
                    </div>}>
                      <AdminPolls />
                    </Suspense>
                  } />
                </Route>
              </Route>
              
              {import.meta.env.DEV && import.meta.env.MODE === 'demo' && <>
                <Route path="/teste" element={<Navigate to="/previa/teste" replace />} />
                <Route path="/teste-retorno" element={<Navigate to="/previa/teste-retorno" replace />} />
              </>}
              <Route path="/previa/:path" element={<EditionLayout preview />}>
                <Route path="materiais" element={<Materiais />} />
              </Route>
              <Route path="/:path" element={<EditionLayout />}>
                <Route index element={<Home />} />
                <Route path="materiais" element={<Materiais />} />
                <Route path="cronograma" element={<Cronograma />} />
                <Route path="aquecimento" element={<Aquecimento />} />
                <Route path="aula/:id" element={<AulaPage match={{ params: { id: window.location.pathname.split('/').pop() } }} />} />
              </Route>

              {/* Catch-all route for not found pages */}
              <Route path="*" element={<ErrorPageStandalone message="Página não encontrada" code={404} />} />
            </Routes>
      </AuthProvider>
    </Router>
  );
}

export default App;
