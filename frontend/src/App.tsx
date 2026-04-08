import { BrowserRouter as Router, Routes, Route, Link, NavLink, useLocation } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import PrivateRoute from './components/PrivateRoute';
import HomePage from './pages/HomePage';
import UploadPage from './pages/UploadPage';
import WellDetailPageModern from './pages/WellDetailPageModern';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import TermsPage from './pages/TermsPage';
import './App.css';

const queryClient = new QueryClient();

const navLinkClass = ({ isActive }: { isActive: boolean }) =>
  `inline-flex items-center px-1 pt-1 text-sm font-medium transition-colors ${
    isActive ? 'text-[#C15F3C] border-b-2 border-[#C15F3C]' : 'text-gray-600 hover:text-[#C15F3C]'
  }`;

function NavBar() {
  const { isAuthenticated, user, logout } = useAuth();

  return (
    <nav className="shadow-sm border-b" style={{ background: '#F4F3EE', borderColor: '#B1ADA1' }}>
      <div className="max-w-screen-2xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16">
          {/* Left: logo + links */}
          <div className="flex items-center gap-8">
            <Link to="/" className="flex items-center gap-2 flex-shrink-0">
              <div className="w-7 h-7 rounded-lg flex items-center justify-center" style={{ background: '#C15F3C' }}>
                <svg className="w-4 h-4 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                    d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"
                  />
                </svg>
              </div>
              <span className="text-base font-bold text-gray-900">LogMind <span className="font-normal text-gray-500 text-sm ml-1">• Well Log Analysis</span></span>
            </Link>

            {isAuthenticated && (
              <div className="hidden sm:flex sm:gap-6">
                <NavLink to="/" className={navLinkClass} end>Wells</NavLink>
                <NavLink to="/upload" className={navLinkClass}>Upload</NavLink>
                <NavLink to="/terms" className={navLinkClass}>Terms</NavLink>
              </div>
            )}
          </div>

          {/* Right: auth controls */}
          <div className="flex items-center gap-3">
            {isAuthenticated ? (
              <>
                <span className="hidden sm:block text-sm font-medium" style={{ color: '#1C1A17' }}>{user?.email}</span>
                <button
                  onClick={logout}
                  className="flex items-center gap-1.5 px-3 py-1.5 text-white text-sm rounded-lg transition-colors"
                  style={{ background: '#C15F3C' }}
                  onMouseOver={(e) => (e.currentTarget.style.background = '#A44F30')}
                  onMouseOut={(e) => (e.currentTarget.style.background = '#C15F3C')}
                >
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                      d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"
                    />
                  </svg>
                  Sign out
                </button>
              </>
            ) : (
              <>
                <Link
                  to="/login"
                  className="px-3 py-1.5 text-sm font-medium rounded-lg border transition-colors hover:bg-gray-50"
                  style={{ borderColor: '#B1ADA1', color: '#555' }}
                >
                  Sign in
                </Link>
                <Link
                  to="/register"
                  className="px-3 py-1.5 text-sm font-semibold rounded-lg text-white transition-colors"
                  style={{ background: '#C15F3C' }}
                  onMouseOver={(e) => (e.currentTarget.style.background = '#A44F30')}
                  onMouseOut={(e) => (e.currentTarget.style.background = '#C15F3C')}
                >
                  Get started
                </Link>
              </>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
}

function AppShell() {
  const location = useLocation();
  const isAuthPage = ['/login', '/register'].includes(location.pathname);

  return (
    <div className="min-h-screen" style={{ background: '#F4F3EE' }}>
      {!isAuthPage && <NavBar />}
      <Routes>
        {/* Public */}
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/terms" element={<TermsPage />} />

        {/* Protected */}
        <Route path="/" element={<PrivateRoute><HomePage /></PrivateRoute>} />
        <Route path="/upload" element={<PrivateRoute><UploadPage /></PrivateRoute>} />
        <Route path="/wells/:id" element={<PrivateRoute><WellDetailPageModern /></PrivateRoute>} />
      </Routes>
    </div>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <Router>
          <AppShell />
        </Router>
      </AuthProvider>
    </QueryClientProvider>
  );
}

export default App;